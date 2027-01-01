import { makeNotice } from './notice.js';
import { makeRecap } from './recap.js';
import { init as chrome } from './chrome.js';
import { init as feed } from './feed.js';
import { init as chat } from './chat.js';
import { init as tiles } from './tiles.js';

// The desktop cut uses the game canvas itself. The transparent feed aperture
// crops it without an extra render pass; gameplay uses a separate PiP director.
const geometry = {
  desktop: {
    frame: [0, 0, 1440, 810],
    chrome: [0, 0, 1440, 92],
    feed: [4, 188, 1110, 618],
    tiles: [4, 95, 1110, 89],
    chat: [1118, 92, 322, 718]
  },
  pip: {
    frame: [0, 0, 360, 192],
    chrome: [0, 0, 360, 42],
    feed: [3, 44, 262, 145],
    tiles: [267, 44, 90, 145],
    toast: [0, 198, 360, 65]
  }
};
const css = `
#fncall {
  position:fixed; top:0; left:0; pointer-events:none; user-select:none;
  transform-origin:0 0; font:400 14px/1.4 "Segoe UI",system-ui,sans-serif;
  text-align:left; color:#f5f5f5; letter-spacing:normal;
}
#fncall [data-slot] { position:absolute; overflow:hidden; box-sizing:border-box }
#fncall [data-slot=feed] { border-radius:5px; box-shadow:0 0 0 8000px #1b1a1a; }
#fncall [data-slot=chrome], #fncall [data-slot=chat] { background:#242424 }
#fncall [data-leave] { pointer-events:auto; cursor:pointer }
#fncall .fncall-pip [data-leave] { pointer-events:none }
#fncall .fncall-pip {
  border-radius:8px; box-shadow:0 0 0 1px #ffffff29,0 6px 22px #06060655;
  background:#1b1a1a; animation:fncall-dock .22s cubic-bezier(.15,.45,.3,1) both;
}
@keyframes fncall-dock {
  from { transform:translateY(-10px);opacity:.15 }
  to { transform:none;opacity:1 }
}
#fncall .fncall-pip [data-slot=feed] { border-radius:3px; box-shadow:none; background:#151515 }
#fncall .fncall-presenter {
  position:absolute; left:14px; bottom:14px; padding:5px 9px; border-radius:4px;
  color:white; background:#151515bd; font-size:13px; display:flex;
  align-items:center; gap:7px; font-weight:500;
}
#fncall .fncall-pip .fncall-presenter {
  font-size:11px; left:7px; bottom:7px; padding:3px 6px; gap:5px;
}
#fncall .fncall-presenter:before {
  content:""; width:7px; height:7px; border-radius:50%; background:#db4553;
}
#fncall .fncall-alone {
  position:absolute; left:50%; top:9%; display:flex; gap:12px; align-items:center;
  transform:translate(-50%,-50%); color:#fff; font-weight:500; box-shadow:0 6px 18px #0005;
  background:#252424; padding:16px 24px; border-radius:6px; border:1px solid #5a5858; font-size:19px;
  animation:fncall-show .28s ease both;
}
@keyframes fncall-show { from { margin-top:-6px; opacity:0 } to { margin-top:0; opacity:1 } }
`;

function node(parent, className, slot) {
  const el = document.createElement('div');
  if (slot) el.dataset.slot = slot;
  if (className) el.className = className;
  parent.appendChild(el);
  return el;
}

function position(el, box) {
  if (!box) { el.style.display = 'none'; return; }
  const [x, y, w, h] = box;
  Object.assign(el.style, { display:'', left:x+'px', top:y+'px', width:w+'px', height:h+'px' });
}

function format(s) {
  if (s.mode === 'intro' ||
    (s.mode === 'defeat' && s.modeTime >= 1.4) ||
    (s.mode === 'win' && s.modeTime >= 2.6)) return 'desktop';
  if (s.mode === 'enter' || s.mode === 'fight' || s.mode === 'victory') return 'pip';
  return '';
}

export function init(ctx) {
  const {state:s, canvas} = ctx;
  const panel = document.createElement('div');
  panel.id = 'fncall';
  panel.style.display = 'none';
  panel.setAttribute('aria-label', 'All hands');
  const style = document.createElement('style');
  style.textContent = css;
  panel.appendChild(style);
  ctx.root.before(panel);
  const frame = node(panel, '', 'frame');
  frame.style.overflow = 'visible';
  const slots = {
    frame, feed:node(frame, '', 'feed'), chrome:node(frame, '', 'chrome'),
    tiles:node(frame, '', 'tiles'), chat:node(frame, '', 'chat'),
    toast:node(panel, '', 'toast')
  };
  const card = node(frame, 'fncall-contact');
  card.style.cssText = 'position:absolute;inset:188px auto auto 0;width:1118px;height:618px;display:none';
  const call = { card, notice:makeNotice(), recap:false, compact:false, visible:false, dark:0, count:s.roster.length + 1,
    speaker:-1, time:0, react:null, toast:slots.toast };
  const systems = {
    chrome: chrome(ctx, slots.chrome, call),
    feed: feed(ctx, slots.feed, call),
    chat: chat(ctx, slots.chat, call),
    tiles: tiles(ctx, slots.tiles, call)
  };
  const components = Object.values(systems);
  const label = node(slots.feed, 'fncall-presenter');
  const alone = node(slots.feed, 'fncall-alone');
  alone.innerHTML = '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="7" r="4"/><path d="M6 14h12q2 0 2 2c0 7-16 7-16 0q0-2 2-2Z"/></svg>' +
    "<span>You're the only one here.</span>";
  const recap = makeRecap(ctx, slots.feed, call, systems);
  // The window's own ways out do what Back does. They leave the recap or the
  // results, and skip a scene that is still running.
  frame.addEventListener('click', event => {
    if (!event.target.closest('[data-leave]') || call.compact) return;
    if (call.recap) recap.leave();
    // On the results a click answers at once, like the Main menu button.
    else if ((s.mode === 'win' || s.mode === 'defeat') && s.modeTime >= s.modeDuration) {
      ctx.emit('ui', {action:'back'});
      ctx.action('menu');
    } else ctx.emit('nav', {key:'back', pad:false, mode:s.mode});
  });
  const previousTransform = canvas.style.transform;
  let view = '', mode = '', width, height, roster;

  function layout(next) {
    view = next;
    width = ctx.width || innerWidth;
    height = ctx.height || innerHeight;
    panel.style.display = view ? 'block' : 'none';
    canvas.style.transform = previousTransform;
    if (!view) return;
    const layout = geometry[view];
    for (const key in slots) position(slots[key], layout[key]);
    if (call.compact) {
      const scale = Math.min(width / 1800, height / 1012.5);
      const x = Math.round(width * .99 - 360 * scale), y = Math.round(height * .025);
      panel.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      frame.className = 'fncall-pip';
      frame.style.overflow = 'hidden';
    } else {
      frame.className = '';
      frame.style.overflow = 'visible';
      const scale = Math.min(width / 1440, height / 810);
      const left = (width - 1440 * scale) * .5, top = (height - 810 * scale) * .5;
      panel.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')';
      // The game is always drawn at its native aspect. Center it under the
      // stage, cover the edges, and let the call frame mask any overscan.
      const [fx, fy, fw, fh] = layout.feed;
      const cx = left + (fx + .5 * fw) * scale - .5 * width;
      const cy = top + (fy + .5 * fh) * scale - .5 * height;
      const k = Math.max(fw / width, fh / height) * scale;
      canvas.style.transform = 'translate(' + cx + 'px,' + cy + 'px) scale(' + k + ')';
    }
  }

  function update(dt) {
    if (roster !== s.roster) {
      roster = s.roster;
      call.time = 0;
      call.react = null;
    }
    if (s.mode !== 'menu' && !s.paused) call.time += dt;
    const inRecap = s.mode === 'pause' && ctx.systems?.ui?.panel === 'meeting';
    if (inRecap !== call.recap) {
      call.recap = inRecap;
      card.style.display = inRecap ? 'block' : 'none';
    }
    const next = call.recap ? 'desktop' : format(s);
    s.meetingFull = next === 'desktop';
    call.compact = next === 'pip';
    call.visible = !!next;
    call.speaker = s.talker?.id ?? -1;
    call.dark = s.mode === 'win' ? roster.length : s.index +
      (s.mode === 'victory' && s.modeTime >= 1.92 ? 1 : 0);
    call.count = roster.length + 1 - call.dark - (s.mode === 'defeat' ? 1 : 0);
    if (view !== next || width !== ctx.width || height !== ctx.height) layout(next);
    if (mode !== s.mode) {
      mode = s.mode;
      label.textContent = call.compact ? 'Executive office' :
        mode === 'defeat' ? roster[s.index].name + ' (Organizer)' : 'Sterling Voss (Organizer)';
      alone.style.display = mode === 'win' ? 'flex' : 'none';
    }
    for (const part of components) part.update(dt);
    recap.update();
  }

  return {
    update, call, systems, nav:recap.nav,
    dispose() {
      canvas.style.transform = previousTransform;
      for (const part of components) part.dispose?.();
      recap.dispose();
      panel.remove();
    }
  };
}
