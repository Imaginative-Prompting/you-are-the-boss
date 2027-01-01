// Draws the call window into a 2D canvas: title bar, toolbar, name tags, raised hands, speaker rings, dark tiles. (s74)
// Video is NOT drawn here: every video place is left as a transparent hole (or drawImage'd when `tileCanvas` is given).
import { UI_FONT } from './font.js';
export const C = { bg: '#1f1f1f', bar: '#1f1f1f', stage: '#141414', line: '#3d3d3d', text: '#ffffff', dim: '#adadad', faint: '#7a7a7a', tag: 'rgba(31,31,31,.82)', ring: '#7f85f5', hand: '#ffc83d', red: '#c4314b', card: '#292929', brand: '#7f85f5' };
const P = (s) => new Path2D(s);
let I = null;
const icons = () => I || (I = {
  chat: { s: P('M12 3.2a8.8 8.8 0 1 1-4.1 16.6L3.4 21l1.2-4.4A8.8 8.8 0 0 1 12 3.2z M8.4 10.2h7.2 M8.4 13.8h4.6') },
  people: { s: P('M12 3a4.1 4.1 0 1 1 0 8.2a4.1 4.1 0 1 1 0-8.2z M5.6 14h12.8a1.6 1.6 0 0 1 1.6 1.6c0 3.4-3.4 5.4-8 5.4s-8-2-8-5.4A1.6 1.6 0 0 1 5.6 14z') },
  hand: { s: P('M7.2 13V6.4a1.35 1.35 0 0 1 2.7 0v4.8 M9.9 11V4a1.35 1.35 0 0 1 2.7 0v7 M12.6 11V5a1.35 1.35 0 0 1 2.7 0v7 M15.3 12V7.6a1.35 1.35 0 0 1 2.7 0v7.2c0 4-2.4 6.7-6 6.7c-2.8 0-4.4-1.2-5.6-3.4l-2.6-4.5a1.4 1.4 0 0 1 2.3-1.6l1.2 1.4') },
  react: { s: P('M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18z M8 14.3c1 1.5 2.4 2.2 4 2.2s3-.7 4-2.2'), f: P('M9 8.7a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4z M15 8.7a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4z') },
  view: { s: P('M5.7 3.6h12.6a2.1 2.1 0 0 1 2.1 2.1v12.6a2.1 2.1 0 0 1-2.1 2.1H5.7a2.1 2.1 0 0 1-2.1-2.1V5.7a2.1 2.1 0 0 1 2.1-2.1z M12 3.6v16.8 M3.6 12h16.8') },
  notes: { s: P('M6.2 3.4h9.2a2 2 0 0 1 2 2v13.2a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V5.4a2 2 0 0 1 2-2z M7.6 8h6.4 M7.6 11.6h6.4 M7.6 15.2h4 M20 6.8v11.6a3.4 3.4 0 0 1-2.6 3.3') },
  rooms: { s: P('M3.6 8.4V5.7a2.1 2.1 0 0 1 2.1-2.1h12.6a2.1 2.1 0 0 1 2.1 2.1v12.6a2.1 2.1 0 0 1-2.1 2.1h-2.7 M5.2 11.2h6.2a1.6 1.6 0 0 1 1.6 1.6v6a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6v-6a1.6 1.6 0 0 1 1.6-1.6z') },
  clip: { s: P('M8.2 7.2v9.6a3.8 3.8 0 0 0 7.6 0V6.4a2.7 2.7 0 0 0-5.4 0v9.8a1.5 1.5 0 0 0 3 0V8.4'), f: P('M9.3 3.4a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8z M15.6 3.1a.9.9 0 1 1 0 1.8a.9.9 0 1 1 0-1.8z') },
  apps: { s: P('M5.7 3.6h12.6a2.1 2.1 0 0 1 2.1 2.1v12.6a2.1 2.1 0 0 1-2.1 2.1H5.7a2.1 2.1 0 0 1-2.1-2.1V5.7a2.1 2.1 0 0 1 2.1-2.1z M12 7.8v8.4 M7.8 12h8.4') },
  more: { f: P('M5.5 10.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z M12 10.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z M18.5 10.4a1.6 1.6 0 1 1 0 3.2a1.6 1.6 0 1 1 0-3.2z') },
  camera: { f: P('M4.9 5.8h7.7a2.7 2.7 0 0 1 2.7 2.7v7a2.7 2.7 0 0 1-2.7 2.7H4.9a2.7 2.7 0 0 1-2.7-2.7v-7a2.7 2.7 0 0 1 2.7-2.7z M16.3 10l4.2-2.9a.8.8 0 0 1 1.3.7v8.4a.8.8 0 0 1-1.3.7L16.3 14z') },
  mic: { f: P('M12 2.4a3.6 3.6 0 0 1 3.6 3.6v6a3.6 3.6 0 0 1-7.2 0V6A3.6 3.6 0 0 1 12 2.4z'), s: P('M5.7 11.6v.5a6.3 6.3 0 0 0 12.6 0v-.5 M12 18.4v3.1') },
  micoff: { s: P('M8.6 8.6V12a3.4 3.4 0 0 0 5.4 2.7 M15.4 12.4V6a3.4 3.4 0 0 0-6.7-.8 M5.7 11.6v.5a6.3 6.3 0 0 0 10.4 4.7 M18.3 12.1v-.5 M12 18.4v3.1 M3.4 3.4l17.2 17.2') },
  share: { f: P('M4.6 4.6h14.8a2 2 0 0 1 2 2v10.8a2 2 0 0 1-2 2H4.6a2 2 0 0 1-2-2V6.6a2 2 0 0 1 2-2z'), cut: P('M12 15.8V8.6 M8.8 11.4L12 8.2l3.2 3.2') },
  leave: { f: P('M12 8.3c4.1 0 7.7 1.1 9 2.9c.9 1.2.9 2.6.5 4c-.3.9-1.1 1.4-2 1.2l-2.7-.6c-.8-.2-1.4-.8-1.5-1.6l-.3-2a11 11 0 0 0-6 0l-.3 2c-.1.8-.7 1.4-1.5 1.6l-2.7.6c-.9.2-1.7-.3-2-1.2c-.4-1.4-.4-2.8.5-4c1.3-1.8 4.9-2.9 9-2.9z') },
  shield: { s: P('M12 3c2.4 1.9 4.9 2.8 7.5 3v5.2c0 4.6-2.7 7.9-7.5 9.8c-4.8-1.9-7.5-5.2-7.5-9.8V6C7.1 5.8 9.6 4.9 12 3z') },
  down: { s: P('M6 9.4l6 6 6-6') }, x: { s: P('M5.5 5.5l13 13 M18.5 5.5l-13 13') }, min: { s: P('M5 12h14') }, max: { s: P('M6.6 5h10.8A1.6 1.6 0 0 1 19 6.6v10.8a1.6 1.6 0 0 1-1.6 1.6H6.6A1.6 1.6 0 0 1 5 17.4V6.6A1.6 1.6 0 0 1 6.6 5z') },
  star: { s: P('M12 4l2.4 5 5.5.8-4 3.9 1 5.4-4.9-2.6-4.9 2.6 1-5.4-4-3.9 5.5-.8z') }, pin: { s: P('M9 4h6l-.8 5.4 3 3.2H6.8l3-3.2z M12 12.6V20') },
});
export function icon(ctx, name, x, y, size, color = '#fff', sw = 1.5, cut = C.bar) {
  const ic = icons()[name]; if (!ic) return; ctx.save(); ctx.translate(x, y); ctx.scale(size / 24, size / 24); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = sw;
  if (ic.f) { ctx.fillStyle = color; ctx.fill(ic.f); } if (ic.s) { ctx.strokeStyle = color; ctx.stroke(ic.s); } if (ic.cut) { ctx.strokeStyle = cut; ctx.lineWidth = 1.9; ctx.stroke(ic.cut); } ctx.restore();
}
export const font = (px, w = 400) => `${w} ${px}px ${UI_FONT}`;
export const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const fit = (ctx, t, w) => { if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };

// the app's own little sign: a made-up one, a speech bubble with a crack of light
export function appSign(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24); const g = ctx.createLinearGradient(0, 0, 24, 24); g.addColorStop(0, '#8b8ff8'); g.addColorStop(1, '#4b4fc4'); ctx.fillStyle = g; rr(ctx, 1.5, 3, 15, 15, 4); ctx.fill(); ctx.fillStyle = '#a9acff'; rr(ctx, 12, 9, 11, 11, 5.5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(5, 7.2, 8, 1.8); ctx.fillRect(5, 11, 5, 1.8); ctx.restore(); }

// ---- layout. mode 'side' = people beside the big picture, 'top' = people above it
export function layout(W, H, n, { mode = 'side', head = 80, pad = 8, gap = 4 } = {}) {
  const ax = pad, ay = head, aw = W - pad * 2, ah = H - head - pad, L = { W, H, head, stage: null, tiles: [], mode };
  if (n < 1) n = 1;
  if (mode === 'grid') { let b = null; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), w = (aw - gap * (c - 1)) / c, h = (ah - gap * (r - 1)) / r, th = Math.min(h, w / 1.45), tw = Math.min(w, th * 1.9), a = tw * th; if (!b || a > b.a) b = { c, r, tw, th, a }; } for (let i = 0; i < n; i++) { const r = Math.floor(i / b.c), c = i % b.c, k = Math.min(b.c, n - r * b.c); L.tiles.push({ x: ax + (aw - k * b.tw - (k - 1) * gap) / 2 + c * (b.tw + gap), y: ay + (ah - b.r * b.th - (b.r - 1) * gap) / 2 + r * (b.th + gap), w: b.tw, h: b.th }); } return L; }
  if (mode === 'solo') { L.stage = { x: ax, y: ay, w: aw, h: ah }; return L; }
  if (mode === 'top') {
    const cols = n <= 7 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols); let tw = Math.min((aw - gap * (cols - 1)) / cols, 268), th = tw * 9 / 16; const maxH = ah * (rows > 1 ? .4 : .24); if (th * rows > maxH) { th = maxH / rows; tw = th * 16 / 9; }
    for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols); const x0 = ax + (aw - inRow * tw - (inRow - 1) * gap) / 2; L.tiles.push({ x: x0 + c * (tw + gap), y: ay + r * (th + gap), w: tw, h: th }); }
    const sy = ay + rows * (th + gap) + 2, sh = H - pad - sy; let sw = sh * 16 / 9; const hh = sw > aw ? (sw = aw) * 9 / 16 : sh; L.stage = { x: ax + (aw - sw) / 2, y: sy, w: sw, h: hh }; return L;
  }
  let best = null;
  for (let c = 1; c <= 3; c++) { const rows = Math.ceil(n / c), th = (ah - gap * (rows - 1)) / rows, tw = Math.min(th * 16 / 9, 330), sw = aw - c * (tw + gap) - 4; if (sw < aw * .35) continue; const ph = Math.min(ah, sw * 9 / 16), tw2 = Math.min(tw, (aw - 6 - Math.min(sw, ah * 16 / 9)) / c - gap), score = ph * ph * 1.6 + Math.min(tw2, th * 1.9) * th * n * (th < 62 ? .5 : 1.15); if (!best || score > best.score) best = { c, rows, th, tw, sw, ph, score }; }
  best ||= { c: 2, rows: Math.ceil(n / 2), th: 90, tw: 150, sw: aw - 310, ph: 0 };
  const sw = Math.min(best.sw, ah * 16 / 9), sh = Math.min(ah, sw * 9 / 16); L.stage = { x: ax, y: ay + (ah - sh) / 2, w: sw, h: sh };
  const room = aw - sw - 6, tw = (room - gap * (best.c - 1)) / best.c, th = Math.min(best.th, tw * .8), y0 = ay + (ah - best.rows * th - (best.rows - 1) * gap) / 2;
  for (let i = 0; i < n; i++) { const r = Math.floor(i / best.c), c = i % best.c; L.tiles.push({ x: ax + sw + 6 + c * (tw + gap), y: y0 + r * (th + gap), w: tw, h: th }); }
  return L;
}
const hole = (ctx, b, r) => { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; rr(ctx, b.x, b.y, b.w, b.h, r); ctx.fill(); ctx.restore(); };
const cover = (ctx, src, b, r) => { ctx.save(); rr(ctx, b.x, b.y, b.w, b.h, r); ctx.clip(); const s = Math.max(b.w / src.width, b.h / src.height); ctx.drawImage(src, b.x + (b.w - src.width * s) / 2, b.y + (b.h - src.height * s) / 2, src.width * s, src.height * s); ctx.restore(); };

export function toolbar(ctx, M, W, y, h, { light = false, compact = false } = {}) {
  const fg = '#fff', dim = '#d6d6d6', cy = y + h / 2;
  icon(ctx, 'shield', 14, cy - 10, 20, dim, 1.4); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = fg; ctx.font = font(14, 600); ctx.fillText(M.timer(), 42, cy + .5);
  if (M.rec) { ctx.fillStyle = '#e0445c'; ctx.beginPath(); ctx.arc(98, cy, 4.2, 0, 7); ctx.fill(); ctx.strokeStyle = '#e0445c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(98, cy, 7, 0, 7); ctx.stroke(); }
  const phase2 = M.phase2;
  const items = [['chat', 'Chat'], ['people', 'People'], ['hand', 'Raise'], ['react', 'React'], ['view', 'View'], ['notes', 'Notes'], ['clip', 'Assist'], ['apps', 'Apps'], ['more', 'More'], null, ['camera', 'Camera', 1], [M.person('boss')?.muted ? 'micoff' : 'mic', 'Mic', 1], ['share', 'Share'], null, ['leave', 'Leave', 1]];
  const step = compact ? 48 : 56; let x = W - 14; ctx.textAlign = 'center';
  for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (!it) { x -= 8; ctx.fillStyle = '#4a4a4a'; ctx.fillRect(x, cy - 15, 1, 30); x -= 8; continue; }
    const [ic, label, chev] = it; if (chev) { x -= 18; icon(ctx, 'down', x + 2, cy - 7, 14, dim, 1.8); }
    const w = step - (chev ? 2 : 0); x -= w; const cx = x + w / 2, on = (M.panel === 'chat' && ic === 'chat') || (M.panel === 'notes' && ic === 'notes') || (M.panel === 'people' && ic === 'people') || (phase2 && ic === 'clip');
    if (ic === 'leave') { ctx.fillStyle = '#c4314b'; rr(ctx, cx - 14, cy - 18, 28, 20, 4); ctx.fill(); icon(ctx, 'leave', cx - 9, cy - 17, 18, '#fff'); }
    else { icon(ctx, ic, cx - 10 - (ic === 'people' ? 5 : 0), cy - 19, 20, on ? '#a6a9ff' : dim, 1.45); if (ic === 'people') { ctx.fillStyle = fg; ctx.font = font(12, 600); ctx.fillText(String(M.left()), cx + 14, cy - 9); } }
    ctx.fillStyle = on ? '#a6a9ff' : dim; ctx.font = font(10.5, on ? 600 : 400); ctx.fillText(label, cx, cy + 12); if (on) { ctx.fillStyle = '#7f85f5'; rr(ctx, cx - 12, y + h - 4, 24, 2.4, 1.2); ctx.fill(); } }
}

// one draw of the whole window (without the side panel). opts: {tileCanvas(id), stageLabel, light, solo}
export function drawWindow(ctx, L, M, opts = {}) {
  const { W, H, head } = L, t1 = Math.round(head * .4), t2 = head - t1; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.stage; ctx.fillRect(0, 0, W, H); ctx.fillStyle = C.bar; ctx.fillRect(0, 0, W, head - 3); ctx.textBaseline = 'middle';
  appSign(ctx, 14, t1 / 2 - 9, 18); ctx.textAlign = 'left'; ctx.font = font(13, 400); ctx.fillStyle = '#e6e6e6'; ctx.fillText(M.title + (M.frozen ? ' (Not Responding)' : ''), 42, t1 / 2 + .5);
  icon(ctx, 'more', W - 158, t1 / 2 - 8, 16, '#d0d0d0'); icon(ctx, 'min', W - 112, t1 / 2 - 7, 14, '#d0d0d0'); icon(ctx, 'max', W - 72, t1 / 2 - 7, 14, '#d0d0d0'); icon(ctx, 'x', W - 32, t1 / 2 - 7, 14, '#d0d0d0');
  toolbar(ctx, M, W, t1, t2 - 3, opts);
  // big picture
  const S = L.stage || { x: W * .2, y: head, w: W * .6, h: H - head }; if (L.stage) { ctx.fillStyle = '#000'; rr(ctx, S.x, S.y, S.w, S.h, 6); ctx.fill(); if (!opts.noHole) hole(ctx, S, 6); }
  const lab = opts.stageLabel; if (lab && L.stage) tag(ctx, S.x + 10, S.y + S.h - 34, lab, S.w * .6, 13, 24, 'mic');
  // people
  const list = opts.people || M.people;
  for (let i = 0; i < L.tiles.length && i < list.length; i++) tile(ctx, L.tiles[i], list[i], M, opts);
  // banners, exactly like 'Transcription has started'
  let ty = head + 6; for (const t of M.toasts.slice(-2)) ty += banner(ctx, S.x + S.w / 2, ty, t, Math.min(520, S.w * .8)) + 6;
  for (const c of M.cracks || []) crack(ctx, c);
  if (M.frozen) { ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.fillRect(0, 0, W, H); }
}
export function tag(ctx, x, y, text, max, px, h, ic, col = C.tag) { ctx.font = font(px, 600); const s = fit(ctx, text, max - 16 - (ic ? px + 8 : 0)), w = ctx.measureText(s).width + 16 + (ic ? px + 6 : 0); ctx.fillStyle = col; rr(ctx, x, y, w, h, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(s, x + 8, y + h / 2 + .5); if (ic) icon(ctx, ic, x + w - px - 9, y + h / 2 - px / 2 - 1, px + 2, '#fff', 1.7); return w; }
export function avatar(ctx, p, cx, cy, r, dark) { ctx.save(); ctx.globalAlpha *= dark ? .38 : 1; ctx.fillStyle = dark ? '#5a5a5a' : p.color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = font(r * .78, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.initials, cx, cy + r * .04); ctx.restore(); }
function tile(ctx, b, p, M, opts) {
  const small = b.h < 100, px = small ? 11 : 12.5, th = small ? 19 : 23, left = p.status === 'left';
  if (left) { ctx.fillStyle = '#0c0c0c'; rr(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill(); avatar(ctx, p, b.x + b.w / 2, b.y + b.h * .44, Math.min(b.h, b.w) * .23, true); ctx.save(); ctx.globalAlpha = .5; tag(ctx, b.x + 6, b.y + b.h - th - 6, p.name, b.w - 12, px, th, 'micoff', 'rgba(31,31,31,.6)'); ctx.restore(); return; }
  const src = opts.tileCanvas?.(p.id); if (src) cover(ctx, src, b, 5); else if (opts.tileCanvas || opts.noVideo) { ctx.fillStyle = '#2b2b2b'; rr(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill(); avatar(ctx, p, b.x + b.w / 2, b.y + b.h * .44, Math.min(b.h, b.w) * .25); } else hole(ctx, b, 5);
  const live = p.status === 'live';
  if (live) { tag(ctx, b.x + 6, b.y + 6, 'In your office', b.w - 12, px - 1, th - 2, null, '#c4314b'); ctx.strokeStyle = '#e0445c'; ctx.lineWidth = 2.5; rr(ctx, b.x + 1.2, b.y + 1.2, b.w - 2.4, b.h - 2.4, 5); ctx.stroke(); }
  else if (p.presence === 'away') { tag(ctx, b.x + 6, b.y + 6, '    Away', b.w - 12, px - 1, th - 2, null, C.tag); const ax = b.x + 16, ay = b.y + 6 + (th - 2) / 2; ctx.fillStyle = '#eaa300'; ctx.beginPath(); ctx.arc(ax, ay, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#1f1f1f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, ay - 3); ctx.lineTo(ax, ay + .4); ctx.lineTo(ax + 2.4, ay + 1.6); ctx.stroke(); }
  else if (p.status === 'lobby') tag(ctx, b.x + 6, b.y + 6, 'In the lift', b.w - 12, px - 1, th - 2, null, '#8a5a00');
  tag(ctx, b.x + 6, b.y + b.h - th - 6, p.name, b.w - 12, px, th, p.speaking ? 'mic' : p.muted ? 'micoff' : 'mic');
  if (p.speaking) { ctx.strokeStyle = C.ring; ctx.lineWidth = 3; rr(ctx, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 5); ctx.stroke(); }
  if (p.hand) { ctx.strokeStyle = C.hand; ctx.lineWidth = 3; rr(ctx, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 5); ctx.stroke(); const w = 38, x = b.x + b.w - w - 6, y = b.y + 6; ctx.fillStyle = C.tag; rr(ctx, x, y, w, 22, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = font(12, 600); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.hand), x + 10, y + 11.5); handEmoji(ctx, x + 17, y + 2, 18); }
}
export function handEmoji(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24); ctx.fillStyle = C.hand; const f = (a, b, w, h, r = 0) => { ctx.save(); ctx.translate(a, b); ctx.rotate(r); rr(ctx, -w / 2, -h, w, h, w / 2); ctx.fill(); ctx.restore(); }; f(8, 14, 3.4, 10, -.12); f(11.4, 13, 3.4, 11.6, -.02); f(14.8, 13.4, 3.4, 10.8, .1); f(17.8, 15, 3.2, 8.6, .24); f(7, 19, 3.6, 9, -.95); rr(ctx, 6.4, 11, 12.6, 11, 5); ctx.fill(); ctx.restore(); }
function banner(ctx, cx, y, t, w) { ctx.font = font(13.5, 400); const body = wrap(ctx, t.text || '', w - 32), h = 34 + body.length * 18 + (body.length ? 6 : 0), x = cx - w / 2; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4; ctx.fillStyle = '#242424'; rr(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore(); icon(ctx, t.icon || 'notes', x + 14, y + 9, 17, '#fff', 1.5); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = font(13.5, 600); ctx.fillText(fit(ctx, t.title || '', w - 60), x + 40, y + 18); ctx.font = font(13.5, 400); ctx.fillStyle = '#d6d6d6'; body.forEach((l, i) => ctx.fillText(l, x + 16, y + 43 + i * 18)); return h; }
export function wrap(ctx, text, w) { const out = []; let line = ''; for (const word of text.split(/\s+/)) { const n = line ? line + ' ' + word : word; if (ctx.measureText(n).width > w && line) { out.push(line); line = word; } else line = n; } if (line) out.push(line); return out; }

// broken glass: rays + rings from one blow, made once per crack
export function makeCrack(x, y, r, rnd = Math.random) {
  const rays = 9 + Math.floor(rnd() * 5), a0 = rnd() * 6.28, P0 = new Path2D(), P1 = new Path2D(), pts = [];
  for (let i = 0; i < rays; i++) { let a = a0 + i / rays * 6.283 + (rnd() - .5) * .4, px = x, py = y, len = r * (.55 + rnd() * .75), n = 5, row = [[x, y]]; P0.moveTo(px, py); for (let k = 1; k <= n; k++) { a += (rnd() - .5) * .34; px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; P0.lineTo(px, py); row.push([px, py]); if (k > 2 && rnd() < .4) { const b = a + (rnd() < .5 ? -.8 : .8), l = len * .22 * rnd() + 6; P1.moveTo(px, py); P1.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); } } pts.push(row); }
  for (const k of [1, 2, 3]) for (let i = 0; i < rays; i++) if (rnd() < .8 - k * .14) { const a = pts[i][k], b = pts[(i + 1) % rays][k]; P1.moveTo(a[0], a[1]); P1.lineTo(b[0], b[1]); }
  return { x, y, r, P0, P1, bar: rnd() < .5 ? { y: y - r * .3 + rnd() * r * .5, h: 2 + rnd() * 5, c: ['#ff3df0', '#3dffd8', '#ffffff', '#5a6bff'][Math.floor(rnd() * 4)] } : null };
}
function crack(ctx, c) {
  ctx.save(); const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * .5); g.addColorStop(0, 'rgba(4,5,8,.96)'); g.addColorStop(.16, 'rgba(8,10,16,.72)'); g.addColorStop(1, 'rgba(8,10,16,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * .5, 0, 7); ctx.fill();
  if (c.bar) { ctx.globalAlpha = .8; ctx.fillStyle = c.bar.c; ctx.fillRect(0, c.bar.y, 1400, c.bar.h * .4); ctx.globalAlpha = 1; }
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 2.6; ctx.translate(.9, 1.1); ctx.stroke(c.P0); ctx.stroke(c.P1); ctx.translate(-.9, -1.1); ctx.strokeStyle = 'rgba(225,235,255,.9)'; ctx.lineWidth = 1.25; ctx.stroke(c.P0); ctx.strokeStyle = 'rgba(200,215,255,.6)'; ctx.lineWidth = .8; ctx.stroke(c.P1); ctx.restore();
}
