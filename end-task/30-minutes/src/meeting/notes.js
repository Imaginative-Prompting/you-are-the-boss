// The shared doc "Notes" (s78): what the call has written down about you. You can read it because somebody shared it with the
// whole company. Same shape as the chat panel: createNotes(G) -> {canvas (412x1080 logical), dirty, update(dt), texture?}
import { UI_FONT, fontReady } from './font.js';
const F = (w, s) => `${w} ${s}px ${UI_FONT}`;
const C = { bg: '#1f1f1f', line: '#333', card: '#292929', on: '#2f2f4a', text: '#f3f3f3', sub: '#adadad', dim: '#7a7a7a', acc: '#7f85f5', acc2: '#5b5fc7', red: '#e87979', green: '#92c353', amber: '#f0b44c' };
const COL = ['#8f5ff5', '#c4314b', '#13805f', '#b5530c', '#2f6fd0', '#a4367c', '#5a7a1d', '#6b5bd2', '#0b7a86', '#9b4a2a'];

export function wrap(g, text, w) {
  const out = []; let l = '';
  for (const t of String(text).split(' ')) { const n = l ? l + ' ' + t : t; if (g.measureText(n).width > w && l) { out.push(l); l = t; } else l = n; }
  if (l) out.push(l); return out;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
export function avatar(g, G, id, x, y, s) {
  const M = G.meeting, p = M && M.person && M.person(id); let img = null;
  try { img = G.tiles && G.tiles.photo && G.tiles.photo(id); } catch (e) {}
  g.save(); g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, 7); g.clip();
  if (img && img.width) g.drawImage(img, x, y, s, s);
  else { let h = 0; for (const c of String(id)) h = h * 31 + c.charCodeAt(0) | 0; g.fillStyle = (p && p.color) || COL[Math.abs(h) % COL.length]; g.fillRect(x, y, s, s); g.fillStyle = '#fff'; g.font = F(600, s * .42); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((p && p.initials) || String(id).slice(0, 2).toUpperCase(), x + s / 2, y + s / 2 + 1); }
  g.restore(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
}
const nameOf = (G, id) => { const p = G.meeting && G.meeting.person && G.meeting.person(id); return (p && p.name) || (G.learn && G.learn.first(id)) || id; };

export function createNotes(G, o = {}) {
  const W = o.w || 412, H = o.h || 1080, S = o.scale || 1;
  const canvas = document.createElement('canvas'); canvas.width = W * S; canvas.height = H * S; const g = canvas.getContext('2d');
  const N = { canvas, dirty: true, w: W, h: H, texture: null };
  if (G.THREE) { const t = N.texture = new G.THREE.CanvasTexture(canvas); t.colorSpace = G.THREE.SRGBColorSpace; t.anisotropy = 8; } let age = 9, sig = '', anim = 0;
  const glow = Object.create(null);
  function draw() {
    const L = G.learn; if (!L) return;
    g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = C.text; g.font = F(700, 18); g.fillText('Notes', 20, 40);
    // toolbar: people who have it open
    const ps = ((G.meeting && G.meeting.people) || []).filter(p => p.id !== 'boss' && p.status === 'in').slice(0, 4);
    ps.forEach((p, i) => { avatar(g, G, p.id, W - 44 - i * 20, 22, 26); g.strokeStyle = C.bg; g.lineWidth = 2; g.beginPath(); g.arc(W - 31 - i * 20, 35, 14, 0, 7); g.stroke(); });
    g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 62.5); g.lineTo(W, 62.5); g.stroke();
    if (!L.access) return locked(L);
    g.font = F(600, 15); g.fillStyle = C.text; g.fillText('How to beat Will (living doc)', 20, 94);
    g.font = F(400, 12.5); g.fillStyle = C.sub; g.fillText('Shared with: everyone at Paneful', 20, 114);
    // how much the fighter still believes the call
    g.fillText('Trust in this doc', 20, 140); const tw = W - 40 - 128; rr(g, 128, 131, tw, 8, 4); g.fillStyle = '#3d3d3d'; g.fill();
    if (L.trust > .02) { rr(g, 128, 131, Math.max(8, tw * L.trust), 8, 4); g.fillStyle = L.trust > .66 ? C.green : L.trust > .33 ? C.amber : C.red; g.fill(); }
    g.fillStyle = C.sub; g.textAlign = 'right'; g.fillText(Math.round(L.trust * 100) + ' %', W - 20, 140); g.textAlign = 'left';
    let y = 164; const list = L.notes.slice().reverse(), E = L.expecting;
    if (!list.length) { g.fillStyle = C.dim; g.font = F(400, 14); for (const [i, t] of ['Nothing yet. Keep your camera on', 'and write down everything he does twice.'].entries()) g.fillText(t, 20, y + 18 + i * 20); }
    for (const n of list) {
      g.font = F(400, 14.5); const lines = wrap(g, n.text, W - 40 - 62), h = 40 + lines.length * 20;
      if (y + h > H - 20) break;
      const hot = E && E.key === n.key && E.atk === n.atk, fl = glow[n.id] || 0;
      rr(g, 14, y, W - 28, h, 6); g.fillStyle = hot ? C.on : C.card; g.fill();
      if (fl > 0) { g.globalAlpha = fl * .35; g.fillStyle = n.strike ? C.red : C.acc; g.fill(); g.globalAlpha = 1; }
      if (hot) { rr(g, 14, y, 4, h, 2); g.fillStyle = C.acc; g.fill(); }
      avatar(g, G, n.by, 26, y + 11, 24);
      g.fillStyle = n.strike ? C.dim : C.text; g.font = F(n.strike ? 400 : 400, 14.5);
      lines.forEach((t, i) => { const ty = y + 24 + i * 20; g.fillText(t, 60, ty); if (n.strike) { g.fillStyle = C.red; g.fillRect(60, ty - 5, g.measureText(t).width, 1.6); g.fillStyle = C.dim; } });
      g.font = F(400, 12); g.fillStyle = n.strike ? C.red : C.sub;
      g.fillText(n.strike ? 'Wrong. He changed it.' : n.old ? `${nameOf(G, n.by).split(' ')[0]} · from the last meeting` : `${nameOf(G, n.by).split(' ')[0]} · seen ${n.seen}x`, 60, y + h - 10);
      const bars = n.strike ? 0 : n.conf > .85 ? 3 : n.conf > .65 ? 2 : 1; for (let i = 0; i < 3; i++) { g.fillStyle = i < bars ? C.acc : '#4a4a4a'; const bh = 5 + i * 4; rr(g, W - 50 + i * 7, y + h - 11 - bh, 4.5, bh, 1); g.fill(); }
      y += h + 8;
    }
  }
  function locked() {
    const cx = W / 2, y = 300; g.textAlign = 'center';
    g.strokeStyle = C.sub; g.lineWidth = 5; g.beginPath(); g.arc(cx, y - 24, 20, Math.PI, 0); g.stroke(); rr(g, cx - 32, y - 24, 64, 50, 7); g.fillStyle = C.sub; g.fill(); g.fillStyle = C.bg; g.beginPath(); g.arc(cx, y - 3, 6, 0, 7); g.fill(); g.fillRect(cx - 2.5, y - 2, 5, 14);
    g.fillStyle = C.text; g.font = F(600, 18); g.fillText('You no longer have access', cx, y + 68);
    g.fillStyle = C.sub; g.font = F(400, 14); g.fillText('This doc is about you. Ask the owner', cx, y + 94); g.fillText('for access, or be somebody else.', cx, y + 114);
    rr(g, cx - 84, y + 138, 168, 34, 5); g.fillStyle = '#3a3a3a'; g.fill(); g.fillStyle = C.sub; g.font = F(600, 14); g.fillText('Request sent', cx, y + 160);
    g.font = F(400, 12); g.fillStyle = C.dim; g.fillText('Fool them often enough and somebody', cx, y + 200); g.fillText('will click Approve by accident.', cx, y + 216);
    g.textAlign = 'left';
  }
  G.bus.on('note', d => { if (d.note) glow[d.note.id] = 1; age = 9; });
  G.bus.on('noteStrike', d => { if (d.note) glow[d.note.id] = 1; age = 9; });
  G.bus.on('access', () => { age = 9; });
  N.update = dt => {
    const L = G.learn; if (!L) return; age += dt; anim = 0;
    for (const k in glow) if (glow[k] > 0) { glow[k] = Math.max(0, glow[k] - dt * .8); anim = 1; }
    const s = L.notes.length + '|' + L.trust.toFixed(2) + '|' + L.access + '|' + (L.expecting ? L.expecting.key + L.expecting.atk : '') + '|' + ((G.meeting && G.meeting.left && G.meeting.left()) || 0);
    if (s !== sig || (anim && age > .066) || age > 3) { sig = s; age = 0; draw(); N.dirty = true; if (N.texture) N.texture.needsUpdate = true; }
  };
  draw(); fontReady.then(() => { sig = ''; });
  return N;
}
