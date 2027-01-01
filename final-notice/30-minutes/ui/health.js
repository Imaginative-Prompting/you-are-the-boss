import { emblemPath } from '../arena/emblem.js';
import { evadeCost } from '../combat/punish.js';
import { tact } from './attacks.js';

// The challenger's office equipment, engraved on the department seal.
const equipment = {
  clipboard: 'M18 14H11V53H45V14H38M21 10H25A4 4 0 0 1 33 10H37V18H21ZM18 26H38M18 34H38M18 42H29',
  'golf club': 'M12 49L41 9L46 13L17 53H8L5 48L12 47M32 21L37 25M36 43A5 5 0 1 1 46 43A5 5 0 1 1 36 43M38 52H44',
  stylus: 'M8 48L14 33L41 6L50 15L23 42ZM14 33L23 42M36 11L45 20M13 46L10 43M22 49Q38 47 45 36',
  keyboard: 'M5 15H51V43H5ZM12 23H14M22 23H24M32 23H34M42 23H44M12 30H14M22 30H24M32 30H34M42 30H44M17 37H39',
  gavel: 'M9 26L29 6L42 19L22 39ZM14 21L27 34M24 11L37 24M28 33L45 50L50 45L33 28M8 49H27M11 43H24',
  briefcase: 'M5 18H51V46H5ZM19 18V11H37V18M5 26L20 31H24M32 31H36L51 26M24 28H32V36H24Z',
  scissors: 'M23 43A7 7 0 1 1 9 43A7 7 0 1 1 23 43ZM33 43A7 7 0 1 0 47 43A7 7 0 1 0 33 43ZM19 37L42 6Q43 12 31 28M37 37L14 6Q13 12 25 28',
  sword: 'M18 33L38 9L50 6L47 18L23 38M11 27L29 45M18 38L7 49M4 46L10 52M23 33L41 15'
};

const seal = `<svg class="fh-seal" viewBox="0 0 110 126" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="fh-gilt" x1="0" y1="0" x2=".33" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="#fff4bd"/><stop offset=".33" stop-color="#c88a48"/><stop offset=".57" stop-color="#fff2ba"/><stop offset="1" stop-color="#915628"/>
    </linearGradient>
    <radialGradient id="fh-gem" cx=".47" cy=".25" r=".78">
      <stop stop-color="currentColor" stop-opacity=".42"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <path d="M0 63L55 1L110 63L55 125Z" stroke="url(#fh-gilt)" opacity=".66"/>
  <path d="M29 27L55 4L81 27L55 15ZM29 99L55 122L81 99L55 111Z" fill="url(#fh-gilt)"/>
  <circle cx="55" cy="63" r="44" fill="#090e19" stroke="url(#fh-gilt)" stroke-width="2"/>
  <circle cx="55" cy="63" r="39" fill="url(#fh-gem)" stroke="currentColor" stroke-opacity=".55"/>
  <path d="M19 70A37 37 0 0 0 49 99M91 70A37 37 0 0 1 61 99M19 56A37 37 0 0 1 49 27M91 56A37 37 0 0 0 61 27"
    stroke="url(#fh-gilt)" opacity=".5"/>
  <path d="M50 15L55 8L60 15L55 22ZM50 111L55 104L60 111L55 118Z" stroke="#1c1211" fill="currentColor"/>
  <path class="fh-tool" transform="translate(27,35)" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <circle class="fh-tell" cx="55" cy="63" r="39" transform="rotate(-90 55 63)"
    pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" stroke-width="4.5"/>
</svg>`;

const coffee = `<svg viewBox="0 0 36 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M25 16H29C37 16 34 26 25 26M4 14H26L24 29Q23 32 20 32H10Q7 32 6 29ZM3 37H28"/>
  <path d="M15 19V27M11 23H19" stroke-width="3"/>
  <path class="fh-steam" d="M11 9C7 6 14 5 11 2M19 9C15 6 22 5 19 2"/>
</svg>`;

const crown = `<svg class="fh-crown" viewBox="0 0 172 60" aria-hidden="true">
  <g fill="url(#fh-gilt)">
    <path class="fh-wings" d="M0 10L49 20L57 28L18 20ZM19 25L55 32L62 38L31 32ZM172 10L123 20L115 28L154 20ZM153 25L117 32L110 38L141 32Z"/>
    <path d="${emblemPath}" transform="translate(51,6) scale(.7)"/>
    <path d="M84 45H88L86 58Z"/>
  </g>
</svg>`;

const gauge = label => `<div class="fh-meter" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100">
  <div class="fh-well">
    <div class="fh-tail"></div><div class="fh-life"></div><div class="fh-blink"></div>
  </div>
</div>`;

const markup = `
  <div class="fh-staff">
    ${seal}
    <div class="fh-id"><span class="fh-name"></span><span class="fh-job"></span></div>
    ${gauge('Employee health')}
    <div class="fh-stamina" role="meter" aria-label="Employee stamina" aria-valuemin="0" aria-valuemax="100"><div class="fh-reserve"></div></div>
    <div class="fh-status"></div>
    <div class="fh-coffee" aria-label="Heals remaining">${coffee}<span></span></div>
    <div class="fh-progress"><span class="fh-round"></span><div class="fh-pips"></div></div>
    <div class="fh-read" hidden>
      <svg viewBox="0 0 30 22" width="26" height="20" fill="currentColor" aria-hidden="true">
        <path d="M1 11Q15 -5 29 11Q15 27 1 11Z" fill="none" stroke="currentColor" stroke-width="2"/>
        <path d="M15 5L20 11L15 17L10 11Z"/>
      </svg><span></span>
    </div>
  </div>
  <div class="fh-player">
    ${crown}
    <div class="fh-id"><span class="fh-you">YOU</span><span class="fh-name"></span></div>
    <div class="fh-health">
      <svg class="fh-immortal" viewBox="0 0 40 40" width="34" height="34" stroke="#ffdf99" stroke-width="2.5" fill="none">
        <title>Immortal in practice</title>
        <path d="M20 2Q27 7 36 7V17Q36 29 20 38Q4 29 4 17V7Q13 7 20 2Z"/>
        <path d="M20 18C7 2 7 34 20 18S33 34 20 18Z"/>
      </svg>
      <span class="fh-hp"></span><span class="fh-max"></span>
    </div>
    ${gauge('Your health')}
    <div class="fh-half"></div>
  </div>`;

const css = `
.fh-hud {
  position:absolute; inset:0; visibility:hidden; opacity:0; pointer-events:none;
  font:600 20px/1 var(--body); letter-spacing:2px; color:var(--ivory);
  text-shadow:0 2px 3px #060810, 0 0 9px #070812;
}
.fh-hud.fh-visible {visibility:visible; opacity:1; transition:opacity .18s ease-out}
.fh-staff,.fh-player {position:absolute; isolation:isolate}
.fh-staff {left:48px; top:38px; width:582px; height:172px}
.fh-player {left:530px; top:936px; width:860px; height:109px}
.fh-staff:before,.fh-player:before {
  content:""; position:absolute; z-index:-1;
  background:radial-gradient(ellipse closest-side,#070913bd 20%,#0a0c1799 50%,transparent);
}
.fh-staff:before {left:-320px; top:-91px; width:1140px; height:325px}
.fh-player:before {left:-115px; top:-45px; width:1090px; height:222px}
.fh-id {display:flex; position:absolute; align-items:baseline; white-space:nowrap}
.fh-staff .fh-id {left:112px; top:10px; gap:17px}
.fh-name {font:600 33px/1.16 var(--display); letter-spacing:1.1px}
.fh-job {text-transform:uppercase; font-size:21px; color:#ffd895; letter-spacing:1.8px}
.fh-seal {position:absolute; width:106px; top:5px; left:-4px; z-index:2; color:var(--staff);
  filter:drop-shadow(0 2px 6px #070911cc)}
.fh-tell {stroke:currentColor; color:#ff573e; filter:drop-shadow(0 0 3px currentColor)}
.fh-staff[data-drinking] .fh-tell {color:#80fdff}
.fh-staff[data-guard] .fh-tell {color:#ffe38b}
.fh-meter {
  position:absolute; padding:3px; box-sizing:border-box;
  background:linear-gradient(#9c6734,#fff0ac 4%,#ac793e 9%,#78512c 41%,#f0c482 63%,#745135 85%,#daa866 95%,#37231b);
  box-shadow:0 2px 6px #050610d9;
}
.fh-staff .fh-meter {left:90px; width:405px; top:54px; height:24px}
.fh-staff .fh-meter:after,.fh-player .fh-meter:before,.fh-player .fh-meter:after {
  content:""; position:absolute; right:-7px; top:50%; width:13px; height:13px; z-index:1;
  transform:translateY(-50%) rotate(45deg);
  background:linear-gradient(135deg,#ffedb7 25%,#ba7e40 60%,#efc47e); border:2px solid #2f2321;
  box-shadow:0 0 0 1px #d7a460;
}
.fh-well,.fh-stamina {background:linear-gradient(#0e0a14,#28181e); overflow:hidden}
.fh-well {position:relative; width:100%; height:100%; box-shadow:0 0 0 1px #090811}
.fh-well>* {position:absolute; inset:0; transform-origin:left}
.fh-well:after {
  content:""; position:absolute; inset:0; box-shadow:inset 0 1px 2px #000a,inset 0 -2px 3px #15071080;
}
.fh-life {
  background:linear-gradient(#8e141e,#f88067 9%,#ec4250 19%,#c21d30 50%,#aa152c 51%,#871625 92%,#c74639);
  border-right:2px solid #ffe8bc;
}
.fh-tail {background:linear-gradient(#ffecad,#ecb348 47%,#ac6028)}
.fh-blink {opacity:0; background:#ffbc8d}
.fh-stamina {
  position:absolute; left:107px; top:87px; width:259px; height:12px;
  border:2px solid #181420; box-sizing:content-box; box-shadow:0 0 0 1px #b8935b;
}
.fh-reserve {
  height:100%; background:linear-gradient(#88feed,#3cddb1 28%,#1d8969); transform-origin:left;
}
.fh-stamina:after {content:""; position:absolute; top:0; bottom:0; left:24%; width:2px;
  background:#fff6d2; box-shadow:0 0 0 1px #131425aa}
.fh-staff[data-step] .fh-stamina:after {left:12%}
.fh-status {position:absolute; top:83px; left:386px; font-size:21px; line-height:24px;
  width:126px; letter-spacing:1.5px; color:#bbfbe1}
.fh-staff[data-tired] .fh-reserve {background:linear-gradient(#ffec98,#ff9420 25%,#aa4309)}
.fh-staff[data-tired] .fh-stamina {box-shadow:0 0 0 1px #ffa12b,0 0 10px #ff441f99}
.fh-staff[data-tired] .fh-status {color:#ffbb66}
.fh-staff[data-guard] .fh-status {color:#ffe38b}
.fh-coffee {
  display:flex; align-items:center; gap:4px; color:#91f4f8; position:absolute; left:521px;
  top:54px; font-size:26px; filter:drop-shadow(0 2px 3px #050814);
}
.fh-coffee svg {width:33px; height:39px}
.fh-coffee.fh-empty {color:#ccbeb3; opacity:.82}
.fh-empty .fh-steam {display:none}
.fh-staff[data-drinking] .fh-coffee {animation:fh-drink .5s ease-in-out infinite alternate; color:#91f4f8; opacity:1}
.fh-staff[data-drinking] .fh-steam {display:block}
.fh-staff[data-drinking] .fh-status {color:#91f4f8}
.fh-progress,.fh-pips {display:flex; align-items:center}
.fh-progress {position:absolute; top:117px; left:109px; gap:20px}
.fh-round {font-size:18px; font-weight:600; color:#f4d6a5; letter-spacing:2px}
.fh-pips {gap:13px}
.fh-pips i {
  display:block; width:8px; height:8px; transform:rotate(45deg);
  background:#151928c7; border:1px solid #d1b78a; box-shadow:1px 1px 4px #0009;
}
.fh-pips i.fh-gone {background:#ad8141}
.fh-pips i.fh-current {background:var(--staff); border-color:#fff8cb; box-shadow:0 0 9px var(--staff); transform:rotate(45deg) scale(1.4)}
.fh-read {position:absolute; top:115px; left:386px; display:flex; align-items:center;
  gap:8px; font-size:18px; letter-spacing:1.3px; text-transform:uppercase;
  color:#ffd9a1; white-space:nowrap; animation:fh-learn .22s ease-out}
.fh-read svg {filter:drop-shadow(0 1px 3px #0b0813)}
.fh-read[hidden] {display:none}
.fh-player .fh-id {left:28px; top:8px; gap:14px}
.fh-you {color:#ffc875; letter-spacing:3px; font-weight:700}
.fh-health {
  position:absolute; top:11px; right:28px; display:flex; align-items:baseline; gap:10px;
  font-size:30px; letter-spacing:1px; font-variant-numeric:tabular-nums;
}
.fh-max {font-size:23px; color:#e2cba6}
.fh-immortal {display:none; align-self:center; filter:drop-shadow(0 1px 3px #090a15)}
.fh-practice .fh-immortal {display:block}
.fh-health.fh-critical {color:#ff7150; text-shadow:0 0 7px #ed1e30,0 2px 4px #090a15}
.fh-player .fh-meter {left:19px; width:822px; top:54px; height:28px; padding:4px}
.fh-player .fh-meter:before {left:-10px}
.fh-player .fh-meter:before,.fh-player .fh-meter:after {width:17px; height:17px}
.fh-player .fh-meter:after {right:-10px}
.fh-player .fh-meter .fh-well:after {background:repeating-linear-gradient(to right,#1a07152e 0 1px,transparent 1px 10%)}
.fh-player:after {
  content:""; position:absolute; left:52px; right:52px; bottom:18px; height:1px;
  background:linear-gradient(90deg,transparent,#dda85d 24%,#fff0bc 50%,#dda85d 76%,transparent);
}
.fh-crown {position:absolute; top:-1px; left:344px; width:172px; filter:drop-shadow(0 2px 3px #080716)}
.fh-wings {opacity:0; transform-origin:center; transform:scaleX(.4); transition:transform .55s,opacity .55s}
.fh-half {
  position:absolute; left:424px; top:83px; width:12px; height:12px;
  background:linear-gradient(120deg,#fff4bd,#955627); border:1px solid #ffedc0;
  transform:rotate(45deg); box-shadow:0 1px 4px #080818;
}
.fh-cloud .fh-wings {opacity:1; transform:none}
.fh-cloud .fh-crown,.fh-cloud .fh-half {filter:drop-shadow(0 0 8px #ffb53acc)}
.fh-cloud .fh-player .fh-life {background:linear-gradient(#ff612f,#ffdb83 8%,#fe8141 22%,#d94e23 48%,#c1321d 52%,#78211d)}
@keyframes fh-drink {from{transform:scale(1)}to{transform:scale(1.14);filter:drop-shadow(0 0 6px #69f2ff)}}
@keyframes fh-learn {from{transform:translateX(-6px);opacity:0}}
.fns-reduced .fh-hud * {animation:none!important; transition:none!important}
.fns-reduced .fh-blink {visibility:hidden}
@media (prefers-reduced-motion:reduce){.fh-hud *{animation:none!important;transition:none!important}}
`;

// A short gold trail makes each loss legible without delaying the real HP.
// A second hit holds the existing trail so several quick hits read as one combo.
function meter(container) {
  const bar = container.querySelector('.fh-meter');
  const life = bar.querySelector('.fh-life');
  const tail = bar.querySelector('.fh-tail');
  const blink = bar.querySelector('.fh-blink');
  let hp, delayed, hold = 0, flare = 0;
  return (value, dt, reset) => {
    if (reset || hp == null) {
      delayed = value;
      hold = flare = 0;
    } else if (value < hp) {
      hold = .24;
      flare = .19;
      blink.style.background = '#ffd09a';
    } else if (value > hp) {
      delayed = value;
      flare = .32;
      blink.style.background = '#96ffff';
    } else if (!flare && value === delayed) return;
    if (value !== hp || reset) {
      hp = value;
      life.style.transform = 'scaleX(' + value + ')';
      bar.setAttribute('aria-valuenow', Math.ceil(value * 100 - 1e-8));
    }
    hold -= dt;
    if (hold <= 0 && delayed > hp) delayed = Math.max(hp, delayed - dt * .9);
    tail.style.transform = 'scaleX(' + delayed + ')';
    blink.style.transform = tail.style.transform;
    blink.style.opacity = Math.min(.6, flare * 2.7);
    flare = Math.max(0, flare - dt);
    if (!flare) blink.style.opacity = 0;
  };
}

const pad = n => String(n).padStart(2, '0');
const ratio = (n, max = 100) => Math.max(0, Math.min(1, n / max));

export function init(ctx, ui) {
  ui.style(css);
  const hud = document.createElement('div');
  hud.className = 'fh-hud';
  hud.setAttribute('aria-hidden','true');
  hud.innerHTML = markup;
  ui.root.append(hud);
  const find = name => hud.querySelector('.fh-' + name);
  const staff = find('staff'), player = find('player');
  const reserve = find('reserve'), status = find('status'), coffeeEl = find('coffee');
  const tell = find('tell'), endurance = find('stamina');
  const prediction = find('read');
  const staffLife = meter(staff), bossLife = meter(player);
  const hp = find('hp'), max = find('max'), health = find('health');
  let shown = false, previousCrew, previousPhase, stamina, drinks, warning, shownHP, sweep = 0;
  let cost, expected;

  function stamp(state, person) {
    previousCrew = person;
    hud.classList.toggle('fh-practice', !!state.practice);
    hud.style.setProperty('--staff', person.color);
    find('tool').setAttribute('d', equipment[person.weapon] || equipment.clipboard);
    staff.querySelector('.fh-name').textContent = person.name;
    const tenure = person.years < 1 ? Math.round(person.years * 12) + ' mo' : person.years + ' yr';
    find('job').textContent = person.job + '  ·  ' + tenure;
    find('round').textContent = state.practice ? 'PRACTICE' : pad(state.index + 1) + ' / ' + pad(state.roster.length);
    find('pips').innerHTML = state.roster.map((_, i) =>
      '<i class="' + (i === state.index ? 'fh-current' : i < state.index && !state.practice ? 'fh-gone' : '') + '"></i>'
    ).join('');
  }

  function update(dt) {
    const state = ctx.state, { enemy, boss } = state;
    const person = state.roster?.[state.index];
    const visible = state.mode === 'fight' && !!person && !!enemy && !!boss;
    if (!visible && !shown) return;
    const reset = !shown || previousCrew !== person || previousPhase !== state.phase;
    if (shown !== visible) {
      shown = visible;
      hud.classList.toggle('fh-visible', shown);
      hud.setAttribute('aria-hidden', String(!shown));
    }
    if (!visible) return;
    if (reset) {
      stamp(state, person);
      previousPhase = state.phase;
      hud.classList.toggle('fh-cloud', state.phase === 2);
      player.querySelector('.fh-name').textContent = state.phase === 2 ? 'The Cloud' : 'Sterling Voss';
      max.textContent = '/ ' + boss.maxHp;
    }
    staffLife(ratio(enemy.hp, enemy.maxHp), dt, reset);
    bossLife(ratio(boss.hp, boss.maxHp), dt, reset);
    const current = Math.max(0, Math.ceil(boss.hp));
    if (current !== shownHP || reset) {
      shownHP = current;
      hp.textContent = current;
      health.classList.toggle('fh-critical', boss.hp <= boss.maxHp * .24);
    }
    if (stamina !== enemy.stamina || reset) {
      stamina = enemy.stamina;
      reserve.style.transform = 'scaleX(' + ratio(stamina, enemy.maxStamina) + ')';
      endurance.setAttribute('aria-valuenow', Math.floor(stamina));
      staff.toggleAttribute('data-tired', stamina < 24);
    }
    // A veteran can spend half a roll on a short step through a move they
    // recognize. The notch and exhaustion verdict use combat's own rule.
    const minimum = evadeCost(state);
    if (minimum !== cost || reset) {
      cost = minimum;
      staff.toggleAttribute('data-step', cost < 24);
    }
    // Only show a firm prediction, based on completed attacks witnessed
    // on the call. It is possible to set it up, then earn a BAITED hit.
    const read = state.read;
    const habit = read?.slot >= 0 && (read.confidence >= .72 || cost < 24)
      ? (read.held >= .8 ? 'Hold' : tact[(state.phase - 1) * 4 + read.slot]) : '';
    if (expected !== habit || reset) {
      expected = habit;
      prediction.hidden = !habit;
      prediction.lastElementChild.textContent = habit ? 'Expects ' + habit : '';
    }
    const drinking = enemy.action === 'heal';
    // The seal only counts down commitments visible on the character. The
    // arc reaches twelve o'clock on contact, never during the recovery.
    const duration = drinking ? enemy.actionDuration : enemy.action === 'attack' ? enemy.windup : 0;
    const progress = duration > 0 && enemy.actionTime < duration ?
      Math.ceil(100 * enemy.actionTime / duration) : 0;
    if (progress !== sweep) {
      sweep = progress;
      tell.style.strokeDashoffset = 100 - sweep;
    }
    const next = drinking ? 'HEALING' : enemy.parry ? 'GUARDING'
      : stamina < cost ? 'EXHAUSTED' : stamina < 24 ? 'LOW' : 'STAMINA';
    if (warning !== next || reset) {
      warning = next;
      status.textContent = warning;
      staff.toggleAttribute('data-guard', !!enemy.parry);
      staff.toggleAttribute('data-drinking', drinking);
    }
    if (drinks !== enemy.heals || reset) {
      drinks = enemy.heals;
      coffeeEl.querySelector('span').textContent = drinks;
      coffeeEl.classList.toggle('fh-empty', !drinks);
    }
  }
  return { update, dispose() { hud.remove(); } };
}
