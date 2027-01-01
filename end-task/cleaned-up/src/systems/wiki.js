// THE STAFF WIKI (S93): every soulslike boss has a wiki page. This is yours, and the people you laid off wrote it.
// Nothing in it is made up: the timings, the habits and the "how sure are we" come from core/memory.js, i.e. from what the call has really seen you do.
// So it is also the best coaching page in the game: whatever it is sure about, you can break. G.wiki.open(onClose) · G.wiki.close() · G.wiki.documented() 0..1
import { iconURL } from '../ui/icons.js';
let G, root, onClose, raf = 0, prev = [], was = false;
const CSS = `
#wiki{position:fixed;inset:0;z-index:75;background:#0b0c10;color:#dcd6c8;font:400 17px/1.55 'MeetUI','Segoe UI',system-ui,sans-serif;overflow:auto;pointer-events:auto;opacity:0;transition:opacity .25s}
#wiki::-webkit-scrollbar{width:14px}#wiki::-webkit-scrollbar-track{background:#14151b}#wiki::-webkit-scrollbar-thumb{background:#6b5a34;border:2px solid #14151b}
@supports not selector(::-webkit-scrollbar){#wiki{scrollbar-color:#6b5a34 #14151b}}
#wiki .top .sc{margin-left:auto}#wiki .top .sc+button{margin-left:0}#wiki .top button small{font:600 12px/1 'MeetUI','Segoe UI',sans-serif;opacity:.7;margin-left:10px;letter-spacing:.04em}
#wiki.on{opacity:1}#wiki *{box-sizing:border-box}
#wiki .top{position:sticky;top:0;z-index:3;height:58px;display:flex;align-items:center;gap:26px;padding:0 max(24px,calc(50vw - 700px));background:rgba(14,15,20,.96);border-bottom:1px solid #6b5a34}
#wiki .top b{font:700 22px/1 'Cinzel',serif;color:#e9cf8d;letter-spacing:.06em;white-space:nowrap}#wiki .top span{color:#8f8a7c;font-size:15px;white-space:nowrap}#wiki .top button{margin-left:auto;background:#1b1d25;color:#f1e7cd;border:1px solid #6b5a34;padding:8px 16px;font:600 15px/1 'MeetUI','Segoe UI',sans-serif;cursor:pointer}
#wiki .top button:hover,#wiki .top button:focus{background:#e9cf8d;color:#14120c;outline:none}
#wiki .pg{width:min(1400px,calc(100vw - 48px));margin:0 auto;padding:30px 0 90px;display:grid;grid-template-columns:1fr 372px;gap:44px}
#wiki h1{font:600 46px/1.08 'Cinzel',serif;color:#f4e6c2;margin:0 0 6px;letter-spacing:.02em}#wiki .di{font:italic 600 21px/1.35 'Cormorant',serif;color:#b9ae92;margin:0 0 20px;padding-bottom:16px;border-bottom:1px solid #2f2b22}
#wiki h2{font:600 26px/1 'Cinzel',serif;color:#e9cf8d;margin:36px 0 12px;padding-bottom:9px;border-bottom:1px solid #3a3325}
#wiki .wn{display:flex;gap:16px;align-items:center;background:#1c1710;border-left:4px solid #e9a93a;padding:13px 18px;margin:0 0 16px}#wiki .wn img{width:36px;height:36px;image-rendering:pixelated}
#wiki .in{background:#14151b;border:1px solid #6b5a34;align-self:start}#wiki .in h3{font:700 20px/1.25 'Cinzel',serif;color:#14120c;background:#e9cf8d;margin:0;padding:10px 14px;text-align:center}
#wiki .in canvas{display:block;width:100%;height:auto}#wiki .in dl{margin:0;display:grid;grid-template-columns:128px 1fr}#wiki .in dt,#wiki .in dd{margin:0;padding:9px 14px;border-top:1px solid #2a2720;font-size:16px;line-height:1.35}#wiki .in dt{color:#e9cf8d;font-weight:600}
#wiki .mv{display:grid;grid-template-columns:58px 1fr 190px;gap:16px;align-items:center;padding:12px 10px;border-bottom:1px solid #23211c}#wiki .mv:nth-child(odd){background:#101116}
#wiki .mv img{width:52px;height:52px;image-rendering:pixelated;background:#1b1d25;border:1px solid #6b5a34;padding:5px}#wiki .mv.no img{filter:brightness(0) opacity(.55)}#wiki .mv b{font:600 19px/1.2 'Cinzel',serif;color:#f4e6c2;display:block}#wiki .mv.no b{color:#7f7969}
#wiki .mv .tm{text-align:right;font:400 25px/1 'VT323',monospace;color:#ffd98a}#wiki .mv .br{height:7px;background:#26272e;margin-top:8px}#wiki .mv .br i{display:block;height:100%;background:linear-gradient(90deg,#b8862f,#ff5a3a)}#wiki .mv .sm{font:400 18px/1 'VT323',monospace;color:#9a937f;margin-top:5px}
#wiki .cm{display:grid;grid-template-columns:44px 1fr;gap:14px;padding:13px 0;border-bottom:1px solid #23211c}#wiki .cm .av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:15px;color:#fff}#wiki .cm.gone{opacity:.62}#wiki .cm em{font-style:normal;color:#e9cf8d;font-weight:600}#wiki .cm small{color:#87816f;margin-left:9px}
#wiki .big{font:700 58px/1 'Cinzel',serif;color:#ff7a4a}#wiki .big.lo{color:#8ddc8a}#wiki .row{display:flex;gap:24px;align-items:center;margin:6px 0 14px}#wiki .row p{margin:0;max-width:640px}
`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const book = () => (G.memory?.shared || G.memory)?.book || {};
const fam = n => 1 - Math.exp(-(n || 0) / 2.2);
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const one = (id, a) => a[hash(id) % a.length];

function note(id, p) {
  const t = (p.tapN > .3 && p.hold < .5 ? p.tap : p.t).toFixed(2), op = p.open > 1.1 ? ` Then hit him: he sits there for ${p.open.toFixed(1)} s.` : '';
  if (fam(p.n) < .3) return one(id, ['Seen once. The person who saw it is no longer with the company.', 'Somebody said it comes from the left. Somebody else said it does not.', 'We have one screenshot and it is mostly carpet.']);
  if (p.hold > .62) return one(id, ['He ALWAYS holds this one. Do not roll at the windup. Wait for his hand.', 'It is late. It is always late. Count to two, then move.']) + op;
  if (p.hold > .22) return one(id, ['Sometimes he holds it, sometimes he does not. Nobody knows. Bring coffee.', 'Two different timings. We hate this one. Do not guess: watch.', 'DO NOT TRUST THE TIMING. It was right until Thursday.']) + op;
  if (fam(p.n) > .8) return one(id, [`Roll at ${t} s. He has never once changed it.`, `Same as every quarter: ${t} s, then nothing. Free damage.`, `You can do this one with your eyes closed. ${t} s.`]) + op;
  return one(id, [`Roll at about ${t} s.`, `Lands after roughly ${t} s. Needs more data. Please keep dying.`]) + op;
}
function documented() { const b = book(), L = (G.attacks?.[1] || []).concat(G.attacks?.[2] || []); let s = 0, w = 0; for (const a of L) { const p = b[a.id]; if (!p || p.n < .1) continue; const k = fam(p.n) * (1 - .75 * (4 * p.hold * (1 - p.hold))), u = Math.min(p.n, 6); s += k * u; w += u; } return w ? s / w : 0; }

function portrait(cv) { // his official photo, 64 x 48 pixels, because that was enough
  const c = cv.getContext('2d'), p = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); }; c.clearRect(0, 0, 64, 48);
  p(0, 0, 64, 48, '#20304e'); for (let i = 0; i < 6; i++) p(3 + i * 11, 4, 8, 22, i & 1 ? '#2d4470' : '#35507f'); p(0, 26, 64, 2, '#162138');
  p(12, 36, 40, 12, '#7a1f2b'); p(16, 33, 32, 6, '#7a1f2b'); p(27, 33, 10, 12, '#fff'); p(30, 35, 4, 12, '#22356e'); p(29, 34, 6, 3, '#2b4490'); p(27, 29, 10, 6, '#d9a886');
  p(21, 10, 22, 21, '#ecc3a0'); p(19, 17, 2, 6, '#ecc3a0'); p(43, 17, 2, 6, '#ecc3a0'); p(19, 6, 26, 7, '#a9804a'); p(22, 4, 20, 4, '#bb9156'); p(19, 11, 5, 5, '#a9804a'); p(40, 11, 5, 5, '#a9804a'); p(24, 12, 10, 2, '#bb9156');
  for (const x of [22, 33]) { p(x, 16, 9, 8, '#2a1d14'); p(x + 1, 17, 7, 6, '#bfe0ff'); p(x + 1, 17, 3, 2, '#fff'); p(x + 4, 19, 2, 2, '#20304e'); } p(31, 18, 2, 1, '#2a1d14'); p(31, 22, 2, 3, '#d9a886'); p(27, 27, 10, 1, '#a5654f'); p(28, 28, 8, 1, '#fff');
}
const COL = ['#c4314b', '#13805f', '#b4530e', '#2f6fd8', '#a4378b', '#5b7a1a', '#6b5bd6', '#0f7f8a'];
function comments(gone) {
  const S = G.save || {}, L = G.employees.filter(e => !e.guest), out = [], b = book(), top = Object.entries(b).sort((x, y) => y[1].n - x[1].n)[0], nm = id => (G.attackById?.(id)?.name || id);
  const T = [
    e => `First try. Not even close. ${S.losses ? 'Somebody did it though, so it is possible.' : 'Is this even beatable?'}`,
    e => top ? `He does ${nm(top[0])} because it worked once. ${Math.max(2, Math.round(top[1].n))} times. I counted.` : 'He has not done anything yet. That is how it starts.',
    e => 'Unpopular opinion: the first form is harder. In the second one at least he says hi.',
    e => 'Can confirm: he cannot dodge. He can also not listen.',
    e => 'Tip: when he rolls away, he is not running. He is getting a run-up.',
    e => 'Do not drink coffee where he can see you. I repeat: he can see you.',
    e => 'Skill issue.',
    e => documented() > .6 ? 'Honestly he is an open book at this point.' : 'Half of this page is wrong. I think he reads it.',
    e => S.wins ? `He has cleared the floor ${S.wins}x. Who is still editing this?` : 'If you win: the chair squeaks. Somebody look at that please.',
  ];
  L.slice(0, 9).forEach((e, i) => { const lost = !!S.deaths?.[e.id] || !!S.lostTo?.[e.id], n = (S.beaten?.[e.id] || 0); out.push(`<div class="cm${n ? ' gone' : ''}"><div class="av" style="background:${COL[i % COL.length]}">${esc(String(e.name).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</div><div><em>${esc(e.name)}</em><small>${n ? `account deactivated (${n}x)` : lost ? 'beat this boss' : esc(e.title || '')}</small><br>${esc(T[i % T.length](e))}</div></div>`); });
  return out.join('');
}
function render() {
  const S = G.save || {}, b = book(), d = documented(), pc = Math.round(d * 100), last = S.lastWinnerName, tot = (S.runs || 0);
  const row = a => { const p = b[a.id], k = p ? fam(p.n) : 0; if (!p || k < .08) return `<div class="mv no"><img src="${iconURL(a.icon || a.id, a.phase)}"><div><b>???</b>Nobody has described this one yet.</div><div class="tm">?.?? s</div></div>`;
    return `<div class="mv"><img src="${iconURL(a.icon || a.id, a.phase)}"><div><b>${esc(String(a.name).toUpperCase())}</b>${esc(note(a.id, p))}</div><div><div class="tm">${p.hold > .3 && p.hold < .7 ? '~' : ''}${(p.tapN > .3 && p.hold < .5 ? p.tap : p.t).toFixed(2)} s</div><div class="br"><i style="width:${Math.round(k * 100)}%"></i></div><div class="sm">${k > .8 ? 'everybody knows' : k > .5 ? 'well known' : 'unconfirmed'} · seen ${Math.max(1, Math.round(p.n))}x</div></div></div>`; };
  const A = [...(G.attacks?.[1] || [])].sort((x, y) => (b[y.id]?.n || 0) - (b[x.id]?.n || 0)), B = [...(G.attacks?.[2] || [])].sort((x, y) => (b[y.id]?.n || 0) - (b[x.id]?.n || 0)), p2 = !!(S.seen?.transform || B.some(a => b[a.id]));
  const pad = (G.menu?.nav?.open ? G.menu.nav.device : G.input?.device) === 'pad'; // the keys of whatever opened this page
  root.innerHTML = `<div class="top"><b>STAFF WIKI</b><span>Bosses &rsaquo; Main Story &rsaquo; Top Floor</span><span class="sc">${pad ? 'Stick' : '&uarr; &darr; or wheel'} to read on</span><button data-ui>Back<small>${pad ? 'B' : 'BACKSPACE'}</small></button></div><div class="pg"><div>
  <h1>Will Portcullis, Lord of Panes</h1><p class="di">This article is about the boss. For the company, see PANEFUL. For the feeling, see Monday.</p>
  <div class="wn"><img src="${iconURL('warn')}"><div><b>This page is written by the people you laid off,</b> from what they saw you do on the call. What it is sure about, they will dodge. So make it wrong: hold a blow, change the order, do the thing you never do.</div></div>
  <h2>How well documented is he?</h2><div class="row"><div class="big${pc < 45 ? ' lo' : ''}">${pc}%</div><p>${pc < 5 ? 'Nothing here yet. Play, and they will write about you.' : pc < 30 ? 'Mostly rumours. They are guessing, and guessing gets people hit.' : pc < 60 ? 'They know your favourites. Mix the timing and they are lost again.' : 'They could do your job. They know when you swing before you do. Time to restructure.'}</p></div>
  <h2>Moves, first form</h2>${A.map(row).join('')}
  <h2>Moves, second form</h2>${p2 ? B.map(row).join('') : '<p><i>Section missing. There is supposedly a second form. Everybody who has seen it writes in capital letters.</i></p>'}
  <h2>Comments</h2>${comments()}</div>
  <div class="in"><h3>Will Portcullis</h3><canvas width="64" height="48" style="image-rendering:pixelated"></canvas><dl><dt>Location</dt><dd>Top floor, behind the desk</dd><dt>Health</dt><dd>1,000. Every single time.</dd><dt>Drops</dt><dd>Severance (0%)<br>Executive Chair (1)</dd><dt>Weak to</dt><dd>${pc > 60 ? 'People who read this page' : 'Patience'}</dd><dt>Resists</dt><dd>Feedback</dd><dt>Can dodge</dt><dd>No. Blame, yes.</dd><dt>Attempts</dt><dd>${tot} round${tot === 1 ? '' : 's'} of layoffs</dd><dt>Beaten</dt><dd>${S.losses || 0}x${last ? `, last by ${esc(last)}` : ''}</dd><dt>Cleared</dt><dd>${S.wins || 0}x</dd><dt>Last edit</dt><dd>${last ? esc(last) : 'Anonymous'}: &ldquo;he did it again&rdquo;</dd></dl></div></div>`;
  portrait(root.querySelector('canvas')); root.querySelector('button').onclick = close;
}
function key(e) { if (!root) return; const k = e.key; if (k === 'Escape' || k === 'Backspace' || k === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); } else { const v = { ArrowDown: 160, s: 160, S: 160, ArrowUp: -160, w: -160, W: -160, PageDown: 700, ' ': 700, PageUp: -700 }[k]; if (v) { e.preventDefault(); e.stopImmediatePropagation(); root.scrollBy({ top: v, behavior: 'smooth' }); } } }
function pads() { if (!root) return; raf = requestAnimationFrame(pads); const p = [...(navigator.getGamepads?.() || [])].find(x => x && x.connected); if (!p) return; const y = Math.abs(p.axes[1]) > .25 ? p.axes[1] : Math.abs(p.axes[3] || 0) > .25 ? p.axes[3] : p.buttons[13]?.pressed ? 1 : p.buttons[12]?.pressed ? -1 : 0; if (y) root.scrollTop += y * 24; const b = !!p.buttons[1]?.pressed; if (b && prev[1] === false) close(); prev[1] = b; }
function open(cb) { if (root) return; onClose = cb; if (!document.getElementById('wikicss')) { const s = document.createElement('style'); s.id = 'wikicss'; s.textContent = CSS; document.head.appendChild(s); }
  root = document.createElement('div'); root.id = 'wiki'; root.setAttribute('data-ui', ''); document.body.appendChild(root); render(); void root.offsetWidth; root.classList.add('on'); prev = [0, true]; addEventListener('keydown', key, true); pads(); if (G.input) { was = G.input.blocked; G.input.blocked = true; } G.sfx?.('ui_open', { vol: .6 }); G.bus.emit('wiki', { documented: documented() }); }
function close() { if (!root) return; const r = root; root = null; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); r.classList.remove('on'); setTimeout(() => r.remove(), 260); if (G.input) G.input.blocked = was; G.sfx?.('ui_close', { vol: .6 }); const f = onClose; onClose = null; try { f?.(); } catch (e) { G.err?.('wiki close', e); } }

export default { id: 'wiki', order: 86, init(g) { G = g; G.wiki = { open, close, documented, get isOpen() { return !!root; } };
  if (G.q?.wiki) setTimeout(() => open(), 400);
  let n = 0; G.bus.on('lesson', () => n++); G.bus.on('run', () => { n = 0; });
  G.bus.on('bossDead', () => { if (n > 2 && !G.practice) { const k = n; n = 0; setTimeout(() => G.hud?.toast?.({ title: 'Staff Wiki', text: `The page "Will Portcullis" was edited ${k} times during your run. You are ${Math.round(documented() * 100)}% documented.`, icon: 'info', sec: 5 }), 1500); } });
} };
