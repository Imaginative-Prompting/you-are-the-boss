// Hand-drawn (canvas) emoji set for the call: reactions, chat, tiles. No emoji font, no pictures. (s77)
// drawEmoji(ctx, name, x, y, size) centre + size in px · emojiSprite(name, px) cached canvas · EMOJI list · emojiAtlas(THREE)
const TAU = Math.PI * 2;
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const lg = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
const rg = (c, x, y, r0, r1, ...s) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
const el = (c, x, y, rx, ry = rx, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const line = (c, col, w, ...p) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
const arc = (c, col, w, x, y, r, a0, a1) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); };
const DK = '#5b2c0a', YL = ['#fff0a0', '#ffd43c', '#ffb21a', '#ee8a12'];

function ball(c, cols = YL) {
  c.fillStyle = rg(c, -.28, -.38, .05, 1.35, ...cols); el(c, 0, 0, .93); c.fill();
  c.save(); el(c, 0, 0, .93); c.clip();
  c.fillStyle = 'rgba(255,255,255,.34)'; el(c, -.3, -.55, .42, .2, -.5); c.fill();
  c.strokeStyle = 'rgba(190,80,0,.28)'; c.lineWidth = .1; c.beginPath(); c.arc(0, -.06, .98, .25, Math.PI - .25); c.stroke();
  c.restore();
}
const cheeks = c => { c.fillStyle = 'rgba(255,96,64,.32)'; el(c, -.58, .16, .19, .13); c.fill(); el(c, .58, .16, .19, .13); c.fill(); };
function openMouth(c, x, y, w, h) {
  c.save(); c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + .06, x + w, y); c.bezierCurveTo(x + w * .95, y + h * 1.25, x - w * .95, y + h * 1.25, x - w, y); c.closePath();
  c.fillStyle = '#6a1b12'; c.fill(); c.clip();
  c.fillStyle = '#fff'; rr(c, x - w, y - .1, w * 2, .24, .06); c.fill();
  c.fillStyle = '#ff6470'; el(c, x, y + h * .92, w * .56, h * .42); c.fill(); c.restore();
}
function cap(c, x0, y0, x1, y1, w, fill, edge) { c.lineCap = 'round'; c.strokeStyle = edge; c.lineWidth = w + .07; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = fill; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
// open hand, fingers up. spread 0..1
function palm(c, spread = 1, fill = null, edge = '#e58a0c') {
  const f = fill || lg(c, 0, -1, 0, .9, '#ffe27a', '#ffc62e', '#f79c14');
  const F = [[-.36, -.05, -.5 - .1 * spread, -.62], [-.12, -.12, -.16 - .03 * spread, -.84], [.13, -.12, .14 + .06 * spread, -.8], [.35, -.02, .4 + .14 * spread, -.6]];
  F.forEach(p => cap(c, ...p, .23, f, edge));
  cap(c, -.32, .42, -.72 - .1 * spread, .02, .24, f, edge);
  c.fillStyle = f; c.strokeStyle = edge; c.lineWidth = .035; rr(c, -.5, -.16, .98, .98, [.18, .2, .42, .42]); c.fill();
  c.beginPath(); c.moveTo(-.5, .1); c.quadraticCurveTo(-.52, .82, -.05, .82); c.quadraticCurveTo(.5, .82, .48, -.02); c.stroke();
  c.strokeStyle = 'rgba(214,116,0,.55)'; c.lineWidth = .045; c.lineCap = 'round'; c.beginPath(); c.moveTo(-.26, .56); c.quadraticCurveTo(-.05, .3, .3, .28); c.stroke(); c.beginPath(); c.moveTo(-.3, .3); c.quadraticCurveTo(0, .12, .3, .1); c.stroke();
}
const D = {
  like(c) {
    const g = lg(c, 0, -1, 0, .9, '#ffe680', '#ffca33', '#f8a019');
    c.fillStyle = lg(c, -.9, 0, -.5, 0, '#6d72e8', '#4f52b2'); rr(c, -.93, -.08, .4, .9, .09); c.fill();
    c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, -.88, -.03, .09, .8, .05); c.fill();
    c.beginPath(); c.moveTo(-.5, .72); c.lineTo(-.5, 0); c.bezierCurveTo(-.24, -.14, -.12, -.4, -.12, -.72); c.bezierCurveTo(-.12, -1, .26, -1, .27, -.64); c.bezierCurveTo(.27, -.45, .2, -.3, .16, -.2);
    c.lineTo(.68, -.2); c.bezierCurveTo(.96, -.2, .96, .1, .78, .13); c.bezierCurveTo(.98, .18, .94, .42, .74, .42); c.bezierCurveTo(.9, .48, .86, .68, .66, .67); c.bezierCurveTo(.78, .76, .7, .9, .52, .9); c.lineTo(-.1, .9); c.bezierCurveTo(-.3, .9, -.36, .78, -.5, .72); c.closePath();
    c.fillStyle = g; c.fill(); c.strokeStyle = '#df8408'; c.lineWidth = .045; c.stroke();
    [[.36, .13, .78], [.36, .42, .74], [.34, .67, .66]].forEach(([a, y, b]) => line(c, 'rgba(205,110,0,.75)', .05, a, y, b, y));
    line(c, 'rgba(255,255,255,.6)', .09, .02, -.74, 0, -.5);
  },
  heart(c) {
    const p = () => { c.beginPath(); c.moveTo(0, .84); c.bezierCurveTo(-.5, .5, -.95, .12, -.92, -.32); c.bezierCurveTo(-.9, -.86, -.22, -.98, 0, -.46); c.bezierCurveTo(.22, -.98, .9, -.86, .92, -.32); c.bezierCurveTo(.95, .12, .5, .5, 0, .84); c.closePath(); };
    p(); c.fillStyle = rg(c, -.3, -.4, .05, 1.4, '#ff8a8f', '#f8353f', '#d3122c', '#a00a22'); c.fill(); c.save(); p(); c.clip(); c.fillStyle = 'rgba(255,255,255,.5)'; el(c, -.48, -.46, .24, .13, -.7); c.fill(); c.restore();
  },
  clap(c) {
    c.save(); c.translate(-.12, .1); c.rotate(-.42); c.scale(-.78, .78); palm(c, .25, lg(c, 0, -1, 0, .9, '#ffd65a', '#f9b120', '#e58910'), '#c87304'); c.restore();
    c.save(); c.translate(.18, .2); c.rotate(-.2); c.scale(.8, .8); palm(c, .2); c.restore();
    line(c, '#ffd23c', .09, .55, -.78, .66, -.96); line(c, '#ffd23c', .09, .74, -.58, .93, -.66); line(c, '#ffd23c', .09, .26, -.86, .27, -1);
  },
  laugh(c) {
    ball(c); cheeks(c);
    line(c, DK, .1, -.66, -.38, -.34, -.22, -.66, -.06); line(c, DK, .1, .66, -.38, .34, -.22, .66, -.06);
    openMouth(c, 0, .12, .56, .58);
  },
  wow(c) {
    ball(c); c.fillStyle = DK; el(c, -.32, -.16, .13, .19); c.fill(); el(c, .32, -.16, .13, .19); c.fill();
    c.fillStyle = '#fff'; el(c, -.36, -.24, .045); c.fill(); el(c, .28, -.24, .045); c.fill();
    arc(c, DK, .07, -.34, -.32, .23, 3.6, 5.4); arc(c, DK, .07, .34, -.32, .23, 4.0, 5.8);
    c.fillStyle = '#6a1b12'; el(c, 0, .42, .2, .27); c.fill(); c.fillStyle = '#ff6470'; el(c, 0, .56, .12, .1); c.fill();
  },
  sad(c) {
    ball(c); c.fillStyle = DK; el(c, -.32, -.08, .1, .14); c.fill(); el(c, .32, -.08, .1, .14); c.fill(); line(c, DK, .07, -.52, -.3, -.24, -.42); line(c, DK, .07, .52, -.3, .24, -.42);
    arc(c, DK, .09, 0, .72, .3, 3.7, 5.72); c.fillStyle = lg(c, 0, .1, 0, .7, '#bfe9ff', '#3aa0f0'); c.beginPath(); c.moveTo(.4, .08); c.bezierCurveTo(.62, .4, .6, .62, .42, .62); c.bezierCurveTo(.24, .62, .22, .4, .4, .08); c.fill();
  },
  sweat(c) {
    ball(c); cheeks(c); arc(c, DK, .09, -.34, -.12, .16, 3.4, 6.0); arc(c, DK, .09, .34, -.12, .16, 3.4, 6.0); openMouth(c, 0, .16, .5, .46);
    c.fillStyle = lg(c, 0, -.9, 0, -.2, '#d5f1ff', '#3aa0f0'); c.beginPath(); c.moveTo(.66, -.9); c.bezierCurveTo(.96, -.5, .92, -.24, .68, -.24); c.bezierCurveTo(.44, -.24, .44, -.52, .66, -.9); c.fill();
  },
  flat(c) { ball(c); c.fillStyle = DK; el(c, -.32, -.14, .1, .14); c.fill(); el(c, .32, -.14, .1, .14); c.fill(); line(c, DK, .09, -.36, .38, .36, .38); },
  mad(c) { ball(c, ['#ffb08a', '#ff6a3c', '#e8391c', '#b81e0c']); line(c, '#4a1206', .1, -.6, -.42, -.2, -.24); line(c, '#4a1206', .1, .6, -.42, .2, -.24); c.fillStyle = '#4a1206'; el(c, -.32, -.06, .1, .13); c.fill(); el(c, .32, -.06, .1, .13); c.fill(); arc(c, '#4a1206', .09, 0, .68, .3, 3.7, 5.72); },
  salute(c) { ball(c); c.fillStyle = DK; el(c, -.3, -.02, .1, .14); c.fill(); el(c, .3, -.02, .1, .14); c.fill(); line(c, DK, .09, -.26, .46, .26, .46); const f = '#ffd450', e = '#df8408'; cap(c, .9, .1, .1, -.42, .17, f, e); cap(c, .92, -.04, .22, -.54, .15, f, e); },
  skull(c) {
    c.fillStyle = rg(c, -.25, -.4, .05, 1.4, '#fff', '#eceef4', '#bfc3d2'); c.beginPath(); c.arc(0, -.16, .76, 0, TAU); c.fill(); rr(c, -.4, .32, .8, .5, .14); c.fill();
    c.fillStyle = '#2a2b36'; el(c, -.32, -.08, .22, .25); c.fill(); el(c, .32, -.08, .22, .25); c.fill(); c.beginPath(); c.moveTo(0, .16); c.lineTo(-.1, .36); c.lineTo(.1, .36); c.fill();
    line(c, '#8b8fa3', .05, -.16, .56, -.16, .8); line(c, '#8b8fa3', .05, .16, .56, .16, .8); line(c, '#8b8fa3', .05, 0, .56, 0, .8);
  },
  fire(c) {
    c.fillStyle = lg(c, 0, -1, 0, .95, '#ff5a2c', '#ff7a1e', '#ffb01e'); c.beginPath(); c.moveTo(.06, -1); c.bezierCurveTo(.2, -.55, .82, -.3, .74, .3); c.bezierCurveTo(.7, .75, .35, .95, 0, .95); c.bezierCurveTo(-.4, .95, -.76, .7, -.74, .24); c.bezierCurveTo(-.72, -.1, -.5, -.24, -.46, -.5); c.bezierCurveTo(-.3, -.36, -.24, -.24, -.22, -.12); c.bezierCurveTo(-.02, -.36, .1, -.66, .06, -1); c.fill();
    c.fillStyle = lg(c, 0, -.1, 0, .95, '#ffd83c', '#fff3a8'); c.beginPath(); c.moveTo(.06, -.12); c.bezierCurveTo(.1, .16, .46, .24, .42, .56); c.bezierCurveTo(.38, .86, .16, .94, 0, .94); c.bezierCurveTo(-.24, .94, -.42, .8, -.38, .5); c.bezierCurveTo(-.34, .24, .02, .22, .06, -.12); c.fill();
  },
  party(c) {
    c.fillStyle = lg(c, -.9, .9, .3, -.2, '#f0a010', '#ffd84a'); c.beginPath(); c.moveTo(-.92, .92); c.lineTo(-.36, -.34); c.quadraticCurveTo(.12, -.1, .34, .36); c.closePath(); c.fill(); line(c, '#6d72e8', .12, -.66, .32, -.32, .66); line(c, '#6d72e8', .12, -.46, -.1, .1, .46);
    c.fillStyle = '#d67d05'; el(c, 0, .02, .46, .17, .78); c.fill();
    [['#ff4a5c', .1, -.62], ['#36c275', .52, -.7], ['#4aa8ff', .82, -.2], ['#ffd23c', .62, .1], ['#c26bff', .3, -.3], ['#ff8a2c', .86, -.62], ['#36c275', .86, .34]].forEach(([k, x, y], i) => { c.save(); c.translate(x, y); c.rotate(i * 1.1); c.fillStyle = k; rr(c, -.1, -.06, .2, .12, .03); c.fill(); c.restore(); }); arc(c, '#ff4a5c', .07, .1, -.24, .42, 4.9, 6.0); arc(c, '#4aa8ff', .07, .66, -.02, .3, 3.2, 4.8);
  },
  coffee(c) {
    c.strokeStyle = '#e8e8f0'; c.lineWidth = .15; el(c, .56, .22, .24, .26); c.stroke(); c.fillStyle = lg(c, -.7, 0, .6, 0, '#fff', '#eceef6', '#b9bccd'); rr(c, -.7, -.22, 1.24, 1.06, [.06, .06, .34, .34]); c.fill(); c.fillStyle = '#5a3218'; el(c, -.08, -.2, .56, .12); c.fill(); c.fillStyle = '#7b4a26'; el(c, -.12, -.21, .36, .06); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = .08; [-.36, -.06, .24].forEach(x => { c.beginPath(); c.moveTo(x, -.42); c.bezierCurveTo(x + .16, -.58, x - .16, -.74, x, -.92); c.stroke(); });
  },
  eyes(c) { [-.44, .44].forEach(x => { c.fillStyle = rg(c, x - .1, -.2, .05, .9, '#fff', '#f2f3f8', '#c6c9d8'); el(c, x, 0, .4, .56); c.fill(); c.fillStyle = '#3a2413'; el(c, x - .15, .08, .19, .26); c.fill(); c.fillStyle = '#fff'; el(c, x - .2, -.02, .06); c.fill(); }); },
  hand(c) { c.save(); c.translate(.04, .02); palm(c, 1); c.restore(); },
  wave(c) { c.save(); c.rotate(-.4); c.scale(.86, .86); palm(c, .9); c.restore(); arc(c, '#ffd23c', .07, .2, -.2, 1, 5.3, 5.9); arc(c, '#ffd23c', .07, -.1, .2, .98, 2.3, 2.9); },
  clip(c) {
    c.save(); c.rotate(.3); const p = () => { c.beginPath(); c.moveTo(.3, -.3); c.lineTo(.3, .42); c.bezierCurveTo(.3, .98, -.42, .98, -.42, .42); c.lineTo(-.42, -.5); c.bezierCurveTo(-.42, -1.02, .1, -1.02, .1, -.5); c.lineTo(.1, .34); c.bezierCurveTo(.1, .6, -.2, .6, -.2, .34); c.lineTo(-.2, -.32); };
    c.lineCap = 'round'; p(); c.strokeStyle = '#5c6478'; c.lineWidth = .19; c.stroke(); p(); c.strokeStyle = lg(c, -.5, -1, .4, 1, '#f6f8ff', '#aab3c8', '#eef2ff', '#8791a8'); c.lineWidth = .12; c.stroke(); c.restore();
    [[-.3, -.3], [.12, -.22]].forEach(([x, y]) => { c.fillStyle = '#fff'; el(c, x, y, .2, .22); c.fill(); c.strokeStyle = '#333'; c.lineWidth = .03; c.stroke(); c.fillStyle = '#111'; el(c, x + .05, y + .03, .09); c.fill(); }); line(c, '#222', .07, -.52, -.62, -.2, -.6); line(c, '#222', .07, .06, -.54, .32, -.44);
  },
  popcorn(c) {
    [[-.42, -.34], [0, -.5], [.42, -.34], [-.22, -.62], [.24, -.66], [-.56, -.1], [.56, -.1], [0, -.2]].forEach(([x, y]) => { c.fillStyle = rg(c, x - .06, y - .08, .02, .34, '#fffbe6', '#ffeaa0', '#e9bb4c'); el(c, x, y, .24); c.fill(); });
    c.save(); c.beginPath(); c.moveTo(-.72, -.08); c.lineTo(.72, -.08); c.lineTo(.5, .92); c.lineTo(-.5, .92); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.clip(); c.fillStyle = '#e2323c'; [-.72, -.24, .24].forEach((x, i) => { c.beginPath(); c.moveTo(x, -.1); c.lineTo(x + .24, -.1); c.lineTo(x * .7 + .17, .95); c.lineTo(x * .7, .95); c.fill(); }); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-.8, -.1, 1.6, .1); c.restore();
  },
  box(c) {
    c.strokeStyle = '#2f9a55'; c.lineWidth = .09; c.lineCap = 'round'; [[-.4, -.86], [-.1, -.98], [.14, -.72]].forEach(([x, y]) => { c.beginPath(); c.moveTo(-.12, -.1); c.quadraticCurveTo(-.14, y * .6, x, y); c.stroke(); c.fillStyle = '#41b86a'; el(c, x, y, .17, .1, -.5); c.fill(); }); c.fillStyle = '#d8d9e6'; rr(c, .28, -.5, .38, .5, .04); c.fill(); c.fillStyle = '#7fb4e8'; rr(c, .34, -.44, .26, .3, .02); c.fill();
    c.fillStyle = lg(c, 0, -.1, 0, .9, '#d9a066', '#b9783c'); rr(c, -.8, -.12, 1.6, 1.02, .05); c.fill(); c.fillStyle = '#e8b980'; c.beginPath(); c.moveTo(-.8, -.1); c.lineTo(-.98, .2); c.lineTo(-.3, .2); c.lineTo(-.14, -.1); c.fill(); c.beginPath(); c.moveTo(.8, -.1); c.lineTo(.98, .2); c.lineTo(.3, .2); c.lineTo(.14, -.1); c.fill(); c.fillStyle = '#7b4a20'; rr(c, -.18, .44, .36, .12, .06); c.fill();
  },
  fkey(c) {
    c.fillStyle = '#9aa0b4'; rr(c, -.84, -.74, 1.68, 1.64, .26); c.fill(); c.fillStyle = lg(c, 0, -.84, 0, .6, '#fff', '#e6e9f4'); rr(c, -.84, -.86, 1.68, 1.5, .24); c.fill(); c.fillStyle = lg(c, 0, -.7, 0, .5, '#f1f3fb', '#fff'); rr(c, -.66, -.74, 1.32, 1.2, .16); c.fill(); c.fillStyle = '#2b2d3a'; c.fillRect(-.28, -.5, .17, .74); c.fillRect(-.28, -.5, .58, .16); c.fillRect(-.28, -.17, .46, .15);
  },
  chair(c) { c.fillStyle = lg(c, 0, -1, 0, .2, '#5a5e74', '#2c2e3c'); rr(c, -.42, -.96, .84, .96, .2); c.fill(); rr(c, -.56, .06, 1.12, .24, .12); c.fill(); line(c, '#8b90a8', .1, 0, .3, 0, .62); line(c, '#8b90a8', .09, -.54, .78, 0, .6, .54, .78); c.fillStyle = '#1d1e28'; el(c, -.56, .86, .1); c.fill(); el(c, .56, .86, .1); c.fill(); el(c, 0, .88, .1); c.fill(); line(c, '#6d72e8', .05, -.26, -.7, .26, -.7); },
  hundred(c) { c.save(); c.rotate(-.14); c.fillStyle = '#ee2b3b'; c.font = '900 1.02px MeetUI,Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.scale(1, 1.1); c.fillText('100', 0, -.14); c.restore(); line(c, '#ee2b3b', .1, -.7, .56, .7, .48); line(c, '#ee2b3b', .08, -.5, .76, .52, .7); c.restore(); },
  down(c) { c.save(); c.rotate(Math.PI); c.scale(-1, 1); D.like(c); c.restore(); },
};
// names writers might use, and real emoji typed in lines
const ALIAS = { love: 'heart', applause: 'clap', surprised: 'wow', thumbsup: 'like', '+1': 'like', yes: 'like', lol: 'laugh', shock: 'wow', cry: 'sad', angry: 'mad', f: 'fkey', F: 'fkey', cheer: 'party', rip: 'skull', '100': 'hundred', no: 'down', look: 'eyes', '👍': 'like', '❤️': 'heart', '❤': 'heart', '👏': 'clap', '😂': 'laugh', '🤣': 'laugh', '😆': 'laugh', '😮': 'wow', '😱': 'wow', '😢': 'sad', '😭': 'sad', '😅': 'sweat', '😐': 'flat', '😡': 'mad', '🫡': 'salute', '💀': 'skull', '🔥': 'fire', '🎉': 'party', '☕': 'coffee', '👀': 'eyes', '✋': 'hand', '🖐️': 'hand', '👋': 'wave', '📎': 'clip', '🍿': 'popcorn', '📦': 'box', '🪑': 'chair', '💯': 'hundred', '👎': 'down' };
export const EMOJI = Object.keys(D);
export const emojiName = n => D[n] ? n : ALIAS[n] || null;
const cache = new Map();
export function emojiSprite(name, px = 64) {
  const n = emojiName(name) || 'flat', s = px <= 24 ? 24 : px <= 48 ? 48 : px <= 96 ? 96 : 192, k = n + s; let c = cache.get(k); if (c) return c;
  c = cv(s); const x = c.getContext('2d'); x.translate(s / 2, s / 2); x.scale(s * .455, s * .455); x.lineCap = 'round'; D[n](x); cache.set(k, c); return c;
}
export function drawEmoji(ctx, name, x, y, size) { ctx.drawImage(emojiSprite(name, size * (ctx.getTransform().a || 1)), x - size / 2, y - size / 2, size, size); }
export const EMOJI_RE = /(:[a-z0-9+]+:|👍|❤️|❤|👏|😂|🤣|😆|😮|😱|😢|😭|😅|😐|😡|🫡|💀|🔥|🎉|☕|👀|✋|🖐️|👋|📎|🍿|📦|🪑|💯|👎)/u;
// painted again on a canvas that stays with the processor: turning it into a picture for the text doesn't wait for the graphics chip
const inText = n => { const c = cv(48), x = c.getContext('2d', { willReadFrequently: true }); x.translate(24, 24); x.scale(48 * .455, 48 * .455); x.lineCap = 'round'; D[n](x); return c.toDataURL(); };
const imgs = {}, escHTML = s => s.replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
// chat text -> safe HTML with the drawn emoji as small pictures (for DOM bubbles, captions, toasts)
export function emojiHTML(text) { return String(text ?? '').split(EMOJI_RE).map(p => { if (!p) return ''; const e = p[0] === ':' && p.length > 2 ? emojiName(p.slice(1, -1)) : /^[\x00-\x7f]*$/.test(p) ? null : emojiName(p); if (!e) return escHTML(p); imgs[e] ||= inText(e); return `<img alt="" src="${imgs[e]}" style="height:1.2em;vertical-align:-.22em">`; }).join(''); }
// one texture with every emoji (6 columns) for the 3D reactions
export function emojiAtlas(THREE, cell = 128) {
  const cols = 6, rows = Math.ceil(EMOJI.length / cols), c = cv(cols * cell, rows * cell), x = c.getContext('2d');
  EMOJI.forEach((n, i) => { x.save(); x.translate((i % cols + .5) * cell, (Math.floor(i / cols) + .5) * cell); x.scale(cell * .44, cell * .44); x.lineCap = 'round'; D[n](x); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return { texture: t, cols, rows, index: n => Math.max(0, EMOJI.indexOf(emojiName(n) || 'flat')) };
}
