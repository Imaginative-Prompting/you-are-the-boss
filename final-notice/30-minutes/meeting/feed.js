// A second edit of the live fight for the all-hands window. Sample the
// finished frame while it is still on the GPU, before WebGL presents it.
// The large intro and outro feeds are the game canvas itself (index.js).
import { Vector3 } from 'three';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const follow = (a, b, rate, dt) => b + (a - b) * Math.exp(-rate * dt);
const WIDTH = 320, HEIGHT = 180;
const INTERVAL = 1 / 18;

// A circular contact sheet, reused across duels. The chat can auto-attach
// a looping replay of the last blow. No pixel readback, audio or encoding.
function recorder(call, state) {
  const cols = 6, capacity = cols * cols;
  const stamps = new Float64Array(capacity);
  const cues = new Array(capacity);
  const sheet = document.createElement('canvas'), clip = document.createElement('canvas');
  sheet.width = cols * WIDTH;
  sheet.height = cols * HEIGHT;
  clip.width = WIDTH;
  clip.height = HEIGHT;
  clip.setAttribute('aria-label', 'Replay of the last exchange');
  const src = sheet.getContext('2d', {alpha:false});
  const dst = clip.getContext('2d', {alpha:false});
  let frames = 0, time = 0, shown = -1, clock = 0, last = '', cue;
  function reset() {
    frames = time = clock = 0;
    shown = -1;
    cue = null;
    call.clip = null;
  }
  function hit({target, damage}) {
    if (state.mode !== 'fight') return;
    const self = target === 'boss';
    const name = self ? 'YOU' : state.roster[state.index].name.split(' ')[0].toUpperCase();
    cue = { text:name + '  −' + Math.round(damage) + ' HP', ink:self ? '#ffa497' : '#ffe4a8', at:time };
  }
  // The review slide annotates the exchange. Leave the copy in chat clean.
  function annotate(pos, progress) {
    const cue = cues[pos];
    if (cue) {
      dst.font = 'bold 10px system-ui, sans-serif';
      const w = Math.ceil(dst.measureText(cue.text).width) + 14;
      dst.fillStyle = 'rgba(17,18,32,.85)';
      dst.beginPath();
      dst.roundRect(7, HEIGHT - 28, w, 19, 3);
      dst.fill();
      dst.fillStyle = cue.ink;
      dst.fillText(cue.text, 14, HEIGHT - 15);
    }
    dst.fillStyle = '#201f32';
    dst.fillRect(0, HEIGHT - 2, WIDTH, 2);
    dst.fillStyle = '#bcbeff';
    dst.fillRect(0, HEIGHT - 2, Math.ceil(WIDTH * progress), 2);
  }
  function update(dt) {
    const { mode } = state;
    if (mode !== last) {
      last = mode;
      if (mode === 'menu' || mode === 'enter' || mode === 'transform') reset();
      const publish = mode === 'pause' ? frames > 0 : (mode === 'win' || mode === 'defeat') && frames >= 3;
      call.clip = publish && dst ? clip : null;
      clock = 0;
      shown = -1;
    }
    if (!call.clip || !call.visible) return;
    // Timestamps keep the clip at a constant speed even on slower devices.
    const oldest = Math.max(0, frames - capacity);
    const start = Math.max(time - 2, stamps[oldest % capacity]);
    let i = oldest;
    while (i + 1 < frames && stamps[(i + 1) % capacity] <= start + clock) ++i;
    const pos = i % capacity;
    if (pos !== shown) {
      const x = pos % cols * WIDTH, y = Math.floor(pos / cols) * HEIGHT;
      dst.drawImage(sheet, x, y, WIDTH, HEIGHT, 0, 0, WIDTH, HEIGHT);
      if (mode === 'pause') annotate(pos, (stamps[pos] - start) / Math.max(.001, time - start));
      shown = pos;
    }
    clock = (clock + dt * .75) % (time - start + .48);
  }
  function capture(feed, dt) {
    if (!src) return;
    if (state.mode !== 'fight' && !((state.mode === 'defeat' || state.mode === 'victory') && state.modeTime < .38)) return;
    const pos = frames++ % capacity;
    stamps[pos] = time += dt;
    cues[pos] = cue && time - cue.at < .48 ? cue : null;
    src.drawImage(feed, pos % cols * WIDTH, Math.floor(pos / cols) * HEIGHT);
  }
  return { update, capture, reset, hit };
}

export function init(ctx, el, call) {
  const feed = document.createElement('canvas');
  feed.width = WIDTH;
  feed.height = HEIGHT;
  feed.className = 'fncall-video';
  feed.style.cssText = 'display:none;width:100%;height:100%;object-fit:cover';
  feed.setAttribute('aria-hidden', 'true');
  el.appendChild(feed);
  const g = feed.getContext('2d', { alpha: false });
  const { canvas, camera, state } = ctx;
  const replay = recorder(call, state);
  const head = new Vector3(), feet = new Vector3(), chair = new Vector3();
  const tip = new Vector3(), crown = new Vector3();

  let live = false, wait = 0, elapsed = 0, mode = '', shot = '', age = 0;
  let cx = .5, cy = .5, h = 1;

  function frame(dt) {
    const { boss, enemy } = state;
    const ratio = WIDTH * canvas.height / (HEIGHT * canvas.width);
    const limit = Math.min(1, 1 / ratio);
    const cut = state.mode !== mode;
    mode = state.mode;
    // Leave all the choreographed work to the main director outside combat.
    if (!boss || !enemy || mode !== 'fight') {
      cx = cy = .5;
      h = limit;
      shot = '';
      return;
    }
    // Coordinates are normalized across the original image. Track an actual
    // animated head for rolls, rather than zooming in on the space above it.
    if (ctx.staffRig?.head) head.setFromMatrixPosition(ctx.staffRig.head.matrixWorld);
    else head.set(enemy.x, 1.66, enemy.z);
    head.project(camera);
    feet.set(enemy.x, 0, enemy.z).project(camera);
    crown.set(enemy.x, 1.93 * (ctx.staffRig?.profile?.height || 1), enemy.z).project(camera);
    chair.set(boss.x, state.phase === 2 ? 1.9 : 1.32, boss.z).project(camera);

    const x = .5 + (head.x + feet.x) * .25;
    const y = .5 - (head.y + feet.y) * .25;
    const bx = .5 + chair.x * .5, by = .5 - chair.y * .5;
    // Account for a standing figure even mid-crouch, or the lens pumps
    // every time a fighter ducks their head under a swing.
    const size = clamp(Math.max((head.y - feet.y) * .6, (crown.y - feet.y) * .45), .10, .8);
    const valid = x >= 0 && x <= 1 && y >= 0 && y <= 1 && head.z < 1;
    if (!valid || !Number.isFinite(bx + by)) {
      cx = cy = .5;
      h = limit;
      shot = '';
      return;
    }

    // Give each shot time to read. Stay close on a desperate stamina
    // recovery or a heal, go wide on the downstroke of a boss move.
    age += dt;
    const healing = enemy.action === 'heal';
    let top = y - size * .61, bottom = y + size * .45;
    // Leave room for raised weapons without chasing the tip across a cut.
    if (ctx.staffRig?.tip && !healing) {
      tip.setFromMatrixPosition(ctx.staffRig.tip.matrixWorld).project(camera);
      const eyeline = .5 - tip.y * .5;
      if (tip.z < 1 && eyeline > 0 && eyeline < 1) {
        top = Math.min(top, Math.max(y - size * 1.34, eyeline - size * .06));
        bottom = Math.max(bottom, Math.min(y + size * .83, eyeline + size * .05));
      }
    }
    const spread = bottom - top;
    const hit = boss.move && !boss.held && boss.actionTime >= boss.move.windup - .17;
    let next = shot;
    if (!shot || healing) next = 'single';
    else if (age > .85) {
      if (hit) next = 'pair';
      else if (enemy.stamina < 24 || enemy.action === 'attack' || age > 2) next = 'single';
      else if (age > 1.75 && enemy.action === 'dash') next = 'pair';
    }
    const changed = cut || shot !== next;
    if (changed) age = 0;
    shot = next;
    let tx, ty, th;
    if (shot === 'pair') {
      tx = (bx + x) * .5;
      ty = (by + y) * .5;
      th = Math.max(.45, Math.abs(bx - x) * 1.55 / ratio, Math.abs(by - y) * 1.45 + size, size * 2);
    } else {
      // Room in front of the subject for a lunge, and a gentle push in.
      th = Math.max(.22, size * (healing ? 1.34 : 1.65) - Math.min(size * .10, age * .023));
      tx = x + clamp((bx - x) * .28, -th * ratio * .12, th * ratio * .12);
      ty = (top + bottom) * .5;
    }
    th = Math.min(limit, Math.max(th, 1.15 * spread));
    h = Math.min(limit, Math.max(1.08 * spread, changed ? th : follow(h, th, 5, dt)));
    cx = changed ? tx : follow(cx, tx, 13, dt);
    cy = changed ? ty : follow(cy, ty, 12, dt);

    // Reel in a rapid dodge even if the camera is still catching up.
    cx = clamp(cx, x - h * ratio * .31, x + h * ratio * .31);
    cy = clamp(cy, bottom - h * .465, top + h * .465);
    cx = clamp(cx, h * ratio / 2, 1 - h * ratio / 2);
    cy = clamp(cy, h / 2, 1 - h / 2);
  }

  function update(dt) {
    replay.update(dt);
    const show = call.visible && call.compact;
    if (live === show) return;
    live = show;
    feed.style.display = live ? 'block' : 'none';
    mode = shot = '';
    wait = elapsed = 0;
  }

  function capture({ dt }) {
    if (!live && !(state.mode === 'defeat' && state.modeTime < .38 && call.clip)) return;
    if (!g || !canvas.width || !canvas.height) return;
    elapsed += dt;
    wait -= dt;
    if (wait > 0 && mode === state.mode) return;
    wait = Math.max(0, wait + INTERVAL);
    frame(elapsed);
    const sh = Math.min(canvas.height, h * canvas.height);
    const sw = sh * WIDTH / HEIGHT;
    g.drawImage(canvas, cx * canvas.width - sw / 2, cy * canvas.height - sh / 2,
                sw, sh, 0, 0, WIDTH, HEIGHT);
    replay.capture(feed, elapsed);
    elapsed = 0;
  }
  const off = [
    ctx.on('duel', replay.reset),
    ctx.on('phase', replay.reset),
    ctx.on('hit', replay.hit),
    ctx.on('afterRender', capture)
  ];
  return { update, dispose() {
    for (const unsubscribe of off) unsubscribe?.();
    replay.reset();
    feed.remove();
  } };
}
