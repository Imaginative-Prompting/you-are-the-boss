// One stray press of M silences the whole game, and the choice is remembered
// for the next visit. A small plate in the look of the pause sign says so. It
// stands on the title and in the pause menu and only flashes by in a fight.
const css = `
.fn-mute {
  position:absolute; z-index:56; display:flex; align-items:center; gap:9px;
  top:17px; left:50%; height:42px; padding:0 13px; transform:translateX(-50%);
  background:#0b0e1bd9; border:1px solid #dfbe8580; border-radius:4px;
  box-shadow:0 2px 10px #02040a80; color:#fff6df; white-space:nowrap;
  font:600 17px/1 var(--body); letter-spacing:.09em; text-transform:uppercase;
  transition:background-color .15s,border-color .15s;
}
.fn-stage[data-mode=fight] .fn-mute { left:calc(50% + 84px); transform:none }
.fn-mute svg { color:#ff9d87 }
.fn-mute kbd {
  display:inline-flex; align-items:center; justify-content:center;
  min-width:25px; height:26px; padding:0 7px; border:1px solid #ffe9bc9c;
  border-radius:4px; font:600 16px/1 var(--body); letter-spacing:.05em;
}
.fn-mute:hover { background:#1b1f33f2; border-color:#ffe0a8 }
.fn-mute[hidden] { display:none }
`;

export function init(ctx, ui) {
  const audio = ctx.systems?.audio;
  if (!audio?.setMuted) return {};
  ui.style(css);
  const sign = document.createElement('button');
  sign.type = 'button';
  sign.className = 'fn-mute';
  sign.hidden = true;
  sign.setAttribute('aria-label', 'Sound is off. Turn it on');
  sign.innerHTML = '<svg aria-hidden="true" width="22" height="19" viewBox="0 0 22 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" d="M1.5 6.5H5L10 2.2V16.8L5 12.5H1.5Z"/><path d="M14 6.4L20.2 12.6M20.2 6.4L14 12.6"/></svg>Sound off<kbd>M</kbd>';
  sign.addEventListener('click', () => {
    audio.setMuted(false);
    sign.blur();
  });
  ui.root.append(sign);
  let until = 0;
  const off = ctx.on('mute', () => { until = performance.now() + 2200; });
  // Settings has its own line for it, and the full call covers the top edge.
  function update() {
    const { mode, meetingFull } = ctx.state;
    const stands = mode === 'menu' || mode === 'pause' || performance.now() < until;
    const hide = !audio.muted || !stands || !!ui.panel || !!ctx.photo?.active || !!meetingFull;
    if (sign.hidden !== hide) sign.hidden = hide;
  }
  return { update, dispose() { off(); sign.remove(); } };
}
