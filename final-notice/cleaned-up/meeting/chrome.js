import { jobs } from './jobs.js';

// Hand-drawn vector glyphs shared by the meeting's title, toolbar, tiles and chat.
// Each glyph is drawn in a 24x24 box. Their colour follows the parent label.
const paths = {
  shield: '<path d="M3.5 5.4Q8.8 4.8 12 2q3.2 2.8 8.5 3.4v6.5q0 6.1-8.5 10.1Q3.5 18 3.5 11.9Z"/>',
  chat: '<path d="M6.6 21Q9 22 12 22A10 10 0 1 0 3 16.4L2 21q-.4 1.4 1 .9Z"/><path d="M8.6 10h7m-7 4h4.6"/>',
  people: '<circle cx="12" cy="6.8" r="4.8"/><path d="M4.8 13.7h14.4q2 0 2 2 0 6.3-9.2 6.3t-9.2-6.3q0-2 2-2Z"/>',
  raise: '<path d="M5.9 12V5.6a1.55 1.55 0 0 1 3.1 0v4.6-6.7a1.6 1.6 0 1 1 3.2 0v6-5a1.55 1.55 0 1 1 3.1 0v6-4a1.55 1.55 0 0 1 3.1 0v6.8l1.9-1.2c2.2-1.5 4 .8 2.3 2.2-3.7 3-4.9 7.7-11.7 7.7-4.1 0-8.1-3.1-8.1-8V7.4a1.55 1.55 0 0 1 3.1 0Z" transform="translate(-1 0)"/>',
  react: '<circle cx="12" cy="12" r="10.2"/><path d="M8 15.5q4 3.9 8 0"/><g fill="currentColor" stroke="none"><circle cx="8.8" cy="9.7" r="1.25"/><circle cx="15.2" cy="9.7" r="1.25"/></g>',
  view: '<rect x="3" y="3" width="18" height="18" rx="2.8"/><path d="M3 12h18M12 3v18"/>',
  rooms: '<rect x="2" y="12" width="10" height="10" rx="3"/><path d="M2.5 9V6.5q0-4 4-4H17q4 0 4 4V17q0 4-4 4h-2.5"/>',
  recap: '<rect x="4" y="2" width="14" height="18" rx="2.5"/><path d="M20.8 5.7v12.5q0 4.3-4.3 4.3H8M8 6.7h6M8 11h6M8 15.3h4"/>',
  apps: '<rect x="3" y="3" width="18" height="18" rx="2.8"/><path d="M7.4 12h9.2M12 7.4v9.2"/>',
  more: '<g fill="currentColor" stroke="none"><circle cx="4.8" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19.2" cy="12" r="1.7"/></g>',
  camera: '<path fill="currentColor" stroke="none" d="M1 7.5Q1 4 4.5 4h7Q15 4 15 7.5v9q0 3.5-3.5 3.5h-7Q1 20 1 16.5Zm15.3.8 4.6-3q2.1-1.4 2.1 1.3v10.8q0 2.7-2.1 1.3l-4.6-3Z"/>',
  cameraOff: '<path fill="currentColor" stroke="none" d="M1.6 5.4Q1 6 1 8v8.5Q1 20 4.5 20h7q2 0 3-1.4ZM5.5 4h6Q15 4 15 7.5v6Zm10.8 4.3 4.6-3q2.1-1.4 2.1 1.3v10.8q0 2.7-2.1 1.3l-1.4-.9-3.2-3.3Z"/><path d="M2 2l20 20"/>',
  mic: '<rect fill="currentColor" stroke="none" x="7.5" y="1" width="9" height="14" rx="4.5"/><path d="M4.2 11a7.8 7.8 0 0 0 15.6 0M12 19v3.5"/>',
  micOff: '<path d="M2 2l20 20M4.2 11q.4 9.7 11.5 7M19 14q.8-1 .8-3M12 19v3.5"/><path stroke="none" fill="currentColor" d="M7.5 4Q9 1 12 1q4.5 0 4.5 4.5V11l-.3 1.7ZM7.5 9l5.8 5.8q-5.8 1.3-5.8-4.7Z"/>',
  share: '<path stroke="none" fill="currentColor" fill-rule="evenodd" d="M1 6.5Q1 4 3.5 4h17Q23 4 23 6.5v11Q23 20 20.5 20h-17Q1 20 1 17.5ZM11.3 17V9.1l-2.8 2.7-1-1L12 6.2l4.5 4.6-1 1-2.8-2.7V17Z"/>',
  leave: '<path stroke="none" fill="currentColor" d="M2.5 13.7C2.5 6.5 21.5 6.5 21.5 13.7q0 2-1.9 2h-2.2q-1.7 0-1.7-1.8v-1q0-2.6-3.7-2.6t-3.7 2.6v1q0 1.8-1.7 1.8H4.4q-1.9 0-1.9-2Z"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  minimize: '<path d="M5 12h14"/>',
  maximize: '<rect x="5" y="5" width="14" height="14" rx="1.4"/>',
  close: '<path d="M4.5 4.5l15 15M4.5 19.5l15-15"/>',
  pop: '<rect x="5" y="2.5" width="16.5" height="16.5" rx="3.2"/><path d="M2.4 8v10q0 3.5 3.6 3.5h10M10 14l7-7h-5m5 0v5"/>',
  format: '<path d="M2 14L6 3l4 11m-6.6-3.8h5.2m.4 11.7 1.5-4.7L18 9.7c2.5-2.5 5.8.7 3.3 3.3l-7.5 7.5ZM16.8 11l3.2 3.2"/>',
  attach: '<path d="M5 13 15 3c3.6-3.6 8.2 1.3 4.9 4.8L7.5 20.2C3.2 24.5-2.3 18.5 2 14.5l10-10" transform="translate(2 1) scale(.92)"/><path d="m7.1 13.1 6.4-6.4c1.8-1.8 4 .4 2.3 2.1l-8.1 8.1"/>',
  add: '<path d="M2 12h20M12 2v20"/>',
  send: '<path d="M2.5 2.4 22 12 2.5 21.6 5.5 12Zm3 9.6h8.7"/>'
};

export function icon(name, size = 20) {
  return '<svg aria-hidden="true" width="' + size + '" height="' + size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    (paths[name] || '') + '</svg>';
}

// The same toolbar folds into the corner between cutscenes. No hidden copies
// of the room, roster or camera are needed.
const style = `
.fncall-chrome {
  height:100%; background:#242424; color:#f5f5f5;
  font-size:12px; line-height:1; letter-spacing:normal;
  text-transform:none; text-shadow:none; font-weight:400;
  box-shadow:inset 0 -1px 0 #11111152;
}
.fncall-chrome svg { display:block; flex-shrink:0 }
.fncall-titlebar, .fncall-toolbar, .fncall-sys, .fncall-glyph {
  display:flex; align-items:center;
}
.fncall-titlebar {
  height:36px; box-sizing:border-box; padding:6px 0 0 16px; gap:7px;
}
.fncall-sys { margin-left:auto; color:#eee }
.fncall-sys svg { margin:0 12px }
.fncall-sys svg:first-child { padding-right:12px; border-right:1px solid #ffffff20; margin-right:4px }
.fncall-sys .fncall-x { display:flex; align-items:center; height:36px; margin:-6px 0 0; padding-top:6px; box-sizing:border-box }
.fncall-sys .fncall-x svg { margin:0 12px; padding:0; border:0 }
.fncall-sys .fncall-x:hover { background:#c4314b; color:#fff }
.fncall-toolbar { height:56px; padding:0 12px 0 15px; color:#efefef }
.fncall-toolbar > svg { margin-bottom:4px }
.fncall-rec {
  width:14px; height:14px; box-sizing:border-box; padding:2px;
  margin:0 0 4px 8px; border:1.4px solid #ef6c70;
  border-radius:50%; background:#ed545d content-box; animation:fncall-rec-start .24s ease-out;
}
@keyframes fncall-rec-start { from { opacity:.25; transform:scale(.6) } }
.fncall-clock { font-variant-numeric:tabular-nums; font-size:14px; margin:0 auto 4px 9px; font-weight:500 }
.fncall-ctrl {
  width:56px; position:relative; display:flex; flex-direction:column; justify-content:center;
  align-items:center; height:100%; box-sizing:border-box; padding-bottom:5px; gap:4px;
}
.fncall-glyph { position:relative; justify-content:center; gap:1px }
.fncall-ctrl-label { line-height:12px; font-size:10px }
.fncall-chat-btn, .fncall-on-recap .fncall-recap-btn { color:#b3b6ff }
.fncall-chat-btn:after, .fncall-on-recap .fncall-recap-btn:after {
  content:''; position:absolute; bottom:0; width:38px; height:3px;
  border-radius:3px 3px 0 0; background:currentColor;
}
.fncall-hands:not(:empty) {
  position:absolute; top:1px; right:4px; border-radius:50%; width:14px; height:14px;
  text-align:center; font-size:10px; font-weight:600; line-height:14px;
  color:#242424; background:#ffdb57; box-shadow:0 0 0 1.5px #242424; animation:fncall-rec-start .15s;
}
.fncall-divider { height:28px; width:1px; margin:0 7px 8px 8px; background:#ffffff35 }
.fncall-chevron { width:20px; color:#d9d9d9; display:flex; justify-content:center }
.fncall-camera-btn, .fncall-mic-btn { width:52px }
.fncall-share-btn { width:58px }
.fncall-leave-btn { width:40px; color:#ff8186 }
.fncall-leave-btn:hover { color:#ffc4c7 }
.fncall-leave-btn + .fncall-chevron { width:16px }
.fncall-chrome.fncall-folded .fncall-titlebar,
.fncall-folded .fncall-ctrl-label, .fncall-folded .fncall-desktop, .fncall-folded .fncall-chevron,
.fncall-folded .fncall-chat-btn:after { display:none }
.fncall-folded .fncall-toolbar { height:42px; padding:0 10px 0 12px }
.fncall-folded .fncall-toolbar > svg { margin-bottom:0 }
.fncall-folded .fncall-clock { margin-bottom:0; margin-left:6px }
.fncall-folded .fncall-ctrl { width:34px; padding:0 }
.fncall-folded .fncall-glyph svg { width:19px; height:19px }
.fncall-folded .fncall-people-btn { width:42px }
.fncall-folded .fncall-glyph { gap:3px }
.fncall-folded .fncall-divider { margin:0 7px; height:22px }
.fncall-folded .fncall-chat-btn { color:inherit }
.fncall-folded .fncall-has-chat .fncall-glyph:after {
  content:''; position:absolute; right:-2px; top:-1px;
  width:7px; height:7px; border-radius:50%; background:#ff6269; box-shadow:0 0 0 1.5px #242424;
}
.fncall-folded .fncall-leave-btn { background:#c4314b; color:white; width:38px; height:26px; border-radius:4px }
.fncall-folded .fncall-leave-btn svg { width:21px; height:21px }
.fncall-attachment:not([hidden]) {
  display:flex; align-items:center; gap:9px; cursor:pointer; pointer-events:auto;
  font:500 14px/1.4 "Segoe UI",system-ui,sans-serif; color:#f5f5f5;
  position:absolute; left:142px; top:44px; padding:0 11px;
  height:36px; background:#333334; border:1px solid #616162; border-radius:5px;
}
.fncall-attachment:hover, .fncall-attachment:focus-visible { background:#41405a; border-color:#b3b6ff }
.fncall-attachment:disabled { color:#c7c7c7; cursor:default }
.fncall-attachment kbd {
  min-width:18px; font:600 11px/18px "Segoe UI",system-ui,sans-serif;
  border:1px solid #aaa; border-radius:4px; color:#f5f5f5;
}
`;

function control(name, desktop = false) {
  const classes = 'fncall-ctrl fncall-' + name + '-btn' + (desktop ? ' fncall-desktop' : '');
  const count = name === 'people' ? '<span class="fncall-count"></span>' : '';
  const badge = name === 'raise' ? '<span class="fncall-hands"></span>' : '';
  return '<span class="' + classes + '"' + (name === 'leave' ? ' data-leave' : '') + '>' + badge + '<span class="fncall-glyph">' +
    icon(name, 22) + count + '</span><span class="fncall-ctrl-label">' +
    name[0].toUpperCase() + name.slice(1) + '</span></span>';
}

function titlebar() {
  // A small pixel-aligned version of the Halcyon wing emblem.
  const wing = 'M1 5l7 1-1 2-4-.5ZM3 8.5l4 .5 1 2-3-.5ZM5 11.5l3 .5 1 3Z';
  return '<div class="fncall-titlebar">' +
    '<svg width="17" height="17" viewBox="0 0 20 20"><rect width="20" height="20" rx="4" fill="#56578d"/>' +
      '<g fill="#fff"><path d="' + wing + '"/><path d="' +
      wing + '" transform="translate(20 0) scale(-1 1)"/><path d="M10 5L12 8L10 15L8 8Z"/></g></svg>' +
    'All hands<div class="fncall-sys">' + ['more','minimize','maximize'].map(k => icon(k,16)).join('') +
    '<span class="fncall-x" data-leave>' + icon('close',16) + '</span></div></div>';
}

function toolbar() {
  const divider = '<span class="fncall-divider"></span>';
  const chevron = '<span class="fncall-chevron">' + icon('down', 13) + '</span>';
  return '<div class="fncall-toolbar">' + icon('shield', 18) +
    '<span class="fncall-rec fncall-desktop" hidden></span><span class="fncall-clock"></span>' +
    control('chat') + control('people') + control('raise', true) + control('react', true) +
    control('view', true) + control('rooms', true) + control('recap', true) + control('apps', true) + control('more') +
    divider + control('camera') + chevron + control('mic') + chevron + control('share') +
    divider + control('leave') + chevron + '</div>';
}

function clock(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const two = n => String(n).padStart(2, '0');
  return (hours ? hours + ':' : '') + two(minutes) + ':' + two(seconds % 60);
}

// The same timing drives the raised hands on the desktop attendee tiles.
function raisedHands({mode, modeTime:t, index, roster}) {
  if (mode === 'intro') return Math.min(roster.length, Math.max(0, Math.ceil((t - 5.8) / .12)));
  if (mode === 'defeat' && t > 4.5 && index < roster.length - 1) return 1;
  return 0;
}

export function init(ctx, el, call) {
  const bar = document.createElement('div');
  bar.className = 'fncall-chrome';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<style>' + style + '</style>' + titlebar() + toolbar();
  el.appendChild(bar);
  const button = document.createElement('button');
  button.className = 'fncall-attachment';
  button.type = 'button';
  button.hidden = true;
  button.innerHTML = '<svg viewBox="0 0 22 24" width="18" height="21" aria-hidden="true">' +
    '<path fill="#c54549" d="M2 1h11l7 7v15H2Z"/><path fill="#ffc5c7" d="M13 1v7h7Z"/>' +
    '<path stroke="#fff" fill="none" stroke-width="1.8" d="M11 9v10m-4-4 4 4 4-4"/></svg>' +
    '<span>Download Saved jobs.pdf</span><kbd>P</kbd>';
  el.appendChild(button);
  const attachment = jobs(ctx, button);
  const count = bar.querySelector('.fncall-count');
  const timer = bar.querySelector('.fncall-clock');
  const chat = bar.querySelector('.fncall-chat-btn');
  const raised = bar.querySelector('.fncall-hands');
  const recording = bar.querySelector('.fncall-rec');
  let lastCount, lastTime, compact, message, recap = false, hands = 0;
  function update() {
    attachment.update();
    call.raised = call.recap ? 1 : raisedHands(ctx.state);
    if (!call.visible) return;
    if (recap !== !!call.recap) {
      recap = !!call.recap;
      bar.classList.toggle('fncall-on-recap', recap);
    }
    if (compact !== call.compact) {
      compact = call.compact;
      bar.classList.toggle('fncall-folded', compact);
    }
    if (lastCount !== call.count) {
      lastCount = call.count;
      count.textContent = lastCount;
    }
    const time = Math.floor(call.time);
    if (time !== lastTime) {
      lastTime = time;
      timer.textContent = clock(time);
    }
    const hasChat = compact && call.react?.age < 2.6;
    if (hasChat !== message) {
      message = hasChat;
      chat.classList.toggle('fncall-has-chat', message);
    }
    if (compact) return;
    // Mirror the hands on the attendee tiles and the system events in chat.
    const {mode, modeTime:t} = ctx.state;
    if (call.raised !== hands) {
      hands = call.raised;
      raised.textContent = hands || '';
    }
    const hide = mode === 'win' || (mode === 'intro' && t < 1.2);
    if (hide !== recording.hidden) recording.hidden = hide;
  }
  update();
  return { update, dispose() { attachment.dispose(); button.remove(); bar.remove(); } };
}
