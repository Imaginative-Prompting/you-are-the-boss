// The floating call window: what the real app shows when its big window isn't in front. Comes in top right while the wall screen
// is out of view and leaves when you look at the wall. Live picture (painted into the hole by the live camera) + who is still left. (s74)
import { UI_FONT } from './font.js';
import { icon, avatar, C, rr, font } from './ui.js';
const CSS = `
#mini{position:absolute;right:calc(var(--mu)*40);top:calc(var(--mu)*36);width:calc(var(--mu)*372);font-family:${UI_FONT};color:#fff;transform:translate(calc(100% + var(--mu)*60),0);transition:transform .42s cubic-bezier(.2,.85,.25,1),opacity .3s;opacity:0;pointer-events:none;filter:drop-shadow(0 calc(var(--mu)*8) calc(var(--mu)*18) rgba(0,0,0,.55))}
#mini.on{transform:none;opacity:1}
#mini .pic{position:relative;height:calc(var(--mu)*209);border-radius:calc(var(--mu)*8) calc(var(--mu)*8) 0 0;box-shadow:inset 0 0 0 1px #3d3d3d;overflow:hidden}
#mini .pic.nov{background:#141414}
#mini .lb{position:absolute;left:calc(var(--mu)*8);bottom:calc(var(--mu)*8);background:rgba(31,31,31,.82);border-radius:calc(var(--mu)*4);padding:calc(var(--mu)*3) calc(var(--mu)*8) calc(var(--mu)*4);font-size:calc(var(--mu)*13);font-weight:600;white-space:nowrap}
#mini canvas{display:block;width:100%;background:#1f1f1f;border-radius:0 0 calc(var(--mu)*8) calc(var(--mu)*8)}
#mini .bub{margin-top:calc(var(--mu)*8);display:flex;gap:calc(var(--mu)*9);align-items:flex-start;background:#292929;border:1px solid #3d3d3d;border-radius:calc(var(--mu)*8);padding:calc(var(--mu)*9) calc(var(--mu)*12) calc(var(--mu)*10);opacity:0;transform:translateY(calc(var(--mu)*-10));transition:opacity .22s,transform .22s}
#mini .bub.on{opacity:1;transform:none}
#mini .bub canvas{width:calc(var(--mu)*32);height:calc(var(--mu)*32);border-radius:50%;flex:none;background:none}
#mini .bub b{display:block;font-size:calc(var(--mu)*13);font-weight:600;line-height:1.25;color:#fff}
#mini .bub span{display:block;font-size:calc(var(--mu)*15);line-height:1.3;color:#e6e6e6;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}
#mini.ring .pic{box-shadow:inset 0 0 0 calc(var(--mu)*3) ${C.ring}}`;
const W = 372, BAR = 38, COLS = 9;
export function createMini(G, M) {
  const ui = document.getElementById('ui'); if (!ui) return null; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'mini'; el.innerHTML = '<div class="pic"><div class="lb"></div></div>'; ui.appendChild(el);
  const pic = el.firstChild, lb = pic.firstChild, cv = document.createElement('canvas'), ctx = cv.getContext('2d'); el.appendChild(cv);
  const bub = document.createElement('div'); bub.className = 'bub'; const bc = document.createElement('canvas'); bc.width = bc.height = 64; const bt = document.createElement('div'), bn = document.createElement('b'), bx = document.createElement('span'); bt.append(bn, bx); bub.append(bc, bt); el.appendChild(bub);
  const rest = () => { const r = pic.getBoundingClientRect(), t = getComputedStyle(el).transform, m = t && t !== 'none' ? new DOMMatrixReadOnly(t) : { m41: 0, m42: 0 }; return { left: r.left - m.m41, top: r.top - m.m42, width: r.width, height: r.height }; };      // where it stands once it has slid in
  let u = 0, on = false, off = 0, seen = -1, next = 0, H = 0, bubT = 0, lastBub = -9, picUp = false, moved = true; const q = []; el.addEventListener('transitionend', () => { moved = true; });      // the place of the hole is measured again when the window stands still
  const size = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); if (k !== u) { u = k; ui.style.setProperty('--mu', k + 'px'); seen = -1; } };
  function strip() {
    const list = M.people.filter(p => p.id !== 'boss'), rows = Math.ceil(list.length / COLS), g = 4, s = (W - 16 - g * (COLS - 1)) / COLS, h = BAR + rows * (s + g) + 6, d = Math.min(2, (devicePixelRatio || 1) * Math.max(u, .7));
    if (cv.width !== Math.round(W * d) || H !== h) { H = h; cv.width = Math.round(W * d); cv.height = Math.round(h * d); } ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, h); ctx.textBaseline = 'middle';
    // who's still left
    list.forEach((p, i) => { const x = 8 + (i % COLS) * (s + g), y = 7 + Math.floor(i / COLS) * (s + g), gone = p.status === 'left', ph = M.tiles?.photo?.(p.id); ctx.save(); rr(ctx, x, y, s, s, 4); ctx.clip(); ctx.fillStyle = gone ? '#0c0c0c' : '#333'; ctx.fillRect(x, y, s, s);
      if (ph && !gone) ctx.drawImage(ph, x, y, s, s); else avatar(ctx, p, x + s / 2, y + s / 2, s * .34, gone); ctx.restore();
      if (p.status === 'live') { ctx.strokeStyle = '#ff5468'; ctx.lineWidth = 2.5; rr(ctx, x + 1, y + 1, s - 2, s - 2, 4); ctx.stroke(); } else if (p.speaking && !gone) { ctx.strokeStyle = C.ring; ctx.lineWidth = 2.5; rr(ctx, x + 1, y + 1, s - 2, s - 2, 4); ctx.stroke(); } else if (p.hand && !gone) { ctx.strokeStyle = C.hand; ctx.lineWidth = 2.5; rr(ctx, x + 1, y + 1, s - 2, s - 2, 4); ctx.stroke(); } });
    const y = h - BAR, cy = y + BAR / 2 + 1; ctx.fillStyle = '#fff'; ctx.font = font(12.5, 600); ctx.textAlign = 'left'; ctx.fillText(M.timer(), 12, cy); icon(ctx, 'people', 62, cy - 8, 16, '#d6d6d6'); ctx.fillText(String(M.left()), 82, cy);
    icon(ctx, 'camera', W - 158, cy - 9, 18, '#fff'); icon(ctx, 'mic', W - 120, cy - 9, 18, '#fff'); icon(ctx, 'share', W - 82, cy - 9, 18, '#fff', 1.5, '#1f1f1f'); ctx.fillStyle = C.red; rr(ctx, W - 46, cy - 11, 34, 22, 4); ctx.fill(); icon(ctx, 'leave', W - 38, cy - 9, 18, '#fff');
  }
  function bubble(m) { if (!m) return; const p = M.person(m.id) || { name: m.name || m.id, initials: (m.name || m.id || '?')[0].toUpperCase(), color: '#4f6bed' }, c = bc.getContext('2d'); c.clearRect(0, 0, 64, 64); const ph = M.tiles?.photo?.(m.id); if (ph) c.drawImage(ph, 0, 0, 64, 64); else avatar(c, p, 32, 32, 32); bn.textContent = p.name; if (m.html) bx.innerHTML = m.html; else bx.textContent = m.text; bub.classList.add('on'); bubT = Math.min(5, 2.4 + m.text.length * .035); }
  // messages from the meeting chat pop up here, as chat bubbles, one at a time and never a flood
  G.bus.on('chatline', m => q.length < 2 && m.text && q.push(m));
  return {
    el, get on() { return on; },
    update(G, dt, raw) {
      size(); const fight = G.state === 'fight', want = fight && !G.paused && !M.miniOff && M.wallVisible === false && G.q.hud !== '0';
      off = want ? off + raw : (M.wallVisible === false && fight ? off : Math.min(off, 0)); const show = want && off > .35; if (!want) off = 0;
      if (show !== on) { on = show; el.classList.toggle('on', on); if (!on) { picUp = false; if (G.livecam) G.livecam.pip = null; } else picUp = -.42; }
      if (!on) { if (bubT > 0) { bubT = 0; bub.classList.remove('on'); } q.length = 0; return; }
      // the live picture is painted into the canvas under this hole once the window has arrived
      if (picUp !== true) { picUp += raw; pic.classList.add('nov'); if (picUp >= 0) { picUp = true; pic.classList.remove('nov'); } }
      if (picUp === true && G.livecam) { const r = this._r && !moved && this._u === u + innerWidth ? this._r : (moved = false, this._u = u + innerWidth, this._r = rest()); G.livecam.pip = { x: r.left, y: r.top, w: r.width, h: r.height, r: 8 * u }; }
      const l = G.livecam?.dead > .5 ? 'Camera offline' : G.livecam?.label || ''; if (lb._t !== l) { lb._t = l; lb.textContent = l; lb.style.display = l ? '' : 'none'; }
      if (bubT > 0) { bubT -= raw; if (bubT <= 0) { bub.classList.remove('on'); lastBub = G.rt; } } else if (q.length && G.rt - lastBub > .5) bubble(q.shift());
      if (M.version !== seen && G.rt > next) { seen = M.version; next = G.rt + .25; strip(); }
    },
  };
}
