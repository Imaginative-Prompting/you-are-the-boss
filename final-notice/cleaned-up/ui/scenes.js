import { attachAdvice } from './advice.js';
import { eraser } from './frame.js';
import { canSkip } from '../flow.js';

// The caption, lower thirds and the cut itself share the simulation clock.
// All marks are seconds from the edit. They also work after skipping an edit.
const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => 1 - (1 - clamp(n)) ** 3;
const ending = mode => mode === 'win' || mode === 'defeat';
const cut = mode => mode === 'win' ? 2.6 : 1.4;

// Show the same tenths as the saved meeting report, including after a skip.
function runClock(seconds) {
  const ticks = Math.floor(seconds * 10);
  const mm = Math.floor(ticks / 600);
  const ss = String(Math.floor(ticks / 10) % 60).padStart(2, '0');
  return `${mm}:${ss}.${ticks % 10}`;
}

function resultLine(s, won) {
  const total = s.roster.length;
  const count = won ? total : s.cleared;
  const parts = ['Call ' + s.run, `${count} of ${total} dismissed`];
  if (!won) parts.push(s.roster[s.index].name + ', CEO');
  else if (s.runTime > 0) {
    parts.push('Fight time ' + runClock(s.runTime));
    if (s.personalBest) parts.push('Personal best');
    else if (s.bestTime > 0) parts.push('Best ' + runClock(s.bestTime));
  }
  return parts.join('    ·    ');
}

function titleCard(s, clause) {
  const person = s.roster[s.index], n = s.index + 1, last = n === s.roster.length;
  const tenure = person.years < 1 ? Math.round(person.years * 12) + ' months'
    : person.years + (person.years === 1 ? ' year' : ' years');
  const shift = person.variant && person.variant.id !== 'standard' ? '   ·   Today: ' + person.variant.name : '';
  switch (s.mode) {
    case 'enter':
      return [.08, s.modeDuration, person.name, person.job + '   ·   ' + tenure + ' of service' + shift];
    case 'victory':
      return [.36, s.modeDuration, 'Access Revoked', person.name + '   ·   ' +
        (s.practice ? 'Practice' : last ? 'Last employee' : (s.roster.length - n) + ' remaining')];
    case 'transform': {
      // Explain a simultaneous health cut even when the abbreviated shot
      // has no room for the full phase title.
      const line = clause ? 'Founder’s clause   ·   Both at 50% HP' : 'Phase II';
      if (s.modeDuration < 3) return clause ? [.04, s.modeDuration * .91, '', line] : null;
      return [s.modeDuration * .644, s.modeDuration * .907, 'The Cloud', line];
    }
    case 'defeat':
      return [.10, cut(s.mode), 'You Have Been Replaced', person.name + '   ·   Appointed CEO'];
    case 'win':
      return [.20, cut(s.mode), 'Perfect Efficiency', 'Halcyon   ·   Headcount  01'];
  }
}

// Raised metal type, with the split lozenge and engraved horizontal lines
// inspired by the brass inlay of the office floor.
const css = `
.fn-scene { position:absolute; inset:0; pointer-events:none; color:var(--ivory); font-family:var(--body) }
.fn-scene [hidden],.fn-scene[hidden] { display:none!important }
.fn-scene .fn-card {
  --metal:#f0bf72; --edge:#ba7d3f;
  position:absolute; width:1920px; top:73%; transform:translateY(-50%);
  text-align:center; text-transform:uppercase; isolation:isolate;
}
.fn-scene .fn-card::before {
  content:""; position:absolute; z-index:-1; inset:-106px 0 -98px;
  background:radial-gradient(ellipse 50% 44% at 50% 51%,#090912db,#080a1680 52%,transparent 100%);
}
.fn-scene .fn-credit {
  display:flex; justify-content:center; align-items:center; white-space:pre; gap:20px;
  font:600 24px/32px var(--body); color:var(--metal); letter-spacing:.22em;
  text-shadow:0 1px 3px #000,0 0 12px #100b1a; padding-left:.22em;
}
.fn-scene .fn-credit i {
  position:relative; width:242px; height:2px;
  background:linear-gradient(90deg,transparent,var(--edge) 75%,var(--metal));
}
.fn-scene .fn-credit i:last-child { transform:scaleX(-1) }
.fn-scene .fn-credit i:before {
  content:""; position:absolute; width:110px; height:1px; right:14px; top:5px;
  background:linear-gradient(90deg,transparent,var(--edge));
}
.fn-scene .fn-credit i:after {
  content:""; position:absolute; background:var(--metal); width:8px; height:8px;
  top:-3px; right:0; transform:rotate(45deg);
}
.fn-scene .fn-lettering {
  margin:4px 0 0; padding-left:.09em; letter-spacing:.09em;
  font:500 102px/1.18 var(--display);
  background:linear-gradient(179deg,#fff 15%,#fff1d5 48%,var(--metal) 76%,var(--edge) 98%);
  background-clip:text; -webkit-background-clip:text; color:transparent;
  filter:drop-shadow(0 2px 2px #100915bb) drop-shadow(0 4px 10px #10091566);
}
.fn-scene[data-beat="enter"] .fn-card { --metal:#ffe4a4 }
.fn-scene[data-beat="enter"] .fn-lettering { font-size:96px }
.fn-scene[data-beat="defeat"] .fn-card { --metal:#ff846c; --edge:#ce252d }
.fn-scene[data-beat="defeat"] .fn-lettering { font-size:78px; letter-spacing:.07em }
.fn-scene[data-beat="transform"] .fn-card { top:79%; --metal:#ffdb7d }
.fn-scene[data-beat="transform"] .fn-lettering { font-size:118px; letter-spacing:.15em; padding-left:.15em }
.fn-scene[data-beat="win"] .fn-lettering { font-size:92px }
.fn-scene .fn-speech {
  position:absolute; left:960px; top:957px; width:max-content; max-width:1170px;
  transform:translate(-50%,-50%); padding:8px 30px 10px; text-align:center;
  color:#fffdf7; background:linear-gradient(90deg,transparent,#070912de 4%,#070912eb 50%,#070912de 96%,transparent);
  font:500 calc(32px * var(--fn-caption-scale,1))/1.19 var(--body);
  text-shadow:0 1px 3px #000; text-wrap:balance;
}
.fn-scene .fn-speaker {
  display:inline-block; margin:0 17px 0 6px;
  font:700 calc(22px * var(--fn-caption-scale,1))/1.1 var(--body);
  letter-spacing:.09em; text-transform:uppercase; vertical-align:.11em;
}
.fn-scene[data-beat="fight"] .fn-speech {
  top:866px; max-width:898px; font-size:calc(29px * var(--fn-caption-scale,1));
}
.fn-scene[data-beat="transform"] .fn-speech { top:994px }
.fn-scene.is-full .fn-speech { left:745px; max-width:1140px }
.fn-scene .fn-end {
  position:absolute; width:1480px; height:336px; bottom:6px; left:5px;
  display:flex; flex-direction:column; justify-content:flex-end; align-items:center;
  padding-bottom:63px; isolation:isolate;
  box-sizing:border-box; text-shadow:0 2px 5px #060710,0 1px 18px #0b0915;
}
.fn-scene .fn-end::before {
  content:""; position:absolute; inset:0; z-index:-1;
  background:linear-gradient(transparent,#060916cf 38%,#060916eb 100%);
  mask-image:linear-gradient(90deg,transparent,#000 27%,#000 73%,transparent);
}
.fn-scene .fn-count {
  font:600 23px/1.25 var(--body); text-transform:uppercase; letter-spacing:.16em; color:#ecbf7d;
  text-align:center; white-space:pre;
}
.fn-scene .fn-help { margin:11px 0 29px; font:500 32px/1.2 var(--body); color:#fff8e9; text-align:center }
.fn-scene .fn-choices { display:flex; gap:22px }
.fn-scene button.fn-cue {
  display:inline-flex; gap:15px; justify-content:center; align-items:center; padding:0 24px;
  height:63px; min-width:240px; font:600 23px/1 var(--body);
  color:#fff1d6; background:#0c101ccf; border:1px solid #dfbe875c;
  transition:background-color .15s,color .13s,border-color .15s; letter-spacing:.11em;
  cursor:pointer; text-transform:uppercase;
}
.fn-scene button.fn-cue.fn-skip {
  position:absolute; right:48px; bottom:40px; gap:11px; min-width:0; height:48px;
  background:#080a17a3; color:#fff0cfde; padding:0 15px; font-size:20px; border-color:transparent;
}
.fn-scene.is-full button.fn-cue.fn-skip { right:466px }
.fn-scene .fn-cue kbd {
  display:inline-flex; align-items:center; justify-content:center; min-width:28px; height:28px;
  padding:0 6px; border:1px solid currentColor; border-radius:4px; box-sizing:border-box;
  font:600 17px/1 var(--body); letter-spacing:.04em;
}
.fn-scene.is-pad .fn-cue kbd { padding:0; border-radius:50%; font-size:20px }
.fn-scene .fn-cue kbd + .fn-second { margin-left:-7px }
.fn-scene.is-pad .fn-cue .fn-second { display:none }
.fn-scene button.fn-primary,.fn-scene button.fn-cue:hover,.fn-scene button.fn-cue:focus-visible {
  background-color:#f4d49a; color:#14182b; border-color:#ffecc8;
}
.fn-scene button.fn-cue:hover { background-color:#ffe7b9 }
.fn-scene button.fn-cue:active { background-color:#dfa854 }
.fns-reduced .fn-scene .fn-credit,.fns-reduced .fn-scene .fn-lettering { transform:none!important }
@media (prefers-reduced-motion:reduce) {
  .fn-scene .fn-credit,.fn-scene .fn-lettering { transform:none!important }
  .fn-scene button.fn-cue { transition:none }
}
`;

export function init(ctx, ui) {
  const { state:s } = ctx;
  const advice = attachAdvice(ctx);
  ui.style(css);
  const root = document.createElement('section');
  root.className = 'fn-scene';
  root.hidden = true;
  root.innerHTML = `
    <div class="fn-card" hidden>
      <div class="fn-credit"><i></i><span></span><i></i></div>
      <div class="fn-lettering"></div>
    </div>
    <div class="fn-speech" role="status" hidden><span class="fn-speaker"></span> <span class="fn-spoken"></span></div>
    <button type="button" class="fn-cue fn-skip" hidden><kbd></kbd>Skip</button>
    <div class="fn-end" hidden>
      <div class="fn-count"></div>
      <div class="fn-help"></div>
      <div class="fn-choices">
        <button type="button" class="fn-cue fn-primary"><kbd></kbd><span></span></button>
        <button type="button" class="fn-cue fn-train"><kbd></kbd><span></span></button>
        <button type="button" class="fn-cue fn-main"><kbd></kbd><kbd class="fn-second">${eraser}</kbd>Main menu</button>
      </div>
    </div>`;
  ui.root.append(root);
  const el = name => root.querySelector(name);
  const card = el('.fn-card'), credit = el('.fn-credit'), heading = el('.fn-lettering');
  const speech = el('.fn-speech'), speaker = el('.fn-speaker'), spoken = el('.fn-spoken');
  const skip = el('.fn-skip'), result = el('.fn-end');
  const retry = el('.fn-primary'), train = el('.fn-train'), menu = el('.fn-main');
  const pending = () => s.modeTime < s.modeDuration;
  const perform = action => {
    ui.sound(action === 'menu' ? 'back' : 'select');
    ctx.action(action);
  };
  const cutShort = () => { if (pending() && canSkip(s)) perform('skip'); };
  skip.onclick = cutShort;
  retry.onclick = () => { if (ending(s.mode) && !pending()) perform('restart'); };
  // Start an immortal rehearsal of the same matchup, including the shift
  // and form that ended this attempt. This never advances the call count.
  function practice() {
    if (s.mode !== 'defeat' || pending()) return;
    ui.sound('select');
    ctx.action('practice', {index:s.index, phase:s.phase, run:s.run});
  }
  train.onclick = practice;
  menu.onclick = () => { if (ending(s.mode) && !pending()) perform('menu'); };
  function nav(key) {
    if (!ending(s.mode)) return;
    const go = key === 'confirm' || key === 'start';
    if (pending()) {
      if (go || key === 'back') cutShort();
      return;
    }
    // The press that ended the scene must not also choose what comes next.
    if (s.keyWait > 0) return;
    if (key === 'save') ctx.emit('savePdf');
    else if (key === 'train') practice();
    else if (go) perform('restart');
    else if (key === 'back') perform('menu');
  }

  // Let the whole line remain readable for short barks. The next voice
  // and any cut immediately replace the outgoing subtitle.
  let captionMode, captionTime = 0;
  function say(line) {
    if (!line?.text) return;
    const person = s.roster[line.id];
    speaker.textContent = line.name || person?.name || 'Sterling Voss';
    speaker.style.color = person?.color || '#ffda91';
    spoken.textContent = line.text;
    captionMode = s.mode;
    captionTime = Math.max(1.15, line.duration || 0);
  }
  const off = ctx.on('speech', say);
  let clause = false;
  const offClause = ctx.on('clause', () => { clause = true; });
  const offDuel = ctx.on('duel', () => { clause = false; });

  let previous, device, full, cardData;
  function update(dt) {
    const {mode, modeTime:t, modeDuration:duration} = s;
    if (mode !== previous) {
      previous = mode;
      root.dataset.beat = mode;
      root.hidden = mode === 'menu' || mode === 'pause';
      card.hidden = result.hidden = skip.hidden = speech.hidden = true;
      if (captionMode !== mode) captionTime = 0;
      if (root.hidden) return;
      cardData = titleCard(s, clause);
      if (cardData) {
        heading.textContent = cardData[2];
        credit.querySelector('span').textContent = cardData[3];
      }
    }
    if (root.hidden) return;

    const ready = ending(mode) && t >= duration;
    const big = s.meetingFull ?? (mode === 'intro' || (ending(mode) && t >= cut(mode)));
    if (big !== full) {
      full = big;
      root.classList.toggle('is-full', big);
    }
    const pad = !!s.pad, deviceChanged = pad !== device;
    if (deviceChanged) {
      device = pad;
      root.classList.toggle('is-pad', pad);
      skip.querySelector('kbd').textContent = retry.querySelector('kbd').textContent = pad ? 'A' : 'Enter';
      train.querySelector('kbd').textContent = pad ? 'Y' : 'T';
      menu.querySelector('kbd').textContent = pad ? 'B' : 'Esc';
    }

    if (cardData) {
      const [a,b] = cardData;
      const u = (t - a) / (b - a);
      const hide = u < 0 || u >= 1;
      if (card.hidden !== hide) card.hidden = hide;
      if (!card.hidden) {
        const lift = ease(u * 5);
        card.style.opacity = Math.min(ease(u * 9), clamp((b - t) / .19));
        heading.style.transform = `translateY(${(1-lift)*13}px) scale(${.95+lift*.037+u*.034})`;
        credit.style.transform = `scaleX(${.74+lift*.26})`;
        credit.style.opacity = lift;
      }
    }
    const hideSkip = !Number.isFinite(duration) || ready;
    if (skip.hidden !== hideSkip) skip.hidden = hideSkip;
    if (captionTime > 0) {
      captionTime = Math.max(0, captionTime - dt);
      const hide = ready || !captionTime;
      if (speech.hidden !== hide) speech.hidden = hide;
      if (!speech.hidden) speech.style.opacity = clamp(captionTime * 8);
    }
    if (ready && (result.hidden || deviceChanged)) {
      result.hidden = false;
      const won = mode === 'win';
      const name = s.roster[s.index].name;
      el('.fn-count').textContent = resultLine(s, won);
      el('.fn-help').textContent = won ? 'All meetings have been cancelled.' : advice();
      // A new call begins with the first employee again, however far this one got.
      retry.querySelector('span').textContent = won ? 'Play again' : s.cleared ? 'Start over' : 'Retry';
      train.hidden = won;
      train.querySelector('span').textContent = 'Practice vs ' + name.split(' ')[0];
    }
  }
  return {
    update, nav,
    dispose() {
      off?.(); offClause?.(); offDuel?.();
      advice.dispose?.();
      root.remove();
    }
  };
}
