// The meeting chat (s77): panel drawn on its own canvas (looks like the real side panel), typing, bubbles, quotes, polls,
// file cards, screenshots of the fight, reaction pills, the CEO's own drafts in the compose box.
//   G.chat(who, text, {react:{like:2}|'laugh', quote:{who,text}, kind:'msg'|'important'|'system'|'file'|'poll'|'clip', now, delay, file, poll})
//   G.chat.react(who, emoji, n) floating reaction · G.chat.hand(who,on) · G.chat.typing(who,sec) · G.chat.draft(text) · G.chat.clip(who,text)
//   G.chat.canvas / G.chat.texture (W x H logical, scale S) · G.chat.update(rawDt)
import { UI_FONT, fontReady } from './font.js';
import { drawEmoji, emojiName, emojiHTML, EMOJI_RE } from './emoji.js';

export const CHAT_W = 290, CHAT_H = 760; // small on purpose: the panel hangs on a wall 10-20 m away, the type has to be readable from the chair
const C = { bg: '#1f1f1f', line: '#333333', bubble: '#2d2d2d', own: '#3b3c66', fg: '#ffffff', fg2: '#d6d6d6', fg3: '#adadad', fg4: '#8a8a8a', pill: '#3a3a3a', brand: '#9299f7', brandBg: '#5b5fc7', orange: '#f2a36b', red: '#e37d80', redBar: '#c4314b', field: '#292929', stroke: '#5c5c5c', link: '#9ea2ff' };
const F = (px, w = 400) => `${w} ${px}px ${UI_FONT}`;
const PALETTE = ['#7160e8', '#c239b3', '#038387', '#ca5010', '#498205', '#0078d4', '#8764b8', '#a4262c', '#69797e', '#986f0b', '#da3b01', '#005b70', '#5c2e91'];
export const niceName = n => !n ? '' : n === n.toUpperCase() ? n.toLowerCase().replace(/(^|[\s\-('"“.])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bIt\b/, 'IT').replace(/\bHr\b/, 'HR').replace(/\bQa\b/, 'QA') : n;
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ------------------------------------------------------------------ icons (20 px grid, thin round strokes)
export const ICON = {
  popout(c) { c.roundRect(5.5, 2.5, 12, 12, 2.4); c.moveTo(3, 6); c.lineTo(3, 14.6); c.quadraticCurveTo(3, 17.2, 5.6, 17.2); c.lineTo(14.2, 17.2); c.moveTo(9, 11); c.lineTo(14, 6); c.moveTo(10.4, 5.8); c.lineTo(14.2, 5.8); c.lineTo(14.2, 9.6); },
  close(c) { c.moveTo(4, 4); c.lineTo(16, 16); c.moveTo(16, 4); c.lineTo(4, 16); },
  format(c) { c.moveTo(2.4, 12.4); c.lineTo(6.4, 2.6); c.lineTo(9.4, 9.6); c.moveTo(3.8, 9.2); c.lineTo(8.6, 9.2); c.moveTo(8.4, 17.2); c.lineTo(9.4, 13.6); c.lineTo(15.6, 7.2); c.quadraticCurveTo(17.4, 6.4, 18, 8); c.quadraticCurveTo(18.2, 9, 17.4, 9.8); c.lineTo(11.6, 16); c.closePath(); },
  smile(c) { c.arc(10, 10, 7.4, 0, 6.2832); c.moveTo(13.3, 11.8); c.arc(10, 11, 3.6, .3, 2.84); c.moveTo(7.9, 7.8); c.arc(7.4, 7.8, .5, 0, 6.2832); c.moveTo(13.1, 7.8); c.arc(12.6, 7.8, .5, 0, 6.2832); },
  attach(c) { c.moveTo(5, 11.6); c.lineTo(11, 5.4); c.bezierCurveTo(13.6, 2.8, 17.4, 6.4, 14.8, 9.2); c.lineTo(8.6, 15.6); c.bezierCurveTo(6.8, 17.2, 4.6, 15, 6.2, 13.2); c.lineTo(12, 7.2); },
  pen(c) { c.moveTo(6, 17); c.lineTo(7, 13.4); c.lineTo(14.6, 5.4); c.quadraticCurveTo(16.4, 4.6, 17.2, 6.4); c.quadraticCurveTo(17.4, 7.6, 16.6, 8.2); c.lineTo(9.4, 16); c.closePath(); c.moveTo(4.4, 2.4); c.quadraticCurveTo(4.8, 5, 7.2, 5.4); c.quadraticCurveTo(4.8, 5.8, 4.4, 8.4); c.quadraticCurveTo(4, 5.8, 1.6, 5.4); c.quadraticCurveTo(4, 5, 4.4, 2.4); },
  loop(c) { c.moveTo(4, 16.8); c.lineTo(4, 9.6); c.arc(10.2, 9.6, 6.2, 3.1416, 7.6); c.moveTo(4, 16.8); c.lineTo(10, 16.8); c.moveTo(12.6, 9.8); c.arc(10.2, 9.8, 2.4, 0, 6.2832); c.lineTo(12.6, 13.4); c.quadraticCurveTo(13, 15, 14.6, 14.6); },
  plus(c) { c.moveTo(10, 2.6); c.lineTo(10, 17.4); c.moveTo(2.6, 10); c.lineTo(17.4, 10); },
  send(c) { c.moveTo(3, 3); c.lineTo(17.6, 10); c.lineTo(3, 17); c.lineTo(5, 10.6); c.lineTo(5, 9.4); c.closePath(); c.moveTo(5.4, 10); c.lineTo(11, 10); },
  leave(c) { c.moveTo(8, 6); c.arc(8, 6, 3, 0, 6.2832); c.moveTo(2.6, 16.6); c.quadraticCurveTo(2.6, 11.4, 8, 11.4); c.quadraticCurveTo(9.6, 11.4, 10.6, 11.8); c.moveTo(12, 15); c.lineTo(18, 15); c.moveTo(15.6, 12.6); c.lineTo(18, 15); c.lineTo(15.6, 17.4); },
  info(c) { c.arc(10, 10, 7.4, 0, 6.2832); c.moveTo(10, 9); c.lineTo(10, 14); c.moveTo(10, 6); c.lineTo(10, 6.2); },
  seen(c) { c.moveTo(2.4, 10.6); c.quadraticCurveTo(10, 2.6, 17.6, 10.6); c.moveTo(12.6, 11); c.arc(10, 11, 2.6, 0, 6.2832); },
  poll(c) { c.roundRect(2.6, 3, 4, 14, 1.6); c.roundRect(8.4, 7, 4, 10, 1.6); c.roundRect(14.2, 11, 3.6, 6, 1.6); },
};
export function icon(c, name, x, y, size = 20, col = C.fg2, w = 1.25) { c.save(); c.translate(x, y); c.scale(size / 20, size / 20); c.beginPath(); ICON[name](c); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); c.restore(); }

export function createChat(G, M) {
  if (G.chat && G.chat.canvas) { if (M) { G.chat.M = M; G.chat.hook(M); } return G.chat; }
  const W = CHAT_W, H = CHAT_H, S = 1.75;
  const canvas = document.createElement('canvas'); canvas.width = Math.round(W * S); canvas.height = Math.round(H * S);
  const c = canvas.getContext('2d', { alpha: false });
  const tex = G.THREE ? new G.THREE.CanvasTexture(canvas) : null;
  if (tex) { tex.colorSpace = G.THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.anisotropy = 8; }
  const msgs = []; const pending = []; const typers = new Map(); const left = new Set();
  let scroll = 0, dirty = true, acc = 9, T = 0, clock0 = 16 * 60 + 47, nid = 1, draft = null, unread = 0;

  // ---------------------------------------------------------------- people
  const people = new Map();
  function person(who) {
    if (!who || who === 'system') return { id: 'system', name: '', color: '#666', initials: '' };
    const id = typeof who === 'object' ? who.id || who.def?.id : who; if (id === 'paperclypse') return { id, name: 'Paperclypse', title: 'The Helpful', color: '#c9a227', initials: '', ok: true }; let p = people.get(id); if (p && p.ok) return p;
    const m = (api.M?.people || G.meeting?.people || []).find?.(x => x.id === id), d = (G.employees || []).find(e => e.id === id);
    const name = id === 'boss' || id === 'will' ? 'Will Portcullis' : niceName(m?.name || d?.name || String(id));
    const parts = name.replace(/\(.*?\)|the /gi, '').trim().split(/\s+/);
    p = { id, name, title: m?.title || d?.title || '', color: id === 'boss' ? '#4f52b2' : m?.color || PALETTE[hash(id) % PALETTE.length], initials: ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase(), ok: !!(m || d || id === 'boss') };
    people.set(id, p); return p;
  }
  const alive = () => { const l = (api.M?.people || G.meeting?.people || G.run?.list || G.employees || []).map(x => x.id).filter(id => id !== 'boss' && !left.has(id) && id !== G.emp?.id && id !== G.emp?.def?.id); return l; };
  function avatar(p, x, y, r) {
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.closePath();
    if (p.id === 'paperclypse') { c.fillStyle = '#ffe9a0'; c.fill(); c.restore(); drawEmoji(c, 'clip', x, y, r * 1.9); return; }
    let ph = null; try { ph = (G.tiles || api.M?.tiles)?.photo?.(p.id) || null; } catch { }
    if (ph && ph.width) { c.clip(); if (left.has(p.id)) c.filter = 'grayscale(1) brightness(.6)'; c.drawImage(ph, x - r, y - r, r * 2, r * 2); c.filter = 'none'; }
    else { c.fillStyle = left.has(p.id) ? '#4a4a4a' : p.color; c.fill(); c.fillStyle = '#fff'; c.font = F(r * .8, 600); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.initials, x, y + .5); }
    c.restore();
  }
  // ---------------------------------------------------------------- text layout: words, emoji, @mentions, *bold*
  function wrap(text, maxW, px = 14.5) {
    const lines = []; let ln = [], x = 0; c.font = F(px); const sp = c.measureText(' ').width, em = px * 1.32;
    const push = (r, w, glue) => { if (x && x + (glue ? 0 : sp) + w > maxW) { lines.push({ r: ln, w: x }); ln = []; x = 0; } if (x && !glue) x += sp; ln.push({ ...r, x }); x += w; };
    for (const para of String(text).split('\n')) {
      for (const word of para.split(/\s+/).filter(Boolean)) {
        let first = true; for (const pc of word.split(EMOJI_RE)) {
          if (!pc) continue; const e = pc.length > 1 && pc[0] === ':' ? emojiName(pc.slice(1, -1)) : emojiName(pc);
          if (e && (pc[0] === ':' || !/^[a-z0-9]/i.test(pc))) { push({ e, s: em }, em, !first); first = false; continue; }
          let st = 0, t = pc; if (t[0] === '@') st = 1; else if (/^\*.+\*[.,!?]?$/.test(t)) { st = 2; t = t.replace(/\*/g, ''); }
          c.font = F(px, st ? 600 : 400); let w = c.measureText(t).width;
          while (w > maxW && t.length > 4) { let k = t.length - 1; while (k > 1 && c.measureText(t.slice(0, k)).width > maxW) k--; push({ t: t.slice(0, k), st }, c.measureText(t.slice(0, k)).width, !first); t = t.slice(k); w = c.measureText(t).width; first = false; }
          push({ t, st }, w, !first); first = false;
        }
      }
      lines.push({ r: ln, w: x }); ln = []; x = 0;
    }
    return lines;
  }
  const drawLines = (ls, x, y, lh, px, col) => { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; for (const l of ls) { for (const r of l.r) { if (r.e) drawEmoji(c, r.e, x + r.x + r.s / 2, y + lh * .5, r.s); else { c.font = F(px, r.st ? 600 : 400); c.fillStyle = r.st === 1 ? (/@(will|everyone)/i.test(r.t) ? C.orange : C.link) : col; c.fillText(r.t, x + r.x, y + lh * .72); } } y += lh; } };
  const fit = (t, w, font) => { c.font = font; if (c.measureText(t).width <= w) return t; while (t.length > 1 && c.measureText(t + '…').width > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };

  // ---------------------------------------------------------------- one message: measure + draw
  const BX = 42, BMAX = W - BX - 14;
  function measure(m) {
    if (m.kind === 'system') { m.ls = wrap(m.text, W - 52, 12.5); m.h = m.ls.length * 17 + 14; return; }
    const own = m.own, mw = own ? BMAX - 14 : BMAX; m.big = m.kind === 'msg' && /^(:[a-z0-9+]+:\s*){1,3}$/.test(m.text) ;
    m.ls = m.text ? wrap(m.text, mw - 26, m.big ? 27 : 14.5) : []; m.lh = m.big ? 40 : 20.5;
    let h = m.ls.length * m.lh, w = Math.max(0, ...m.ls.map(l => l.w));
    if (m.quote) { h += 48; w = Math.max(w, Math.min(mw - 26, 250)); } if (m.kind === 'important') { h += 22; w = Math.max(w, 110); }
    if (m.kind === 'file') { h += 52; w = Math.max(w, mw - 44); } if (m.kind === 'poll') { h += 30 + m.poll.options.length * 38; w = mw - 26; } if (m.kind === 'clip') { h += (mw - 26) * 9 / 16 + (m.ls.length ? 8 : 0); w = mw - 26; }
    m.bw = Math.min(mw, w + 26); m.bh = h + 18; m.head = !m.cont; m.h = m.bh + (m.head ? 24 : 3) + (Object.keys(m.reacts).length ? 17 : 0) + 5;
  }
  function drawMsg(m, y) {
    const k = clamp((T - m.born) / .16, 0, 1); c.globalAlpha = .25 + .75 * k;
    if (m.kind === 'system') { icon(c, m.icon || 'info', 14, y + 7, 15, C.fg3, 1.3); drawLines(m.ls, 38, y + 6, 17, 12.5, C.fg3); c.globalAlpha = 1; return; }
    const p = person(m.who), own = m.own, x = own ? W - 20 - m.bw : BX; let by = y;
    if (m.head) { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; if (own) { c.font = F(12); c.fillStyle = C.fg3; c.textAlign = 'right'; c.fillText(m.time, W - 22, y + 16); c.textAlign = 'left'; } else { avatar(p, 22, y + 36, 13); c.font = F(12.5, 600); c.fillStyle = C.fg2; const nm = fit(p.name, 158, F(12.5, 600)); c.fillText(nm, x + 2, y + 16); const nw = c.measureText(nm).width; c.font = F(12); c.fillStyle = C.fg3; c.fillText(m.time, x + nw + 10, y + 16); } by += 22; } else by += 1;
    if (!m.big) { c.beginPath(); c.roundRect(x, by, m.bw, m.bh, 6); c.fillStyle = own ? C.own : C.bubble; c.fill(); if (m.kind === 'important') { c.save(); c.clip(); c.fillStyle = C.redBar; c.fillRect(x, by, 4, m.bh); c.restore(); } if (m.ping) { c.strokeStyle = C.orange; c.lineWidth = 1.2; c.stroke(); } }
    let ty = by + 9; const tx = x + 13;
    if (m.kind === 'important') { c.font = F(12, 700); c.fillStyle = C.red; c.textAlign = 'left'; c.fillText('!  IMPORTANT!', tx, ty + 12); ty += 22; }
    if (m.quote) { c.beginPath(); c.roundRect(tx, ty, m.bw - 26, 42, 4); c.fillStyle = 'rgba(0,0,0,.24)'; c.fill(); c.fillStyle = C.fg4; c.fillRect(tx, ty + 2, 3, 38); c.textAlign = 'left'; c.font = F(12, 600); c.fillStyle = C.fg2; c.fillText(fit(person(m.quote.who).name, m.bw - 50, c.font), tx + 11, ty + 16); c.font = F(12.5); c.fillStyle = C.fg3; c.fillText(fit(m.quote.text, m.bw - 50, c.font), tx + 11, ty + 33); ty += 48; }
    drawLines(m.ls, tx, ty, m.lh, m.big ? 27 : 14.5, C.fg); ty += m.ls.length * m.lh;
    if (m.kind === 'file') { const w = m.bw - 26; ty += 6; c.beginPath(); c.roundRect(tx, ty, w, 44, 5); c.fillStyle = '#1b1b1b'; c.fill(); c.strokeStyle = '#444'; c.lineWidth = 1; c.stroke(); const ext = (m.file.split('.').pop() || '').toLowerCase(), col = /xls|csv/.test(ext) ? '#1f9d5b' : /ppt/.test(ext) ? '#d2572e' : /pdf/.test(ext) ? '#c4314b' : /zip/.test(ext) ? '#d7a021' : '#3f7fe0'; c.fillStyle = col; c.beginPath(); c.roundRect(tx + 9, ty + 9, 22, 26, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(tx + 24, ty + 9); c.lineTo(tx + 31, ty + 16); c.lineTo(tx + 24, ty + 16); c.fill(); c.fillStyle = '#fff'; c.font = F(8.5, 700); c.textAlign = 'center'; c.fillText(ext.slice(0, 4).toUpperCase(), tx + 20, ty + 29); c.textAlign = 'left'; c.font = F(13, 600); if (c.measureText(m.file).width <= w - 72) c.fillText(m.file, tx + 40, ty + 27); else { c.font = F(12, 600); const pt = m.file.split(/(?<=[_ ])/); let l1 = ''; while (pt.length > 1 && c.measureText(l1 + pt[0]).width <= w - 72) l1 += pt.shift(); if (!l1) l1 = pt.shift(); c.fillText(fit(l1, w - 72, c.font), tx + 40, ty + 19); c.fillText(fit(pt.join(''), w - 72, c.font), tx + 40, ty + 35); } c.fillStyle = C.fg3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(tx + w - 24 + i * 5, ty + 22, 1.4, 0, 7); c.fill(); } }
    if (m.kind === 'poll') { const P = m.poll, w = m.bw - 26, tot = Math.max(1, P.options.reduce((a, o) => a + o.v, 0)); icon(c, 'poll', tx, ty + 6, 17, C.brand, 1.5); c.font = F(12.5, 600); c.fillStyle = C.brand; c.textAlign = 'left'; c.fillText('Polls', tx + 24, ty + 20); c.font = F(12); c.fillStyle = C.fg3; c.textAlign = 'right'; c.fillText(P.done ? 'Closed' : 'Live', tx + w, ty + 20); let oy = ty + 32; for (const o of P.options) { const pc = o.v / tot; o.s = (o.s ?? pc) + (pc - (o.s ?? pc)) * .35; if (Math.abs(o.s - pc) > .004) dirty = true; c.textAlign = 'left'; c.font = F(13.5, o.win ? 700 : 400); c.fillStyle = o.win ? '#fff' : C.fg2; c.fillText(fit(o.t, w - 48, c.font), tx, oy + 12); c.textAlign = 'right'; c.fillText(Math.round(pc * 100) + '%', tx + w, oy + 12); c.beginPath(); c.roundRect(tx, oy + 19, w, 6, 3); c.fillStyle = '#444'; c.fill(); if (o.s > .01) { c.beginPath(); c.roundRect(tx, oy + 19, Math.max(6, w * o.s), 6, 3); c.fillStyle = o.win ? '#59b56a' : C.brandBg; c.fill(); } oy += 38; } }
    if (m.kind === 'clip') { const w = m.bw - 26, h = w * 9 / 16; if (m.ls.length) ty += 6; c.save(); c.beginPath(); c.roundRect(tx, ty, w, h, 4); c.fillStyle = '#000'; c.fill(); c.clip(); const fr = m.frames; if (fr?.length) c.drawImage(fr[Math.floor(T * 9) % fr.length], tx, ty, w, h); c.restore(); if (fr?.length > 1) { c.beginPath(); c.roundRect(tx + 7, ty + 7, 32, 17, 3); c.fillStyle = 'rgba(0,0,0,.62)'; c.fill(); c.fillStyle = '#fff'; c.font = F(11, 700); c.textAlign = 'center'; c.fillText('GIF', tx + 23, ty + 20); } }
    const R = Object.entries(m.reacts); if (R.length) { let rx = own ? x + m.bw - 6 - R.length * 43 : x + 8; for (const [n, v] of R) { const pop = clamp((T - (m.rt?.[n] || 0)) / .18, 0, 1), s = 15 * (1 + .5 * Math.sin(pop * 3.14) * (pop < 1 ? 1 : 0)); c.beginPath(); c.roundRect(rx, by + m.bh - 8, 40, 23, 11.5); c.fillStyle = C.pill; c.fill(); c.strokeStyle = C.bg; c.lineWidth = 2; c.stroke(); drawEmoji(c, n, rx + 14, by + m.bh + 3.5, s); c.font = F(12, 600); c.fillStyle = C.fg2; c.textAlign = 'left'; c.fillText(v, rx + 26, by + m.bh + 8); rx += 43; } }
    if (own) icon(c, 'seen', W - 17, by + m.bh - 14, 13, m.seen ? C.brand : C.fg4, 1.4);
    c.globalAlpha = 1;
  }
  // ---------------------------------------------------------------- the whole panel
  const HEAD = 50, FOOT = 104;
  function draw() {
    c.setTransform(S, 0, 0, S, 0, 0); c.fillStyle = C.bg; c.fillRect(0, 0, W, H);
    let y = H - FOOT - 26 + scroll; c.save(); c.beginPath(); c.rect(0, HEAD, W, H - HEAD - FOOT + 2); c.clip();
    for (let i = msgs.length - 1; i >= 0; i--) { const m = msgs[i]; if (m.h == null) measure(m); y -= m.h; if (y > H) continue; drawMsg(m, y); if (y < HEAD - 10) break; }
    c.restore();
    // typing
    const ty = [...typers.entries()].filter(([, t]) => t > T).slice(0, 3); c.fillStyle = C.bg; c.fillRect(0, H - FOOT - 26, W, 28);
    if (ty.length) { let x = 21; for (const [id] of ty) { avatar(person(id), x, H - FOOT - 12, 9); x += 13; } c.beginPath(); c.roundRect(x + 2, H - FOOT - 22, 38, 19, 9.5); c.fillStyle = C.bubble; c.fill(); for (let i = 0; i < 3; i++) { const a = .5 + .5 * Math.sin(T * 7 - i * .9); c.beginPath(); c.arc(x + 12 + i * 9, H - FOOT - 12.5 - a * 2, 2.5, 0, 7); c.fillStyle = `rgba(214,214,214,${.35 + a * .6})`; c.fill(); } c.font = F(12); c.fillStyle = C.fg3; c.textAlign = 'left'; c.fillText(fit(ty.length === 1 ? person(ty[0][0]).name + ' is typing' : ty.length === 2 ? ty.map(t => person(t[0]).name.split(' ')[0]).join(' and ') + ' are typing' : 'Several people are typing', W - x - 58, c.font), x + 48, H - FOOT - 8); }
    // header
    c.fillStyle = C.bg; c.fillRect(0, 0, W, HEAD); c.fillStyle = C.line; c.fillRect(0, HEAD - 1, W, 1); c.fillRect(0, 0, 1, H);
    c.font = F(17, 700); c.fillStyle = C.fg; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(api.frozen ? 'Meeting chat (Not Responding)' : 'Meeting chat', 16, 31, W - 88); icon(c, 'popout', W - 66, 16, 18, C.fg2, 1.3); icon(c, 'close', W - 33, 16, 17, C.fg2, 1.4);
    // compose
    const cy = H - FOOT + 3, ch = FOOT - 15; c.beginPath(); c.roundRect(12, cy, W - 24, ch, 6); c.fillStyle = C.field; c.fill(); c.strokeStyle = '#4a4a4a'; c.lineWidth = 1; c.stroke(); if (draft) { c.save(); c.clip(); c.fillStyle = C.brand; c.fillRect(12, cy + ch - 2, W - 24, 2); c.restore(); }
    if (draft) { const s = draft.shown; let l = wrap(s || ' ', W - 50, 14.5); l = l.slice(-2); drawLines(l, 24, cy + 7, 19, 14.5, C.fg); const ll = l[l.length - 1]; if (T % 1 < .6) { c.fillStyle = '#fff'; c.fillRect(25 + (s ? ll.w : 0), cy + 9 + (l.length - 1) * 19, 1.3, 16); } } else { c.font = F(14.5); c.fillStyle = C.fg3; c.textAlign = 'left'; c.fillText(alive().length || !msgs.length ? 'Type a message' : 'Nobody is left to read this', 24, cy + 23); }
    ['format', 'smile', 'attach', 'pen', 'loop', 'plus'].forEach((n, i) => icon(c, n, W - 226 + i * 28.5, cy + ch - 28, 17, C.fg2, 1.3)); c.fillStyle = '#4a4a4a'; c.fillRect(W - 50, cy + ch - 31, 1, 23); icon(c, 'send', W - 40, cy + ch - 28, 17, draft?.shown ? C.brand : C.fg2, 1.4);
    if (api.frozen) { c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(0, 0, W, H); }
    if (tex) tex.needsUpdate = true; api.version++; dirty = false; acc = 0;
  }

  // ---------------------------------------------------------------- posting
  const time = () => { let t = null; try { t = api.M?.clock?.() || G.meeting?.clock?.(); } catch { } if (typeof t === 'string') return t; const m = Math.floor(clock0 + (G.rt || T) / 20) % 1440, h = Math.floor(m / 60); return ((h + 11) % 12 + 1) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); };
  function put(m) {
    m.id = nid++; m.born = T; m.time = time(); m.reacts = {}; m.rt = {}; m.own = m.who === 'boss' || m.who === 'will'; const l = msgs[msgs.length - 1];
    m.cont = !!(l && l.who === m.who && l.kind !== 'system' && m.kind !== 'system' && T - l.born < 40 && m.kind !== 'important'); if (l && l.kind !== 'system' && Object.keys(l.reacts).length && m.cont) m.cont = false;
    if (m.kind !== 'system') m.ping = !m.own && /@will/i.test(m.text || '');
    msgs.push(m); if (msgs.length > 46) msgs.splice(0, 8); measure(m); scroll = Math.min(260, scroll + m.h); dirty = true; api.count++;
    if (m.wantReact) { const w = typeof m.wantReact === 'string' ? { [m.wantReact]: 1 + Math.floor(Math.random() * Math.min(5, alive().length + 1)) } : m.wantReact; for (const [n, v] of Object.entries(w)) for (let i = 0; i < Math.min(v, alive().length + 1); i++) later(.7 + Math.random() * 3 + i * .25, () => addReact(m, n)); }
    else if (m.kind === 'msg' && !m.own && Math.random() < .22) later(1 + Math.random() * 3, () => addReact(m, G.pick?.(['like', 'like', 'laugh', 'laugh', 'heart', 'wow']) || 'like'));
    if (m.own) later(1.2, () => { m.seen = alive().length > 0; dirty = true; });
    G.bus?.emit?.('chatPosted', { who: m.who, text: m.text, kind: m.kind }); if (m.kind !== 'system' && !m.own) G.bus?.emit?.('chatline', { id: m.who, name: person(m.who).name, text: (m.text || (m.poll ? 'started a poll' : m.file || '')).replace(/:[a-z0-9+]+:/g, '').trim(), html: emojiHTML(m.text || (m.poll ? 'started a poll' : m.file || '')), kind: m.kind }); return m;
  }
  function addReact(m, n, v = 1) { n = emojiName(n) || 'like'; if (!alive().length) return; const h0 = m.h; m.reacts[n] = (m.reacts[n] || 0) + v; m.rt[n] = T; measure(m); scroll += Math.max(0, m.h - h0); dirty = true; }
  const timers = []; const later = (s, f) => timers.push({ t: T + s, f });
  const api = function chat(who, text, o = {}) {
    if (who && typeof who === 'object') { const d = who; return api(d.who, d.text, d); }
    if (text == null && !o.poll && !o.file) return null; who = who || 'system'; let id = typeof who === 'object' ? who.id : who; if (id === 'boss' && G.boss?.phase === 2 && !o.human) { id = 'paperclypse'; o = { ...o, now: true }; text = String(text ?? '').split('~').pop(); } if (id !== 'system' && id !== 'boss' && !o.ghost && (left.has(id) || (id === G.emp?.def?.id && G.state === 'fight'))) return null; // no typing with a sword in your hand
    const m = { who: id, text: String(text ?? '').trim(), kind: o.kind || (id === 'system' ? 'system' : o.poll ? 'poll' : o.file ? 'file' : 'msg'), quote: o.quote || null, wantReact: o.react || null, file: o.file, poll: o.poll, icon: o.icon, frames: o.frames, done: o.done };
    if (o.now || m.kind === 'system') { if (!o.delay) return put(m); later(o.delay, () => put(m)); return m; }
    if (id === 'boss') { api.draft(m.text, m); return m; }
    if (pending.filter(p => p.m.who === id).length > 2 || pending.length > 9) return null;
    const busy = pending.length, d = (o.delay ?? (.15 + Math.random() * .5)), typ = clamp(.35 + m.text.length * .024, .45, 1.7) / (1 + busy * .15);
    pending.push({ m, a: T + d, b: T + d + typ }); return m;
  };
  api.M = M || null; api.canvas = canvas; api.texture = tex; api.version = 0; api.count = 0; api.W = W; api.H = H; api.msgs = msgs; api.person = person; api.alive = alive; api.left = left; api.later = later; api.addReact = addReact;
  api.typing = (who, s = 2) => { typers.set(who, T + s); dirty = true; };
  api.redraw = () => { dirty = true; };
  api.clear = () => { msgs.length = 0; pending.length = 0; typers.clear(); left.clear(); timers.length = 0; draft = null; scroll = 0; people.clear(); dirty = true; };
  api.leave = id => { left.add(id); typers.delete(id); for (let i = pending.length - 1; i >= 0; i--) if (pending[i].m.who === id) pending.splice(i, 1); dirty = true; };
  // the CEO types in the compose box where everybody (you) can see it: 'text' or 'wrong~right' (types wrong, deletes, types right)
  api.draft = (text, m = null) => { const [a, b] = String(text).split('~'); const seq = []; const n = b == null ? a : b; if (b != null) { for (let i = 1; i <= a.length; i++) seq.push(a.slice(0, i)); seq.push(a, a, a, a, a, a); for (let i = a.length; i >= 0; i -= 2) seq.push(a.slice(0, i)); } for (let i = 1; i <= n.length; i++) seq.push(n.slice(0, i)); seq.push(n, n, n, n); draft = { seq, i: 0, shown: '', q: [], send: m ? () => put(Object.assign(m, { text: n })) : null, next: draft }; if (draft.next) { const d = draft.next; draft.next = null; d.after = [...(d.after || []), draft]; draft = d; } dirty = true; };
  api.update = (dt = 1 / 60) => {
    dt = Math.min(dt, .1); if (!!api.M?.frozen !== !!api.frozen) { api.frozen = !!api.M?.frozen; draw(); } if (api.frozen) return; T += dt; acc += dt; api.T = T;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= T) { const f = timers.splice(i, 1)[0].f; try { f(); } catch (e) { console.error('[chat]', e); } }
    for (let i = pending.length - 1; i >= 0; i--) { const p = pending[i]; if (T > p.a && !p.on) { p.on = 1; typers.set(p.m.who, p.b + .02); dirty = true; } if (T > p.b) { pending.splice(i, 1); typers.delete(p.m.who); if (!left.has(p.m.who)) put(p.m); } }
    for (const [k, t] of typers) if (t < T) { typers.delete(k); dirty = true; } if (typers.size) dirty = true;
    if (draft) { draft.i += dt * (draft.seq.length > 90 ? 42 : 30); const s = draft.seq[Math.min(draft.seq.length - 1, Math.floor(draft.i))]; if (s !== draft.shown) { draft.shown = s; dirty = true; } if (draft.i >= draft.seq.length + 3) { const d = draft; draft = d.after?.shift() || null; if (draft && d.after?.length) draft.after = d.after; dirty = true; d.send?.(); } }
    if (scroll > .3) { scroll *= Math.exp(-dt * 13); dirty = true; } else scroll = 0;
    const last = msgs[msgs.length - 1]; if (last && T - last.born < .2) dirty = true; if (!dirty && acc > .11 && msgs.slice(-4).some(m => m.kind === 'clip' && m.frames?.length > 1)) dirty = true;
    if (dirty && acc > (api.M?.wallVisible === false && !api.M?.window?.open_ && !api.M?.window?.isOpen && G.state === 'fight' ? (api.M.wallSeen === 0 ? 3 : .6) : .055)) draw();
  };
  fontReady.then(() => { for (const m of msgs) m.h = null; dirty = true; });
  api.react ||= () => {}; api.burst ||= () => {}; api.hand = (id, on = true) => (api.M || G.meeting)?.hand?.(id, on);
  // everybody else's ways in: M.chat / M.react / M.on('leave') (s74) and G.bus.emit('chat', {who, text})
  const hook = MM => { if (!MM || !MM.on || MM._chatHooked) return; MM._chatHooked = true; MM.on('chat', d => api(d.id, d.text)); MM.on('react', d => api.react(d.id, d.kind, 1)); MM.on('leave', d => api.leave(d.id)); }; api.hook = hook; hook(M);
  G.bus?.on?.('chat', d => { if (d && d.text != null && !d.posted) api(d.who || d.id || 'system', d.text, d); });
  G.chat = api; draw(); return api;
}
