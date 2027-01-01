// Every bonus has its own 32×32 icon in the taste of a 1995 desktop, drawn here pixel by pixel (S95).
// Shapes first; black outline, light edge and shadow come by themselves, so all of them belong together.
//   iconCanvas(id, locked) → 32×32 canvas · iconURL(id, size, locked) → data URL, scaled without blur
const N = 32;
function draw(fn) {
  const px = new Array(N * N).fill(null);
  const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 1 && y >= 1 && x < N - 2 && y < N - 2) px[y * N + x] = c; };
  const d = {
    p: (c, ...a) => { for (let i = 0; i < a.length; i += 2) set(a[i], a[i + 1], c); return d; },
    r: (c, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c); return d; },
    o: (c, cx, cy, rx, ry = rx) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + .6) + (y * y) / (ry * ry + .6) <= 1) set(cx + x, cy + y, c); return d; },
    ring: (c, cx, cy, r, w = 2) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = Math.hypot(x, y); if (q <= r + .3 && q > r - w + .3) set(cx + x, cy + y, c); } return d; },
    l: (c, x0, y0, x1, y1, w = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) set(Math.round(x0 + (x1 - x0) * i / n) + a, Math.round(y0 + (y1 - y0) * i / n) + b, c); return d; },
    t: (c, ax, ay, bx, by, cx, cy) => { for (let y = Math.min(ay, by, cy); y <= Math.max(ay, by, cy); y++) for (let x = Math.min(ax, bx, cx); x <= Math.max(ax, bx, cx); x++) { const s = (x1, y1, x2, y2) => (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2); const a = s(ax, ay, bx, by), b = s(bx, by, cx, cy), e = s(cx, cy, ax, ay); if (!((a < 0 || b < 0 || e < 0) && (a > 0 || b > 0 || e > 0))) set(x, y, c); } return d; },
    x: (c, x, y, w, h, hi = '#fff', lo = '#777') => { d.r(c, x, y, w, h).r(hi, x, y, w, 1).r(hi, x, y, 1, h).r(lo, x, y + h - 1, w, 1).r(lo, x + w - 1, y, 1, h); return d; },
    a: (rows, x, y, pal) => { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) set(x + i, y + j, pal[ch]); })); return d; },
    cut: (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px[(y + j) * N + x + i] = null; return d; },
  };
  fn(d); return px;
}
const w = '#ffffff', g = '#c3c6cc', dk = '#7b7f88', k = '#15161c', nv = '#12207a', bl = '#2c62e0', cy = '#2ec4d6', y = '#ffd94a', yo = '#c9922a', or = '#f08a24', re = '#e0322e', bu = '#7d1f33', gr = '#24a04c', gl = '#7fd36b', sk = '#f1c59c', br = '#a86b35', bd = '#6f4320', pu = '#8a4fd0';
const man = (d, x, yy, c, h = '#5a3a22') => d.o(sk, x, yy, 3).r(h, x - 3, yy - 3, 7, 2).r(c, x - 4, yy + 5, 9, 7).r(w, x, yy + 5, 1, 4);
const mail = (d, x, yy, W = 20, H = 13) => d.x(w, x, yy, W, H, w, g).l(dk, x, yy, x + W / 2, yy + H / 2 + 1).l(dk, x + W - 1, yy, x + W / 2, yy + H / 2 + 1);
const cup = (d, x, yy, c = w) => d.r(c, x, yy, 11, 12).r(g, x + 8, yy, 3, 12).ring(c, x + 12, yy + 5, 4, 2).r(bd, x + 1, yy, 9, 2).r(bu, x, yy + 5, 11, 2);
const chair = (d, c = k, x = 0) => d.r(c, 9 + x, 3, 14, 14).r('#3a3d48', 11 + x, 5, 10, 10).r(c, 7 + x, 17, 18, 5).r(dk, 15 + x, 22, 3, 4).r(dk, 8 + x, 26, 17, 2).p(k, 8 + x, 28, 9 + x, 28, 16 + x, 28, 23 + x, 28, 24 + x, 28);
const I = {
  first_fire: d => d.l(gr, 13, 12, 10, 3, 2).l(gl, 15, 12, 16, 2, 2).l(gr, 17, 12, 22, 4, 2).o(gl, 9, 4, 2, 1).o(gl, 23, 4, 2, 1).r(bd, 3, 12, 26, 3).x(br, 4, 14, 24, 14, '#d09a5e', bd).r('#e8d3a8', 12, 18, 8, 5).r(k, 14, 20, 4, 1),
  three: d => { man(d, 7, 12, dk); man(d, 24, 12, dk); man(d, 16, 9, bl); d.l(re, 3, 8, 11, 24, 2).l(re, 20, 8, 28, 24, 2); },
  five: d => d.x(w, 2, 3, 27, 25, w, g).r(bl, 5, 8, 4, 17).r(bl, 11, 12, 4, 13).r(bl, 17, 17, 4, 8).r(re, 23, 22, 4, 3).l(re, 6, 5, 25, 17, 2).t(re, 27, 20, 20, 19, 26, 13),
  seven: d => d.o(w, 15, 11, 10, 9).r(w, 10, 18, 11, 6).o(k, 11, 11, 2, 3).o(k, 19, 11, 2, 3).r(k, 15, 15, 1, 2).l(g, 12, 20, 12, 23).l(g, 15, 20, 15, 23).l(g, 18, 20, 18, 23).t(re, 15, 24, 11, 29, 19, 29),
  last: d => d.ring(y, 9, 10, 7, 3).l(y, 14, 14, 26, 26, 3).r(y, 22, 27, 3, 2).l(yo, 21, 24, 18, 27, 2).l(yo, 25, 27, 22, 29, 2),
  win: d => d.t(y, 4, 22, 4, 7, 13, 22).t(y, 15, 3, 7, 22, 23, 22).t(y, 27, 7, 27, 22, 18, 22).r(yo, 4, 22, 24, 5).o(re, 4, 6, 1).o(cy, 15, 3, 1).o(re, 27, 6, 1).o(bl, 9, 24, 1).o(gr, 15, 24, 1).o(bl, 22, 24, 1),
  win3: d => d.x(bl, 4, 14, 24, 14, '#7aa0ff', nv).r(k, 10, 15, 12, 2).r(w, 11, 3, 10, 12).l(gr, 13, 8, 15, 11, 2).l(gr, 15, 11, 19, 5, 2),
  win_fast: d => d.r(dk, 14, 2, 4, 3).l(dk, 24, 5, 26, 7, 2).ring(g, 15, 17, 11, 3).o(w, 15, 17, 8).l(k, 15, 17, 15, 11).l(re, 15, 17, 20, 14).p(k, 15, 9, 15, 25, 7, 17, 23, 17),
  half: d => d.x(nv, 3, 4, 26, 19, '#5470e8', k).ring(w, 15, 13, 6, 2).cut(14, 6, 4, 5).r(nv, 14, 6, 4, 5).r(w, 15, 6, 2, 7).r(g, 11, 23, 10, 3).r(dk, 7, 26, 18, 2),
  p2kill: d => d.l(g, 9, 8, 9, 23, 2).l(g, 21, 6, 21, 25, 2).l(g, 9, 6, 12, 3, 2).l(g, 12, 3, 18, 3, 2).l(g, 18, 3, 21, 6, 2).l(g, 21, 25, 18, 28, 2).l(g, 14, 28, 18, 28, 2).l(g, 13, 27, 13, 11, 2).l(g, 9, 23, 11, 25, 2).ring(k, 11, 12, 4, 1).ring(k, 20, 12, 4, 1).o(w, 11, 12, 3).o(w, 20, 12, 3).r(k, 12, 12, 2, 2).r(k, 19, 12, 2, 2),
  everyone: d => { d.x(y, 12, 3, 8, 6, w, yo); for (const x of [3, 13, 23]) d.x(g, x, 14, 6, 5).l(re, x, 13, x + 5, 19); for (const x of [3, 13, 23]) d.x(g, x, 23, 6, 5).l(re, x, 22, x + 5, 28); d.l(k, 16, 9, 16, 13).l(k, 6, 11, 26, 11).l(k, 6, 11, 6, 13).l(k, 26, 11, 26, 13); },
  revenge: d => d.x(br, 5, 3, 15, 26, '#d09a5e', bd).r(k, 8, 5, 10, 22).r('#30364a', 9, 6, 9, 21).r(y, 16, 16, 2, 2).r(gr, 17, 13, 7, 4).t(gr, 23, 9, 23, 20, 29, 15),
  tenruns: d => d.x(w, 4, 5, 24, 23, w, g).r(re, 4, 5, 24, 6).r(dk, 9, 2, 2, 5).r(dk, 21, 2, 2, 5).r(k, 9, 14, 3, 11).r(k, 15, 14, 8, 11).r(w, 18, 17, 2, 5),
  lose1: d => { chair(d, '#4a2f22', -3); d.r(gr, 24, 8, 3, 8).t(gr, 20, 9, 30, 9, 25, 2); },
  lose10: d => { for (const [x, q] of [[3, 19], [15, 19], [9, 9]]) d.x(w, x, q, 13, 9, w, g).r(gr, x + 2, q + 2, 9, 5).o(gl, x + 6, q + 4, 1); },
  lose_first: d => d.r(bl, 12, 2, 2, 7).r(bl, 18, 2, 2, 7).x(w, 6, 8, 20, 21, w, g).o(sk, 16, 15, 3).r('#5a3a22', 13, 12, 7, 2).r(gr, 11, 20, 11, 3).r(re, 8, 25, 16, 2),
  lose_six: d => { chair(d, bu, 0); d.o(sk, 5, 9, 2).r(bl, 3, 12, 5, 4).o(sk, 26, 9, 2).r(gr, 24, 12, 5, 4).o(sk, 5, 20, 2).r(or, 3, 23, 5, 4).o(sk, 27, 20, 2).r(pu, 25, 23, 5, 4); },
  lose_close: d => { d.x(g, 6, 2, 20, 27).r('#9fc79a', 9, 5, 14, 6).r(k, 19, 6, 3, 4).r('#9fc79a', 20, 7, 1, 2); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) d.r(i === 3 ? or : w, 9 + i * 4, 13 + j * 4, 2, 2); },
  nohit: d => d.r(dk, 5, 2, 20, 27).r('#ffe9a8', 7, 4, 16, 25).t('#fff7da', 7, 28, 22, 28, 22, 12).r(br, 5, 3, 7, 26).r(bd, 11, 4, 1, 25).r(y, 9, 16, 2, 2),
  nohit_late: d => d.r(cy, 2, 18, 27, 8).r('#f3dc9a', 2, 24, 27, 5).o(y, 24, 7, 4).l(bd, 11, 25, 14, 10, 3).l(gr, 14, 9, 5, 12, 2).l(gr, 14, 8, 7, 4, 2).l(gl, 15, 8, 20, 3, 2).l(gr, 15, 9, 23, 13, 2),
  heal_cancel: d => { cup(d, 7, 12); d.l(g, 10, 5, 10, 9).l(g, 14, 4, 14, 9).ring(re, 15, 16, 13, 2).l(re, 6, 7, 24, 25, 2); },
  heal3: d => { d.x('#4a4e5c', 5, 2, 22, 27, dk, k).r('#20232e', 8, 11, 16, 12).r(re, 21, 5, 3, 2).r(y, 8, 5, 10, 3).r(dk, 14, 11, 4, 3); d.r(w, 12, 17, 8, 6).r(g, 18, 17, 2, 6); d.r(dk, 8, 25, 16, 2); },
  burnout: d => d.x(g, 7, 6, 18, 23).r(dk, 12, 3, 8, 3).r('#23252e', 10, 9, 12, 17).r(re, 10, 23, 12, 3).t(y, 17, 10, 12, 18, 16, 18).t(y, 15, 24, 20, 16, 16, 16),
  late_hit: d => { mail(d, 2, 6, 22, 15); d.o(g, 22, 21, 7).o(w, 22, 21, 5).l(k, 22, 21, 22, 17).l(re, 22, 21, 25, 21); },
  feint_hit: d => { mail(d, 6, 12, 22, 15); d.l(or, 8, 6, 20, 6, 3).l(or, 19, 6, 22, 9, 3).t(or, 2, 7, 9, 2, 9, 13); },
  fooled: d => d.x('#3a3d48', 3, 9, 19, 15, dk, k).t('#565a68', 22, 16, 29, 9, 29, 23).o(cy, 12, 16, 5).o(nv, 12, 16, 3).p(w, 11, 14).o(re, 6, 5, 2).r(re, 11, 4, 9, 2),
  escalate: d => d.r(g, 3, 23, 25, 5).r(g, 9, 18, 19, 5).r(g, 15, 13, 13, 5).r(g, 21, 8, 7, 5).r(w, 3, 23, 6, 1).r(w, 9, 18, 6, 1).r(w, 15, 13, 6, 1).r(w, 21, 8, 7, 1).l(re, 4, 17, 15, 6, 3).t(re, 12, 3, 20, 3, 20, 10),
  cc_all: d => { mail(d, 10, 3, 18, 11); mail(d, 6, 10, 18, 11); mail(d, 2, 17, 18, 11); d.o(re, 24, 24, 4).r(w, 24, 22, 1, 5); },
  toolbox: d => { d.r(dk, 11, 4, 10, 2).r(dk, 10, 5, 2, 5).r(dk, 20, 5, 2, 5).x(re, 3, 10, 26, 18, '#ff8a80', bu).r(bu, 3, 17, 26, 1).x(y, 13, 15, 6, 5, w, yo); },
  one_tool: d => d.l(br, 7, 27, 19, 11, 3).l('#d09a5e', 7, 27, 19, 11, 1).r(dk, 11, 5, 15, 7).r(g, 11, 5, 15, 2).r(dk, 23, 4, 4, 9).l(g, 11, 6, 6, 11, 3),
  features1: d => { d.x(bl, 4, 3, 24, 26, '#8fb0ff', nv).r(w, 7, 6, 18, 20); for (let i = 0; i < 4; i++) d.r(dk, 14, 8 + i * 5, 9, 1).l(gr, 8, 8 + i * 5, 9, 10 + i * 5).l(gr, 9, 10 + i * 5, 12, 6 + i * 5); },
  features2: d => d.r(w, 7, 3, 7, 7).r(y, 15, 2, 6, 8).r(cy, 20, 5, 6, 6).r(or, 5, 6, 4, 6).r(dk, 5, 11, 22, 3).x(g, 7, 14, 18, 15).l(dk, 11, 16, 11, 26).l(dk, 15, 16, 15, 26).l(dk, 20, 16, 20, 26),
  remote: d => d.o(y, 23, 6, 4).x(k, 5, 9, 19, 13, dk, k).r(cy, 7, 11, 15, 9).l(w, 10, 17, 13, 14).l(w, 13, 14, 16, 16).l(w, 16, 16, 19, 12).x(g, 2, 22, 25, 4).r('#f3dc9a', 2, 26, 27, 3),
  grab: d => d.r(nv, 2, 15, 6, 10).r(w, 8, 16, 2, 8).r(sk, 10, 14, 10, 10).l(sk, 13, 14, 11, 7, 3).l(sk, 17, 13, 17, 5, 3).l(sk, 20, 14, 22, 6, 3).l(sk, 20, 17, 26, 12, 3).l('#c99468', 16, 15, 16, 19).l('#c99468', 19, 15, 19, 19),
  grab_kill: d => d.o(bl, 18, 15, 10, 8).t(bl, 10, 15, 3, 24, 9, 24).t(k, 29, 10, 29, 21, 20, 16).p(w, 27, 12, 27, 19, 24, 14, 24, 18).o(w, 17, 10, 2).p(k, 18, 10).o(or, 28, 16, 1).t(bl, 9, 15, 2, 7, 2, 23).t(nv, 16, 23, 22, 23, 17, 28),
  quick: d => d.t(y, 19, 1, 6, 17, 16, 17).t(y, 13, 29, 26, 13, 15, 13).l(w, 17, 5, 10, 15),
  long: d => d.r(br, 6, 2, 20, 3).r(br, 6, 26, 20, 3).t(w, 8, 5, 24, 5, 16, 16).t(w, 8, 26, 24, 26, 16, 15).t(y, 12, 10, 20, 10, 16, 16).t(y, 9, 26, 23, 26, 16, 21).l(yo, 16, 14, 16, 24),
  close: d => { d.o(yo, 16, 17, 12).o(y, 15, 15, 12).ring(yo, 15, 15, 9, 1); d.a(['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'].flatMap(r => [r, r]), 13, 8, { '#': bd }); },
  first_form: d => d.x('#23252e', 3, 3, 26, 26, dk, k).r('#e8d3a8', 6, 5, 20, 7).l(dk, 8, 7, 22, 7).l(dk, 8, 9, 18, 9).ring(g, 15, 19, 4, 2).r('#0c0d12', 14, 25, 4, 4),
  open_plan: d => d.x('#d8cfae', 4, 3, 24, 19, w, '#8f8666').r('#10131f', 7, 6, 18, 13).l(w, 15, 6, 13, 12).l(w, 13, 12, 18, 14).l(w, 18, 14, 15, 18).l(w, 13, 12, 8, 14).l(w, 18, 14, 24, 10).r('#8f8666', 11, 22, 10, 3).r('#d8cfae', 7, 25, 18, 3),
  facilities: d => d.r(y, 3, 2, 22, 3).r(yo, 3, 5, 3, 24).l(k, 22, 5, 17, 13).o('#3a3d48', 15, 18, 7).o(dk, 13, 16, 2).r(br, 22, 21, 7, 3).r(br, 24, 25, 5, 4).r(re, 21, 25, 3, 4),
  swivel: d => d.ring(bl, 15, 16, 11, 4).cut(15, 3, 13, 9).t(bl, 14, 1, 14, 13, 23, 7).r(dk, 12, 13, 7, 5).r(k, 13, 10, 5, 4).r(k, 15, 18, 1, 3),
  road_show: d => d.r(dk, 11, 4, 9, 2).r(dk, 10, 5, 2, 4).r(dk, 19, 5, 2, 4).x(br, 3, 9, 25, 18, '#d09a5e', bd).r(bd, 7, 9, 2, 18).r(bd, 22, 9, 2, 18).r(gr, 11, 13, 6, 4).r(re, 15, 19, 6, 4).r(k, 7, 27, 3, 2).r(k, 21, 27, 3, 2),
  quiet: d => d.r(br, 2, 20, 27, 3).r(bd, 4, 23, 3, 6).r(bd, 24, 23, 3, 6).o(sk, 11, 16, 4).r('#5a3a22', 7, 12, 8, 3).r(bl, 14, 15, 12, 5).a(['####', '..#.', '.#..', '####'], 17, 8, { '#': k }).a(['####', '..#.', '.#..', '####'], 23, 2, { '#': k }),
  offline: d => d.o(nv, 15, 15, 13).o(bl, 14, 14, 12).r(w, 10, 8, 4, 14).r(w, 17, 8, 4, 14),
  muted: d => d.r(g, 12, 3, 8, 14).o(g, 15, 4, 4, 2).l(dk, 12, 7, 19, 7).l(dk, 12, 10, 19, 10).ring(dk, 15, 14, 8, 2).cut(7, 5, 5, 9).cut(20, 5, 5, 9).r(dk, 15, 22, 2, 4).r(dk, 10, 26, 12, 2).l(re, 5, 4, 26, 27, 3),
  overtime: d => d.o(y, 14, 15, 12).p(w, 27, 6, 25, 11, 28, 20).cut(17, 3, 12, 24).o('#1b2350', 21, 11, 9).p(w, 19, 7, 24, 12, 20, 15, 25, 6),
  friday: d => d.t(pu, 15, 3, 5, 27, 26, 27).l(y, 11, 15, 20, 18, 2).l(y, 8, 21, 23, 25, 2).o(re, 15, 3, 2).p(gr, 4, 8, 5, 8).p(re, 26, 7, 27, 7).p(cy, 7, 13, 25, 14).p(y, 23, 3, 8, 4),
  lucky_miss: d => d.o(re, 13, 17, 11).o(w, 13, 17, 8).o(re, 13, 17, 5).o(w, 13, 17, 2).l(bd, 28, 27, 24, 12, 2).t(gr, 24, 12, 21, 6, 28, 8),
  rare: d => d.x(w, 4, 5, 24, 23, w, g).r(pu, 4, 5, 24, 6).r(dk, 9, 2, 2, 5).r(dk, 21, 2, 2, 5).r(k, 12, 13, 7, 2).r(k, 18, 14, 2, 4).r(k, 15, 18, 3, 3).r(k, 15, 23, 2, 2),
  secret1: d => d.l(br, 19, 19, 27, 27, 3).ring(dk, 12, 12, 9, 3).o(cy, 12, 12, 6).l(w, 9, 10, 12, 7, 2),
  secret_all: d => d.l(br, 23, 2, 13, 17, 2).t(y, 12, 15, 4, 28, 20, 25).l(yo, 11, 18, 8, 26).l(yo, 13, 19, 13, 26).l(re, 10, 16, 16, 19, 2).p(w, 24, 20, 23, 21, 25, 21, 24, 22, 27, 14, 5, 7, 4, 8, 6, 8, 5, 9),
  chairs: d => { chair(d, '#c02a3c', -2); d.o(gr, 24, 8, 5).l(w, 22, 8, 23, 10).l(w, 23, 10, 27, 5); },
  reasons: d => { mail(d, 3, 3, 1, 1); d.x(w, 5, 3, 18, 25, w, g).r(re, 8, 7, 3, 2).r(or, 8, 12, 3, 2).r(y, 8, 17, 3, 2).r(gr, 8, 22, 3, 2).r(dk, 13, 7, 7, 1).r(dk, 13, 12, 7, 1).r(dk, 13, 17, 7, 1).l(br, 23, 21, 27, 26, 2).ring(dk, 21, 18, 5, 2); },
  camdown: d => d.x('#3a3d48', 3, 9, 19, 15, dk, k).t('#565a68', 22, 16, 29, 9, 29, 23).o(nv, 12, 16, 5).l(w, 9, 11, 12, 16).l(w, 12, 16, 8, 20).l(w, 12, 16, 17, 19).l(re, 3, 4, 27, 27, 2),
  recycled: d => d.r(w, 11, 3, 8, 7).r(g, 5, 9, 21, 3).x(g, 7, 12, 17, 17).l(gr, 12, 17, 15, 14, 2).l(gr, 16, 14, 19, 18, 2).l(gr, 19, 21, 17, 24, 2).l(gr, 14, 24, 11, 21, 2),
  reeled: d => d.l(bu, 5, 9, 25, 9, 4).r(bu, 3, 9, 6, 7).r(bu, 23, 9, 6, 7).x(bu, 7, 16, 18, 12, '#c03a50', k).o(w, 16, 21, 4).o(bu, 16, 21, 2).p(k, 14, 19, 18, 19, 14, 24, 18, 24),
  goalposts: d => d.r(w, 4, 6, 2, 22).r(w, 24, 6, 2, 22).r(w, 4, 6, 22, 2).l(g, 8, 9, 8, 26).l(g, 13, 9, 13, 26).l(g, 18, 9, 18, 26).l(g, 6, 13, 23, 13).l(g, 6, 19, 23, 19).r(or, 9, 27, 12, 2).t(or, 20, 23, 20, 30, 27, 28),
  startup: d => d.r(yo, 14, 2, 4, 3).o(y, 15, 11, 7).r(y, 8, 11, 15, 10).r(yo, 5, 21, 21, 3).o(yo, 15, 26, 2).l(w, 11, 8, 11, 17, 2),
  denied: d => d.r(g, 10, 3, 11, 2).r(g, 9, 4, 2, 10).r(g, 20, 4, 2, 10).x(y, 6, 13, 19, 15, w, yo).o(k, 15, 19, 2).r(k, 15, 20, 1, 5),
  resign: d => d.x(g, 3, 4, 26, 20).r(nv, 4, 5, 24, 4).r(re, 23, 5, 4, 3).l(w, 24, 5, 26, 7).l(w, 26, 5, 24, 7).r(w, 7, 12, 14, 1).r(w, 7, 15, 10, 1).x(g, 15, 18, 12, 5).t(w, 20, 18, 20, 29, 27, 25),
  glasses: d => d.x('#cfe6ff', 3, 11, 11, 10, w, '#8fb4dc').x('#cfe6ff', 17, 11, 11, 10, w, '#8fb4dc').r(bd, 2, 10, 13, 2).r(bd, 16, 10, 13, 2).r(bd, 2, 10, 2, 12).r(bd, 13, 10, 2, 12).r(bd, 16, 10, 2, 12).r(bd, 27, 10, 2, 12).r(bd, 2, 20, 13, 2).r(bd, 16, 20, 13, 2).l(w, 6, 18, 10, 13),
  tea: d => d.ring(w, 22, 15, 4, 2).r(w, 6, 11, 16, 9).r(w, 8, 20, 12, 3).r(br, 7, 11, 14, 2).r(bl, 6, 16, 16, 1).r(g, 3, 24, 22, 3).l(g, 10, 4, 10, 8).l(g, 14, 3, 14, 8).l(g, 18, 4, 18, 8),
  sugars: d => d.x(w, 3, 14, 12, 12, w, g).x(w, 16, 14, 12, 12, w, g).r(g, 5, 17, 8, 7).r(g, 18, 17, 8, 7).r(w, 6, 18, 6, 5).r(w, 19, 18, 6, 5).t(re, 9, 5, 22, 5, 15, 12).o(re, 12, 5, 3).o(re, 18, 5, 3),
  late: d => d.ring(dk, 15, 16, 12, 2).o(w, 15, 16, 10).l(k, 15, 16, 15, 9, 2).l(k, 15, 16, 21, 20, 2).p(k, 15, 7, 15, 25, 6, 16, 24, 16).r(re, 20, 3, 8, 5),
  lost_deal: d => d.l(k, 5, 10, 25, 10, 4).r(k, 3, 10, 7, 7).r(k, 22, 10, 7, 7).l(re, 8, 19, 23, 28, 2).l(re, 23, 19, 8, 28, 2),
  own_customer: d => d.x(bl, 7, 3, 17, 20, '#8fb0ff', nv).r(w, 10, 6, 11, 5).r(cy, 10, 13, 11, 7).r(gr, 3, 22, 25, 6).o(gl, 15, 25, 2).r(w, 5, 24, 3, 2).r(w, 23, 24, 3, 2),
  photobomb: d => d.x(w, 5, 3, 21, 26, w, g).r(cy, 7, 5, 17, 16).o(sk, 12, 13, 3).r(bl, 9, 17, 7, 4).o(sk, 19, 11, 4).r(k, 16, 10, 3, 2).r(k, 20, 10, 3, 2).r(bu, 15, 16, 9, 5),
  umbrella: d => d.l(dk, 15, 12, 15, 27).l(dk, 15, 27, 19, 27, 2).t(re, 3, 3, 15, 15, 9, 15).t(bl, 27, 3, 15, 15, 21, 15).t(y, 11, 4, 19, 4, 15, 15).l(k, 3, 3, 15, 15).l(k, 27, 3, 15, 15),
  five_stars: d => { for (const [x, q] of [[8, 9], [22, 9], [15, 15], [7, 22], [23, 22]]) d.t(y, x, q - 5, x - 4, q + 4, x + 4, q + 4).t(y, x - 5, q - 2, x + 5, q - 2, x, q + 3); },
  stayed: d => d.o('#1b2350', 15, 14, 12).o(y, 19, 10, 4).o('#1b2350', 21, 9, 3).p(w, 8, 8, 11, 14, 7, 17, 22, 19).r(k, 5, 22, 21, 6).r(y, 13, 23, 4, 4).r(dk, 5, 22, 21, 1),
  all: d => { d.o(y, 15, 10, 13, 8).cut(1, 12, 29, 8).r(yo, 3, 11, 25, 1); d.l(w, 9, 3, 7, 10).l(w, 15, 2, 15, 10).l(w, 21, 3, 23, 10).l(dk, 3, 12, 14, 22).l(dk, 27, 12, 16, 22).l(dk, 11, 12, 15, 22).l(dk, 20, 12, 16, 22).o(sk, 15, 22, 2).r(bu, 13, 25, 5, 4); },
};
const raw = {}, canv = {}, urls = {};
export function iconCanvas(id, locked) {
  const key = id + (locked ? '-' : ''); if (canv[key]) return canv[key];
  const px = raw[id] ||= draw(I[id] || (d => d.x(g, 5, 5, 22, 22).r(k, 14, 9, 4, 9).r(k, 14, 21, 4, 3)));
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true });      // stays with the processor: reading it doesn't wait for the graphics chip
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = px[j * N + i], at = (a, b) => a >= 0 && b >= 0 && a < N && b < N && px[b * N + a];
    if (v) { x.fillStyle = locked ? (at(i - 1, j) && at(i, j - 1) ? '#2b2f3c' : '#4a5064') : v; x.fillRect(i, j, 1, 1); }
    else if (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) { x.fillStyle = locked ? '#0b0d14' : '#0a0a10'; x.fillRect(i, j, 1, 1); }
    else if (at(i - 2, j - 1) || at(i - 1, j - 2)) { x.fillStyle = 'rgba(0,0,0,.38)'; x.fillRect(i, j, 1, 1); }
  }
  return canv[key] = c;
}
export function iconURL(id, size = 64, locked) {
  if (typeof document === 'undefined') return '';
  const key = id + size + (locked ? '-' : ''); if (urls[key]) return urls[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false; x.drawImage(iconCanvas(id, locked), 0, 0, size, size);
  return urls[key] = c.toDataURL();
}
export const hasIcon = id => !!I[id];
