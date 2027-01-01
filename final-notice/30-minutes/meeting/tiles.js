import { drawPortrait } from './portraits.js';
import { icon } from './chrome.js';
import { createContacts } from './contacts.js';

const delays = [.48, .08, .25, .17, 0, .28, .06, .03];

const css = `
.fncall-strip{position:absolute;inset:0;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-auto-rows:1fr;gap:4px}
.fncall-strip.fncall-mini{grid-template-columns:repeat(2,minmax(0,1fr));gap:2px}
.fncall-tile{position:relative;overflow:hidden;contain:strict;border-radius:5px;background:#0e0e0e}
.fncall-mini .fncall-tile{border-radius:3px}
.fncall-tile canvas{display:block;width:100%;height:100%}
.fncall-tile::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px #ffffff13}
.fncall-tile[data-state=speaking]::after,.fncall-tile[data-state=presenting]::after{
  box-shadow:inset 0 0 0 2px #aaaefe,inset 0 0 0 3px #24244c70}
.fncall-tile[data-state=active]::after{box-shadow:inset 0 0 0 2px #a8acf8}
.fncall-tag,.fncall-badge,.fncall-offline,.fncall-presenting{
  position:absolute;display:flex;align-items:center;justify-content:center;color:#fff}
.fncall-tag,.fncall-badge{
  border-radius:3px;line-height:1;font-size:10px;font-weight:500;gap:4px;
  padding:3px 5px;left:5px;bottom:5px;background:#161616b8}
.fncall-tag{white-space:nowrap}
.fncall-tag span{display:flex}
.fncall-badge{top:5px;bottom:auto;background:#181818d9;font-size:12px}
.fncall-badge:empty,.fncall-mini .fncall-tag,.fncall-mini .fncall-number{display:none}
.fncall-mini .fncall-badge{left:2px;top:2px;padding:1px}
.fncall-mini .fncall-badge svg{width:12px;height:12px}
.fncall-offline,.fncall-presenting{inset:0;display:none}
.fncall-offline{color:#666}
.fncall-presenting{font-size:11px;gap:4px;flex-direction:column;padding-bottom:14px}
.fncall-tile[data-state=presenting]{background:#353652}
.fncall-tile[data-state=presenting] .fncall-presenting,.fncall-tile[data-state=gone] .fncall-offline{display:flex}
.fncall-tile[data-state=gone] canvas,.fncall-tile[data-state=presenting] canvas{visibility:hidden}
.fncall-tile[data-state=gone] .fncall-tag{color:#999;background:none}
.fncall-mini .fncall-offline svg{width:15px;height:15px}
.fncall-badge svg{animation:fncall-raise .24s ease-out}
@keyframes fncall-raise{from{transform:translateY(5px) scale(.4)}70%{transform:translateY(-1px) scale(1.1)}}
`;

const hand = `<svg width="17" height="17" viewBox="0 0 24 24">
  <path fill="#f4a51a" d="M7 20C4 15 2 12 2 10c0-1.6 2-2.1 3-1l2 2V4a1.7 1.7 0 0 1 3.4-.2V2.3a1.7 1.7 0 1 1 3.4 0v1a1.7 1.7 0 1 1 3.4 0v2a1.7 1.7 0 0 1 3.4 0v9c0 11-10.4 11.3-13.6 5.7"/>
  <path fill="#ffdb57" d="M7 18C5 14 1.5 10 3 9.2c1.7-.8 3.3 2 5 4V4a1.1 1.1 0 0 1 2.2 0v6h1V2.3a1.1 1.1 0 1 1 2.2 0V10h1V3.3a1.1 1.1 0 0 1 2.2 0V10h1V5.3a1.1 1.1 0 0 1 2.2 0V14C19.8 22 11 24 7 18"/>
</svg>`;
const heart = `<svg width="17" height="17" viewBox="0 0 24 24">
  <path fill="#ff555d" d="M12 22C8 19 1 14 1 8c0-6 8-8 11-3C15 0 23 2 23 8c0 6-7 11-11 14"/>
  <path fill="none" stroke="#ffacb6" stroke-width="2" stroke-linecap="round" d="M4 8q.4-2.8 3-3"/>
</svg>`;
const gasp = `<svg width="17" height="17" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="11.5" fill="#f6a32a"/>
  <ellipse cx="12" cy="11" rx="10.8" ry="10.4" fill="#ffdf54"/>
  <g fill="#48232a"><ellipse cx="7" cy="8.5" rx="1.6" ry="2.5"/><ellipse cx="17" cy="8.5" rx="1.6" ry="2.5"/>
  <ellipse cx="12" cy="16" rx="3" ry="4"/></g>
</svg>`;

// Simulate the lost macroblocks of a dying stream, entirely in its 90×72 buffer.
function signalLoss(g, frame, amount) {
  const {width:w, height:h} = g.canvas;
  g.save();
  g.imageSmoothingEnabled = false;
  const size = amount < .55 ? 12 : 6;
  g.drawImage(g.canvas, 0, 0, size, size);
  g.drawImage(g.canvas, 0, 0, size, size, 0, 0, w, h);
  g.fillStyle = '#111116';
  g.globalAlpha = amount * .85;
  g.fillRect(0,0,w,h);
  for (let n = 0; n < 8; n++) {
    const v = (n * 19 + frame * 17) % 48;
    g.fillStyle = n % 3 ? '#757389' : '#202326';
    g.fillRect((v % 8) * 12, Math.floor(v / 8) * 12, 12 + n * 6, 12);
  }
  g.restore();
}

function createTile(el, person, i) {
  const tile = document.createElement('div');
  tile.className = 'fncall-tile';
  tile.innerHTML = `<canvas></canvas><div class="fncall-offline">${icon('cameraOff',22)}</div>
    <div class="fncall-presenting">${icon('share',22)}Presenting</div>
    <div class="fncall-tag"><span></span></div><div class="fncall-badge"></div>`;
  const tag = tile.querySelector('.fncall-tag');
  tag.append(person.name);
  const badge = tile.querySelector('.fncall-badge');
  const canvas = tile.firstElementChild;
  const portrait = canvas.getContext('2d', {alpha:false});
  const badges = {hand:`<span class="fncall-number">${i + 1}</span>${hand}`,
    first:`<span class="fncall-number">1</span>${hand}`, heart, gasp};
  el.append(tile);
  let compact, status, reaction, tick;
  return (small, next, mood, emoji, time, speaking, loss, introTime) => {
    if (compact !== small) {
      compact = small;
      canvas.width = compact ? 90 : 270;
      canvas.height = compact ? 72 : 178;
      tick = -1;
    }
    if (status !== next) {
      tile.dataset.state = status = next;
      tag.firstElementChild.innerHTML = icon(status === 'speaking' || status === 'presenting' ? 'mic' : 'micOff', 12);
      tick = -1;
    }
    if (reaction !== emoji) {
      reaction = emoji;
      badge.innerHTML = badges[emoji] || '';
    }
    // Stagger webcam frames so eight callers don't repaint in the same tick.
    if (status === 'gone' || status === 'presenting') return;
    const frame = Math.floor(time * (compact ? 8 : 12) + i * .375);
    if (tick !== frame) {
      tick = frame;
      drawPortrait(portrait, person.id, time, mood, speaking, introTime);
      if (loss > 0) signalLoss(portrait, frame, loss);
    }
  };
}

export function init(ctx, el, call) {
  const style = document.createElement('style');
  style.textContent = css;
  const strip = document.createElement('div');
  strip.className = 'fncall-strip';
  el.append(style, strip);
  const tiles = ctx.state.roster.map((person, i) => createTile(strip, person, i));
  const contacts = createContacts(ctx, strip, call);
  let lastHit = -10, cheering = false, compact, reaction, watcher = 0;
  function respond(emoji, force = false) {
    const {index} = ctx.state;
    const count = tiles.length - index - 1;
    if (count < 1 || (!force && reaction && call.time - reaction.start < 2.4)) return;
    const i = index + 1 + watcher++ % count;
    reaction = {i, emoji, start:call.time + .21 + .04 * (i % 4)};
  }
  const offHit = ctx.on('hit', ({target, grab, lethal, damage}) => {
    lastHit = call.time;
    cheering = target === 'boss';
    if (!cheering && (grab || lethal || damage >= 30)) respond('gasp', lethal);
    if (cheering && damage >= 14) respond('heart');
  });
  const offMiss = ctx.on('miss', ({target, reason}) => {
    if (target === 'enemy' && reason === 'block') respond('heart');
  });
  const offDuel = ctx.on('duel', () => {
    lastHit = -10;
    reaction = null;
    watcher = ctx.state.run || 0;
  });

  function update() {
    contacts.update();
    if (!call.visible) return;
    if (compact !== call.compact) {
      compact = call.compact;
      strip.classList.toggle('fncall-mini', compact);
    }
    const {mode, modeTime:t, index, phase, talker} = ctx.state;
    const {speaker, dark, time, react, recap, raised:hands} = call;
    const introTime = mode === 'intro' ? t : undefined;
    for (let i = 0; i < tiles.length; i++) {
      const live = i >= dark;
      const onMic = speaker === i;
      const next = !live ? 'gone' : mode === 'defeat' && i === index ? 'presenting'
        : onMic ? 'speaking' : (compact || recap) && i === index ? 'active' : 'watching';
      let mood = 'neutral', emoji = '', loss = 0;
      if (live && recap) {
        if (i === index) { mood = 'worried'; emoji = 'first'; }
      } else if (live && mode === 'intro') {
        // "I've saved every job ... as a PDF." The intern is last to catch on.
        const delay = delays[i];
        if (t > 2.28 + delay && i < 6) mood = 'happy';
        if (t > 2.55 + delay && (i === 0 || i === 1 || i === 3)) emoji = 'heart';
        if (t > 4.28 + delay) { mood = i % 3 === 1 ? 'worried' : 'surprised'; emoji = ''; }
        if (i < hands) emoji = 'hand';
      } else if (live && mode === 'defeat') {
        const beat = 3.56 + .13 * (i % 4);
        mood = t < beat ? 'happy' : t < beat + .9 ? 'surprised' : 'worried';
        if (t < beat && (i - index) % 2 === 1) emoji = 'heart';
        if (hands > 0 && i === index + 1) emoji = 'first';
      } else if (live) {
        const age = time - lastHit - (i % 3) * .06;
        if (mode === 'victory' && i === index) {
          mood = 'surprised';
          loss = Math.max(0, (t - 1.32) / .60);
        } else if (phase === 2 && t < 1.5) mood = 'surprised';
        else if (age > 0 && age < 1.2) mood = cheering ? 'happy' : 'worried';
        else if (i === index || react?.index === i && react.age < 1) mood = 'worried';
        if (i === index) emoji = loss ? '' : 'hand';
        else if (reaction?.i === i && time > reaction.start && time < reaction.start + 1.32) emoji = reaction.emoji;
        else if (react?.index === i && react.tactical && react.age < 1.4) emoji = 'hand';
      }
      tiles[i](compact, next, mood, emoji, time, onMic && (talker?.level ?? 1) > .08, loss, introTime);
    }
  }
  return {
    update, nav:contacts.nav,
    dispose() {
      offHit?.();
      offMiss?.();
      offDuel?.();
      contacts.dispose();
      el.replaceChildren();
    }
  };
}
