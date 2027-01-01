// S79. Every state of the call that isn't the call: before you join, the lobby, removed, alone, and what comes after.
// createEnd(G) -> {update, removed, alone, recap, prejoin, fakeWin, pop, close, stats}
import './font.js';
import { CSS } from './endcss.js';
import { dock, undock, follow } from './dock.js';

const el = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent?.appendChild(e); return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const P = (d, vb = 24) => `<svg viewBox="0 0 ${vb} ${vb}">${d}</svg>`;
export const ICON = {
  app: `<svg class="app" viewBox="0 0 20 20"><rect x="1" y="1" width="18" height="18" rx="4" fill="#5b5fc7"/><rect x="4.6" y="4.6" width="10.8" height="10.8" rx="1" fill="none" stroke="#fff" stroke-width="1.5"/><path d="M10 4.6v10.8M4.6 10h10.8" stroke="#fff" stroke-width="1.3"/><path d="M10.6 10.6l2 1.4-.6 1.2 1.7 1.4" stroke="#c9cbff" stroke-width=".9" fill="none"/></svg>`,
  shield: P('<path d="M12 3c2.4 2 5 2.7 8 2.8v6c0 4.6-3 7.7-8 9.4-5-1.7-8-4.8-8-9.4v-6C7 5.700 9.600 5 12 3z"/>'),
  chat: P('<path d="M12 3.500a8.500 8.500 0 1 1-4.100 15.950L3.500 20.500l1.050-4.300A8.500 8.500 0 0 1 12 3.500z"/><path d="M8.500 10.300h7M8.500 13.700h4.500"/>'),
  people: P('<circle cx="12" cy="7.800" r="4"/><path d="M5 14.800h14v1.400c0 3-3 4.800-7 4.800s-7-1.800-7-4.800z"/>'),
  hand: P('<path d="M7.500 12.500V6.200a1.300 1.300 0 0 1 2.600 0v4.600-6a1.300 1.300 0 0 1 2.600 0v6-5a1.300 1.300 0 0 1 2.600 0v7l1.500-1.800c.7-.8 2.200-.6 2.400.6-1.300 5-3 9.400-7.200 9.400-3.500 0-4.500-2.500-4.500-5.500z"/>'),
  react: P('<circle cx="12" cy="12" r="8.700"/><path d="M8.400 14.200c1.800 2.600 5.400 2.600 7.200 0"/><path d="M9.200 9.600v.2M14.800 9.600v.2" stroke-width="2.300"/>'),
  view: P('<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/><path d="M12 3.500v17M3.500 12h17"/>'),
  more: P('<path d="M5.500 12h.1M12 12h.1M18.500 12h.1" stroke-width="2.800"/>'),
  cam: P('<rect x="2.500" y="6" width="13" height="12" rx="2.500" fill="currentColor"/><path d="M17 10.500l4.500-3v9l-4.500-3z" fill="currentColor"/>'),
  mic: P('<rect x="8.500" y="2.800" width="7" height="12" rx="3.500" fill="currentColor"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>'),
  micoff: P('<rect x="8.500" y="2.800" width="7" height="12" rx="3.500"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M3.500 3.500l17 17"/>'),
  share: P('<rect x="2.500" y="4.500" width="19" height="15" rx="2.500" fill="currentColor"/><path d="M12 16V8.500M8.800 11.500L12 8.300l3.200 3.200" stroke="#1f1f1f"/>'),
  leave: P('<path d="M12 8.500c4 0 7.500 1 9.200 2.900.8.900.8 2.200.5 3.300-.2.800-.9 1.200-1.700 1l-2.700-.6c-.7-.2-1.200-.7-1.300-1.400l-.3-1.700c-2.400-.8-5-.8-7.400 0L8 13.700c-.1.700-.6 1.200-1.300 1.400l-2.700.6c-.8.200-1.500-.2-1.700-1-.3-1.100-.3-2.400.5-3.300C4.500 9.500 8 8.500 12 8.500z"/>'),
  coach: P('<path d="M4 18.500V5.500h16v9H9z"/><path d="M8 9h8M8 11.700h5"/>'),
  repeat: P('<path d="M17 3.500l3 3-3 3M4 11V9.500a3 3 0 0 1 3-3h13M7 20.500l-3-3 3-3M20 13v1.500a3 3 0 0 1-3 3H4"/>'),
  clock: P('<circle cx="12" cy="12" r="8.700"/><path d="M12 7v5.300l3.500 2"/>'),
  plus: P('<circle cx="12" cy="12" r="8.700"/><path d="M12 8v8M8 12h8"/>'),
  bolt: P('<path d="M13 3L5.500 13.500H11l-1 7.500L18.500 10H13z"/>'),
  bulb: P('<path d="M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 1 3.600 10.800c-.6.500-.6 1.200-.6 1.700H9c0-.5 0-1.200-.6-1.700A6 6 0 0 1 12 3.500z"/>'),
  sound: P('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>'),
  phone: P('<path d="M7 3.500l2.500 5-2 2c1 2.500 3.500 5 6 6l2-2 5 2.500c0 2.500-1.500 3.500-3.500 3.500C10 20.500 3.500 14 3.500 7 3.500 5 4.500 3.500 7 3.500z"/>'),
  none: P('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'),
  star: P('<path d="M12 3.200l2.700 5.600 6.100.9-4.400 4.300 1 6.100-5.400-2.900-5.400 2.900 1-6.100L3.200 9.700l6.100-.9z"/>'),
  x: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#c4314b"/><path d="M5.500 5.500l5 5M10.500 5.500l-5 5" stroke="#fff" stroke-width="1.500"/></svg>',
  crown: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7" fill="#7f85f5"/><path d="M4.800 10.800h6.400l.6-4.600-2.100 1.600L8 5.200 6.300 7.800 4.200 6.200z" fill="#fff"/></svg>',
};
const WB = `<div class="wb"><i><svg viewBox="0 0 12 12"><path d="M1 6h10"/></svg></i><i><svg viewBox="0 0 12 12"><rect x="1.500" y="1.500" width="9" height="9" rx="1"/></svg></i><i><svg viewBox="0 0 12 12"><path d="M1 1l10 10M11 1L1 11"/></svg></i></div>`;
const TITLES = ['Quick Update', 'Quick Update (rescheduled)', 'Quick Update v2', 'Quick Update FINAL', 'Quick Update FINAL_final', 'Quick Update FINAL_final (2)', 'Quick Update - USE THIS ONE', 'Quick Update (please attend)', 'RE: RE: FWD: Quick Update', 'Quick Update, 10th attempt', 'Not So Quick Update', 'Quick Update (recurring, daily, no end date)'];
export const meetingTitle = n => TITLES[Math.min(Math.max(1, n || 1), TITLES.length) - 1];
const COLORS = ['#8e562e', '#13615b', '#5c2e91', '#94283c', '#2d5e8c', '#6b6b1f', '#7a3e6d', '#2f6b34', '#8a4a1c', '#3d4c9b', '#7b2f2f', '#256a72', '#5e5540', '#4b3a8c'];
const mmss = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const years = y => y == null ? '' : y >= 1 ? `${Math.round(y)} year${Math.round(y) === 1 ? '' : 's'}` : y >= .08 ? `${Math.round(y * 12)} month${Math.round(y * 12) === 1 ? '' : 's'}` : 'first week';
const cap = s => s === s.toUpperCase() && s.length > 3 ? s.toLowerCase().replace(/(^|[\s\-('])([a-z])/g, (m, a, b) => a + b.toUpperCase()) : s;
const first = n => { const p = cap(String(n || 'They')).split(' '); return /^(the|a)$/i.test(p[0]) ? p.join(' ') : p[0]; };

// from the second loss to the same person on, the speaker coach tells what is in their file. Before that you find it out yourself.
const FILE = {
  intern: 'Rolls at everything, including nothing. After the third one he is out of breath.',
  sales: 'Always takes one more hit than there is room for. Leave him a gap, and be back early. And never let him finish a call.',
  rhonda: 'She always comes round the same way, into your back. Be facing it when she gets there.',
  helpdesk: 'Turns himself off and on again far too early, right in front of you. And if you are on his cord: spin.',
  hr: 'Nothing gets through the handbook. The floor goes underneath it. Or hold the swing until she looks out.',
  marketing: 'Counts down out loud before every launch. Nobody has ever interrupted him on two.',
  accountant: 'She counts your swings and steps in after the last one. Be one more than last time.',
  copyroom: 'Small hits do not stop her. Count her paper instead: after the last sheet it jams.',
  legal: 'Objects to everything that arrives on time. Be late. Or be the floor.',
  sysadmin: 'She restores from the backup. It is the box with the tape reels. Boxes break.',
  remote: 'The bars over the tablet are honest. "Reconnecting..." is not.',
  assistant: 'She has you in the calendar, to the minute. Be late. There are only seven slots.',
  nightguard: 'He does his rounds, always clockwise, for forty years. Be there first.',
  board: 'Slow, heavy, announces everything. You know the type. Get out from under it, then go for the seats.',
  consultant: 'Every finished slide is an invoice. Do not let them finish.',
  quiet: 'Does what the contract says until five. So can you.',
  replacement: 'It remembers your last three attacks and nothing else. Change the subject.',
  contractor: 'Keep off the soap, or use it. They have never seen what you do right after a big hit.',
  kevin_again: 'Whatever got him once does not get him again. Do something else each time.',
};

export function createEnd(G) {
  if (typeof document === 'undefined') return { update() {}, stats: {} };
  if (G.endscreens?.root) return G.endscreens; // the meeting and the system both ask for it
  el('style', '', CSS, document.head);
  const ui = document.getElementById('ui') || document.body;
  const root = el('div', '', null, ui); root.id = 'callfull';
  const pops = el('div', 'pops', null, root);
  let W = 1920, scale = 1;
  const fit = () => { scale = Math.min(innerHeight / 1080, innerWidth / 1440); W = innerWidth / scale; root.style.width = W + 'px'; root.style.height = innerHeight / scale + 'px'; root.style.transform = `scale(${scale})`; };
  fit(); addEventListener('resize', fit);
  const asp = () => innerWidth / innerHeight;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const CHIME = { ui_knock: ['ui_hand', { vol: 1, rate: 1.06 }], ui_removed: ['ui_leave', { vol: 1, rate: .74 }] };
  const snd = (n, o) => { try { const c = CHIME[n]; c ? G.sfx(c[0], { ...c[1], ...o }) : G.sfx(n, o); } catch (e) {} };
  const glyph = (key, pad) => (G.input?.device === 'pad' || G.input?.device === 'gamepad') ? pad : key;

  // ---------------------------------------------------------------- what happened in this run, from what everybody can see
  const S = { fights: [], cur: null, used: {}, last: null, title: meetingTitle(G.save?.runs), t0: 0 };
  const idOf = a => typeof a === 'string' ? a : a?.id || a?.atk?.id || null;
  const nameOf = id => { const a = G.attackById?.(id); return a?.name || id; };
  const on = (n, f) => G.bus.on(n, d => { try { f(d || {}); } catch (e) { G.err?.('endscreens:' + n, e); } });
  on('run', () => { left = 0; S.fights = []; S.cur = null; S.t0 = G.t; S.title = meetingTitle(G.save?.runs); });
  on('empEnter', ({ emp, index }) => {
    const d = emp?.def || {};
    S.cur = { id: d.id, def: d, name: cap(d.name || 'Somebody'), title: d.title || '', years: d.years, index, t0: G.t, t1: 0, atk: {}, hits: {}, out: 0, in: 0, moves: {}, heals: 0, dodges: 0, perfect: 0, exh: 0, exhHit: 0, late: 0, miss: 0, land: 0, hurt: 0, phase: 1, result: null };
    S.fights.push(S.cur); S.last = null;
  });
  on('attack', d => { const c = S.cur, id = idOf(d); if (!c || !id) return; c.atk[id] = (c.atk[id] || 0) + 1; });
  on('hit', d => { const c = S.cur, id = idOf(d.atk); if (!c) return; c.land++; c.out += d.dmg || 0; if (id) c.hits[id] = (c.hits[id] || 0) + 1; if (d.emp?.exhausted || (d.emp?.stamina != null && d.emp.stamina <= 2)) c.exhHit++; S.last = { t: G.t, k: 'hit' }; });
  on('miss', () => { const c = S.cur; if (!c) return; c.miss++; S.last = { t: G.t, k: 'miss' }; });
  on('dodge', d => { const c = S.cur; if (!c) return; c.dodges++; if (d.perfect) c.perfect++; if (S.last?.k !== 'hit' || G.t - S.last.t > .6) S.last = { t: G.t, k: 'miss' }; });
  on('bossHurt', d => { const c = S.cur; if (!c) return; const m = d.move?.name || d.move?.id || (typeof d.move === 'string' ? d.move : null); c.hurt++; c.in += d.dmg || 0; if (m) c.moves[m] = (c.moves[m] || 0) + (d.dmg || 0); if (S.last?.k === 'miss' && G.t - S.last.t < 2.4) c.late += d.dmg || 0; });
  on('heal', () => { if (S.cur) S.cur.heals++; });
  on('exhausted', () => { if (S.cur) S.cur.exh++; });
  on('phase', d => { if (S.cur && d.n === 2) S.cur.phase = 2; });
  on('empDead', d => { if (S.cur) { S.cur.result = 'gone'; S.cur.t1 = G.t; } });
  on('bossDead', d => { if (S.cur) { S.cur.result = 'won'; S.cur.t1 = G.t; S.cur.left = d.emp ? Math.max(1, Math.round(100 * (d.emp.hp || 0) / (d.emp.maxHp || d.emp.def?.hp || 100))) : null; } });

  // dry, true, and about THIS fight: at most n lines, most useful first
  function coach(c, n = 2) {
    if (!c) return [];
    const L = [], who = first(c.name), uses = Object.entries(c.atk).sort((a, b) => b[1] - a[1]), total = uses.reduce((s, u) => s + u[1], 0);
    const hint = c.def.coach || ((G.save?.lostTo?.[c.id] || 0) > 1 ? FILE[c.id] : null);
    if (hint) L.push([5, 'bulb', `About ${who}. It is in the file.`, hint]);
    if (total >= 6 && uses[0][1] / total > .38) L.push([4 + uses[0][1] / total, 'repeat', `You said "${nameOf(uses[0][0])}" ${uses[0][1]} times.`, `It landed ${c.hits[uses[0][0]] || 0} times. ${who} takes notes. Say something else.`]);
    if (c.in > 0 && c.late / c.in > .4) L.push([4.2 + c.late / c.in, 'clock', `${Math.round(100 * c.late / c.in)}% of the damage came right after you missed.`, 'Follow a big swing with something quick, or start one that comes back round.']);
    if (c.heals > 0) L.push([3 + c.heals * .5, 'plus', `${who} healed ${c.heals} time${c.heals > 1 ? 's' : ''}. In front of you.`, 'They always run away to do it. That is what long range is for.']);
    if (c.exh > 0 && c.exhHit === 0) L.push([4.4, 'bolt', `Out of breath ${c.exh} time${c.exh > 1 ? 's' : ''}. You took none of them.`, 'Empty green bar means no roll. That is the moment for the slow, expensive one.']);
    const mv = Object.entries(c.moves).sort((a, b) => b[1] - a[1])[0];
    if (mv && c.in > 0 && mv[1] / c.in > .45) L.push([3.6, 'hand', `${Math.round(100 * mv[1] / c.in)}% of the damage was one and the same move.`, `${/[A-Z]/.test(mv[0]) ? `"${mv[0]}". ` : ''}You could expect it by now. They do.`]);
    if (c.miss + c.dodges > 5 && c.land / Math.max(1, c.land + c.miss + c.dodges) < .25) L.push([3.4, 'clock', 'They roll on the beat they know.', 'Hold the button and the swing comes late. They have already rolled.']);
    if (!L.length) L.push([1, 'bulb', 'That was over quickly.', 'Keep something between you: an attack that stays on the floor buys you time.']);
    return L.sort((a, b) => b[0] - a[0]).slice(0, n);
  }
  // S100's minutes of the fight come first (they know which attack was read), mine fill up
  function lines(c, n) {
    let L = []; try { const r = G.recap?.(3); L = (r?.rows || []).map(x => [9, x.kind === 'good' ? 'react' : 'clock', x.text, x.tip || '']); } catch (e) { G.err?.('recap', e); }
    const tired = x => /out of breath/i.test(x[2]), mine = coach(c, 4).filter(m => !(tired(m) && L.some(tired)));      // both count that, not quite the same way: never two opinions about it
    const hint = mine.find(m => m[2].startsWith('About ')); if (hint) L.splice(1, 0, hint);
    for (const m of mine) if (L.length < n && !L.includes(m)) L.push(m);
    return L.slice(0, n).sort((a, b) => (a[1] === 'react') - (b[1] === 'react'));      // why it went wrong comes first, what went well after it
  }
  const insHTML = l => l.map(([, i, h, b]) => `<div class="ins">${ICON[i] || ICON.bulb}<div><b>${esc(h)}</b><p>${esc(b)}</p></div></div>`).join('');

  // ---------------------------------------------------------------- pieces
  const initials = n => { const p = String(n || '?').replace(/["'().]/g, '').split(/\s+/); return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
  const color = d => COLORS[Math.abs([...String(d?.id || d?.name || 'x')].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)) % COLORS.length];
  function avatar(d, badge) {
    const a = el('div', 'av', esc(initials(d?.name))); a.style.background = color(d);
    try { const c = G.tiles?.photo?.(d.id); if (c && c.width) { const k = document.createElement('canvas'); k.width = k.height = 128; k.getContext('2d').drawImage(c, 0, 0, 128, 128); a.appendChild(k); } } catch (e) {}
    if (badge) a.insertAdjacentHTML('beforeend', `<i>${badge}</i>`);
    return a;
  }
  const chrome = (time, off) => `<div class="bar">${ICON.app}<span>${esc(S.title)}</span>${WB}</div>
    <div class="tools"><div class="clock">${ICON.shield}<span class="clk">${time}</span></div><div class="r">
    ${[['chat', 'Chat'], ['people', 'People'], ['hand', 'Raise'], ['react', 'React'], ['view', 'View'], ['more', 'More']].map(([i, t]) => `<div class="tl ${off ? 'off' : ''}">${ICON[i]}${t}</div>`).join('')}<div class="tl sep"></div>
    ${[['cam', 'Camera'], [off ? 'micoff' : 'mic', 'Mic'], ['share', 'Share']].map(([i, t]) => `<div class="tl ${off ? 'off' : ''}">${ICON[i]}${t}</div>`).join('')}<div class="tl sep"></div><div class="tl leave ${off ? 'off' : ''}">${ICON.leave}Leave</div></div></div>`;
  const btn = (label, cls, key, fn) => { const b = el('button', 'b ' + (cls || ''), `${esc(label)}${key ? `<kbd>${key}</kbd>` : ''}`); b.dataset.b = 1; b.tabIndex = -1; b._go = fn; b.onclick = e => { e.stopPropagation(); fire(b); }; return b; };

  // ---------------------------------------------------------------- one screen at a time, keyboard + mouse + pad
  let scr = null, lock = 0, focusEl = null, padPrev = {}, onBack = null, token = 0;
  const items = () => scr ? [...scr.querySelectorAll('[data-b]')].filter(b => b.offsetParent !== null && getComputedStyle(b).pointerEvents !== 'none') : [];
  const focus = b => { if (focusEl === b) return; focusEl?.classList.remove('f'); focusEl = b; b?.classList.add('f'); };
  function fire(b) { if (!b || performance.now() < lock) return; b.classList.add('press'); snd('ui_click'); setTimeout(() => b.classList.remove('press'), 120); b._go?.(); }
  function open(node, { back, lockMs = 350, full = true } = {}) {
    const old = scr; if (old) { old.classList.remove('on'); setTimeout(() => old.remove(), 340); }
    scr = node; onBack = back || null; focusEl = null; lock = performance.now() + lockMs; token++;
    document.body.classList.toggle('callfull', !!full);
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('on')));
    return token;
  }
  function close(ms = 420) {
    token++; if (scr) { const o = scr; o.classList.remove('on'); setTimeout(() => o.remove(), 340); scr = null; }
    focusEl = null; onBack = null; document.body.classList.remove('callfull'); undock(ms); G.flags.callScreen = null;
  }
  function move(dx, dy) {
    const L = items(); if (!L.length) return; if (!focusEl || !L.includes(focusEl)) return focus(L[0]);
    const a = focusEl.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bd = 1e9;
    for (const b of L) { if (b === focusEl) continue; const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay, f = x * dx + y * dy; if (f < 4) continue; const d = f + 2.6 * Math.abs(x * dy - y * dx); if (d < bd) { bd = d; best = b; } }
    if (best) { focus(best); snd('ui_move'); }
  }
  addEventListener('keydown', e => {
    if (!scr) return; const k = e.code; let hit = true;
    if (k === 'ArrowLeft' || k === 'KeyA') move(-1, 0); else if (k === 'ArrowRight' || k === 'KeyD') move(1, 0); else if (k === 'ArrowUp' || k === 'KeyW') move(0, -1); else if (k === 'ArrowDown' || k === 'KeyS') move(0, 1);
    else if ((k === 'Enter' || k === 'Space' || k === 'NumpadEnter' || k === 'KeyR') && !e.repeat) { const L = items(); fire(focusEl && L.includes(focusEl) ? focusEl : L[0]); }
    else if ((k === 'Escape' || k === 'Backspace') && performance.now() > lock) onBack?.(); else hit = false;
    if (hit) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  root.addEventListener('mousemove', e => { const b = e.target.closest?.('[data-b]'); if (b && scr?.contains(b)) focus(b); });
  function pads() {
    if (!scr || !navigator.getGamepads) return; const p = [...navigator.getGamepads()].find(x => x && x.connected); if (!p) return;
    const now = { a: p.buttons[0]?.pressed || p.buttons[9]?.pressed, b: p.buttons[1]?.pressed, l: p.buttons[14]?.pressed || p.axes[0] < -.6, r: p.buttons[15]?.pressed || p.axes[0] > .6, u: p.buttons[12]?.pressed || p.axes[1] < -.6, d: p.buttons[13]?.pressed || p.axes[1] > .6 };
    const e = k => now[k] && !padPrev[k];
    if (e('l')) move(-1, 0); if (e('r')) move(1, 0); if (e('u')) move(0, -1); if (e('d')) move(0, 1);
    if (e('a')) { const L = items(); fire(focusEl && L.includes(focusEl) ? focusEl : L[0]); } if (e('b') && performance.now() > lock) onBack?.();
    padPrev = now;
  }

  // ---------------------------------------------------------------- pop-ups while playing
  function pop(html, { sec = 3, slim = false, av = null } = {}) {
    const p = el('div', 'pop' + (slim ? ' slim' : ''), html, pops); if (av) p.querySelector('.row')?.prepend(avatar(av));
    requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
    const out = () => { if (p._o) return; p._o = 1; p.classList.add('out'); p.style.marginTop = -(p.offsetHeight + 12) + 'px'; setTimeout(() => p.remove(), 330); };
    if (sec) setTimeout(out, sec * 1000); p._out = out; while (pops.children.length > 3) pops.firstChild.remove();
    return p;
  }
  let lobby = null;
  function knock(d, waiting) { pops.dataset.who = d?.id || '';
    lobby?._out(); if (!d) return; snd('ui_knock');
    lobby = pop(`<div class="row"><div><b>${esc(cap(d.name || 'Somebody'))}</b> is waiting in the lobby<small>${esc([d.title, years(d.years)].filter(Boolean).join(' · '))}</small></div></div>
      <div class="btns">${waiting > 0 ? `<button class="b">View lobby (${waiting + 1})</button>` : ''}<button class="b pri adm">Admit</button></div>`, { sec: 0, av: d });
    lobby._id = d.id;
  }
  let left = 0;
  function admit(d) { if (!lobby || lobby._id !== d?.id) knock(d, left); const p = lobby; if (!p) return; setTimeout(() => { const a = p.querySelector('.adm'); if (a) { a.classList.add('press', 'f'); a.textContent = 'Admitted'; } snd('ui_join'); }, 520); setTimeout(() => p._out(), 1500); lobby = null; }
  const LEFT = ['was removed from the meeting', 'has left the building', 'was removed by the organizer', 'left (did not say goodbye)', 'no longer has access'];
  on('empDead', ({ emp, index }) => {
    const d = emp?.def; if (!d || G.practice) return; snd('ui_leave');
    pop(`<div class="row"><div><b>${esc(cap(d.name || 'Somebody'))}</b> ${LEFT[(index || 0) % LEFT.length]}</div></div>`, { sec: 2.8, slim: true });
    left = G.run?.list ? G.run.list.length - (index ?? 0) - 2 : 0;      // who's next is said when they come: the last blow has the picture for itself
  });
  on('empEnter', ({ emp }) => { const d = emp?.def; if (d && d.id !== 'nightguard' && !G.practice) admit(d); });
  on('state', ({ to }) => { if (to === 'title') { pops.innerHTML = ''; lobby = null; if (scr) close(0); } });

  // ---------------------------------------------------------------- YOU DIED, in this company
  // the picture in the lost screen: whoever beat you, live, in your chair (src/scenes/lose.js, desk). Over before anything else begins.
  const desk = on => { try { const D = G.director, L = G.scenes?.lose; if (on) { if (L?.desk && D?.play && !D.active && G.emp) { D._shim = null; D.play(L.desk); D.canSkip = false; } } else if (D?.active && D.id === 'lose_desk') D._finish(true); } catch (e) { G.err?.('desk', e); } };
  on('state', ({ from }) => { if (from === 'over') desk(false); });
  const goTitle = () => { desk(false); close(300); G.toTitle(); };
  const retry = () => { desk(false); close(320); G.start({ skipIntro: true }); try { if (!G.practice) G.input?.lock?.(); } catch (e) {} };
  const OUT = () => glyph('Esc / Backspace', 'B');            // Escape belongs to the browser in full screen: the second key is always named too
  function ladder(box) {
    const list = G.run?.list || [], reach = S.fights.length - 1, best = G.save?.best ?? 0;
    list.forEach((d, i) => {
      if (d.id === 'nightguard' && i > reach) return;
      const f = S.fights.find(x => x.id === d.id && x.index === i), known = f || G.save?.beaten?.[d.id] || G.save?.deaths?.[d.id] || G.save?.lostTo?.[d.id];
      const k = f?.result === 'gone' ? 'gone' : f?.result === 'won' ? 'won' : 'not';
      const p = el('div', 'pp ' + k + (i === best && best > reach ? ' best' : ''), null, box);
      p.appendChild(known ? avatar(d, k === 'gone' ? ICON.x : k === 'won' ? ICON.crown : '') : (() => { const a = el('div', 'av', '?'); return a; })());
      el('div', 'nm', `<b>${known ? esc(first(d.name)) : 'In the lobby'}</b><span>${k === 'gone' ? mmss(f.t1 - f.t0) : k === 'won' ? 'Organizer' : esc(years(d.years))}</span>`, p);
    });
  }
  function removed(again) {
    const c = S.cur || { name: 'Somebody', title: '', def: {}, atk: {}, hits: {}, moves: {} }, gone = S.fights.filter(f => f.result === 'gone').length, n = (G.run?.list || []).filter(d => d.id !== 'nightguard').length;
    const s = el('div', 'scr', chrome(mmss(G.t - S.t0), true), root); s.dataset.name = 'removed';
    const w = Math.min(1180, W - 72 * 2 - 40 - 560), h = w / asp();
    const st = el('div', 'hole', `<div class="ring"></div><div class="tag">${ICON.mic}<span>${esc(c.name)}</span><em>Organizer</em></div>`, s);
    st.style.cssText = `left:72px;top:${Math.round(150 + (664 - Math.min(664, h)) / 2)}px;width:${w}px;height:${h}px`;
    const r = el('div', '', null, s); r.style.cssText = `position:absolute;left:${72 + w + 52}px;right:72px;top:150px`;
    el('h1', '', `You've been removed from this meeting`, r);
    const close1 = c.left != null && c.left <= 30;
    el('p', 'sub', `<b>${esc(c.name)}</b>${c.title ? ` (${esc(c.title)}${c.years != null ? ', ' + years(c.years) : ''})` : ''} is the organizer now.${c.left != null ? ` ${close1 ? 'They had' : 'They still had'} <b>${c.left}%</b> left.` : ''}`, r);
    const bs = el('div', 'btns', null, r);
    bs.append(btn('Rejoin', 'pri', glyph('Enter', 'A'), retry), btn('Recap', '', '', () => recap('lost')), btn('Leave', '', OUT(), goTitle));
    if (gone > 0) el('p', 'over', 'Rejoin: the meeting starts over from the beginning.', r);
    const co = el('div', 'card coach', `<div class="hd">${ICON.coach}Speaker coach<span>Only you can see this</span></div>${insHTML(lines(c, 2))}`, r);
    if (G.wiki?.open) { const w = btn('The wiki page about you was edited', 'lnk', '', () => { const n = root.style; n.visibility = 'hidden'; const mine = scr; scr = null; const back = () => { n.visibility = ''; scr = mine; lock = performance.now() + 300; focus(bs.firstChild); }; try { document.body.classList.remove('callfull'); G.wiki.open(() => { document.body.classList.add('callfull'); back(); }); } catch (e) { document.body.classList.add('callfull'); back(); } }); w.insertAdjacentHTML('afterbegin', ICON.chat); r.append(w); }
    const pp = el('div', 'card people', `<div class="hd">Attendance<span>${gone} of ${n} let go${(G.save?.best || 0) > gone ? ` · your best: ${G.save.best}` : gone > 0 ? ' · your best so far' : ''}</span></div>`, s);
    ladder(el('div', 'ppl', null, pp));
    desk(true); open(s, { back: goTitle, lockMs: 450 }); G.flags.callScreen = 'removed'; focus(again ? bs.children[1] : bs.firstChild); dock(st, again ? 350 : 900); if (!again) snd('ui_removed');
  }

  // ---------------------------------------------------------------- the recap: what the run looked like from HR's side
  function recap(kind) {
    const all = S.fights, sum = k => all.reduce((a, f) => a + (f[k] || 0), 0), won = kind === 'won', T = all.length ? (all[all.length - 1].t1 || G.t) - all[0].t0 : 0;
    const use = {}, hit = {}; for (const f of all) { for (const k in f.atk) use[k] = (use[k] || 0) + f.atk[k]; for (const k in f.hits) hit[k] = (hit[k] || 0) + f.hits[k]; }
    const words = Object.entries(use).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = words[0]?.[1] || 1;
    const s = el('div', 'scr', `<div class="bar">${ICON.app}<span>${esc(S.title)}</span>${WB}</div>`, root); s.dataset.name = 'recap';
    const r = el('div', 'recap', null, s), top = el('div', 'top', `<div><h1>${esc(S.title)}</h1><div class="meta">Friday, 4:30 PM · ${mmss(T)} · Organizer: ${won ? 'Will Portcullis' : esc(S.cur?.name || 'nobody')} · ${won ? 'Attendance required. Nobody attended.' : 'Recording expires when you do'}</div></div>`, r);
    const bs = el('div', 'btns', null, top); const again = btn(won ? 'Schedule another' : 'Rejoin', 'pri', glyph('Enter', 'A'), retry);
    bs.append(again); if (!won) bs.append(btn('Back', '', OUT(), () => removed(true))); bs.append(btn('Leave', '', won ? OUT() : '', goTitle));
    el('div', 'tabs', '<i class="on">Recap</i>', r);
    const cols = el('div', 'cols', null, r), a = el('div', 'col', null, cols), b = el('div', 'col', null, cols);
    // attendance
    const at = el('div', 'card cc', `<h2>Attendance</h2>`, a), tb = el('table', '', '<tr><th>Name</th><th>With the company</th><th>Joined</th><th>In meeting</th><th>Status</th></tr>', at);
    const rows = all.slice(won ? -9 : -5); // a lost recap has the tasks in this column too: more than six rows would push the stars off the screen
    for (const f of rows) { const tr = el('tr', f.result || '', `<td class="n"></td><td>${esc(years(f.years))}</td><td>${mmss(f.t0 - all[0].t0)}</td><td>${mmss((f.t1 || G.t) - f.t0)}</td><td>${f.result === 'won' ? 'Organizer' : f.phase === 2 ? 'Removed (by paperclip)' : 'Removed'}</td>`, tb); const n = tr.querySelector('.n'); n.append(avatar(f.def)); n.insertAdjacentHTML('beforeend', `<div>${esc(f.name)} <span>${esc(f.title)}</span></div>`); }
    // coach
    const acc = Math.round(100 * sum('land') / Math.max(1, sum('land') + sum('miss') + sum('dodges')));
    const nb = el('div', 'card cc', `<h2>Speaker coach</h2><div class="nums"><div><b>${Object.values(use).reduce((x, y) => x + y, 0)}</b><span>points made</span></div><div><b>${acc}%</b><span>landed</span></div><div><b>${Object.keys(use).length}</b><span>different ones</span></div><div><b>${sum('hurt')}</b><span>interruptions</span></div><div><b>${sum('heals')}</b><span>breaks taken by staff</span></div><div><b>${sum('perfect')}</b><span>good questions dodged</span></div></div>`, b);
    if (words.length) { const wb = el('div', 'card cc', '<h2>Repetitive language</h2>', b); for (const [id, n] of words) el('div', 'word', `<div class="n">${esc(nameOf(id))}</div><div class="g"><i style="width:${100 * n / mx}%"></i><u style="width:${100 * Math.min(n, hit[id] || 0) / mx}%"></u></div><div class="v">${n}x, ${hit[id] || 0} landed</div>`, wb); }
    const tk = el('div', 'card cc', '<h2>Follow-up tasks</h2>', won ? b : a);
    for (const [, , h, t] of won ? [[0, '', 'Hire somebody.', 'Anybody. The lights are on a timer.'], [0, '', 'Find out who has the key.', 'It was in an email.'], [0, '', 'Say it again without the slides.', 'Same meeting, different people. They will remember some of it.']] : lines(S.cur, 3)) el('div', 'task', `<i></i><div><b>${esc(h)}</b><span>${esc(t)}</span></div>`, tk);
    if (!won && S.cur) import('./postcard.js').then(m => { const c = m.postCard?.(S.cur.id, G); if (c && s.isConnected) b.append(c); }).catch(() => {});
    // stars
    const ra = el('div', 'card cc rate', `<div><h2>How was the quality of your call?</h2><p class="meta rt">Your answer goes to nobody. You let them go.</p></div>`, a), sb = el('div', 'stars', null, ra);
    const SAY = ['Thank you. We will look into it. There is no we.', 'Noted. The note has been let go.', 'Three stars. That is what they said about the severance.', 'We are glad somebody is.', 'Five stars. The only review this quarter.'];
    for (let i = 0; i < 5; i++) { const w = el('span', '', ICON.star, sb), v = w.firstChild; v.dataset.b = 1; v._go = () => { [...sb.querySelectorAll('svg')].forEach((x, j) => x.classList.toggle('y', j <= i)); ra.querySelector('.rt').textContent = SAY[i]; G.bus.emit('rated', { stars: i + 1, won }); }; v.addEventListener('click', e => { e.stopPropagation(); fire(v); }); }
    open(s, { back: won ? goTitle : () => removed(true), lockMs: 300 }); G.flags.callScreen = 'recap'; focus(again);
    const h = el('div', '', null, s); h.style.cssText = `position:absolute;left:-40px;top:50%;width:${20 * asp()}px;height:20px`; dock(h, 500); G.bus.emit('recap', { won });
  }

  // ---------------------------------------------------------------- the last one in the call
  let only = null;
  function aloneText(sub) {
    if (!only) { only = el('div', 'only', `You're the only one here.<small></small>`, root); only.style.bottom = '150px'; }
    requestAnimationFrame(() => requestAnimationFrame(() => only?.classList.add('on')));
    if (sub) { const m = only.querySelector('small'); m.textContent = sub; m.classList.add('on'); }
  }
  const noAlone = () => { const o = only; only = null; if (o) { o.classList.remove('on'); o.style.transition = 'opacity .5s'; setTimeout(() => o.remove(), 520); } };
  on('win:alone', () => aloneText()); on('win:end', noAlone); on('fakeWin', () => { if (!G.scenes?.fakewin) fakeWin(); });
  async function fakeWin(sec = 5) { lobby?._out(); aloneText(); await wait(sec * 1000); if (G.state !== 'ending') noAlone(); }

  // win: they leave the grid one after another until the picture of him alone is the whole call; then the app asks whether he is still there
  async function alone() {
    noAlone();
    const s = el('div', 'scr', chrome(mmss(G.t - S.t0), false), root); s.dataset.name = 'alone';
    const g = el('div', 'stage', null, s), H = innerHeight / scale - 110, list = [...(G.run?.list || [])].filter(d => d.id !== 'nightguard').slice(0, 14);
    const me = el('div', 'gt me', '', g), T = list.map(d => { const t = el('div', 'gt', '', g); t.append(avatar(d)); el('div', 'tag', `${ICON.micoff}<span>${esc(cap(d.name || ''))}</span>`, t); return t; });
    const hole = el('div', 'hole', `<div class="tag">${ICON.mic}<span>Will Portcullis</span></div>`, me); hole.style.cssText = 'left:0;top:0;right:0;bottom:0';
    const lay = () => {
      const A = [me, ...T.filter(t => !t._x)], n = A.length, ar = asp(), gap = 10, pw = W - 48, ph = H - 40; let best = null;
      for (let c = 1; c <= n; c++) { const rws = Math.ceil(n / c), tw = Math.min((pw - gap * (c - 1)) / c, ((ph - gap * (rws - 1)) / rws) * ar); if (!best || tw > best.tw) best = { c, rws, tw }; }
      const { c, rws, tw } = best, th = tw / ar, oy = 12 + (ph - (th * rws + gap * (rws - 1))) / 2, order = [...A]; if (n > 2) { order.shift(); order.splice(Math.floor(rws / 2 - .01) * c + Math.floor((Math.min(c, n) - 1) / 2), 0, me); }
      order.forEach((t, i) => { const rw = Math.floor(i / c), inRow = rw === rws - 1 ? n - c * (rws - 1) : c, ox = (W - (tw * inRow + gap * (inRow - 1))) / 2; t.style.left = ox + (i % c) * (tw + gap) + 'px'; t.style.top = oy + rw * (th + gap) + 'px'; t.style.width = tw + 'px'; t.style.height = th + 'px'; });
    };
    const lv = s.querySelector('.tl.leave'); if (lv) { lv.style.cssText = 'pointer-events:auto;cursor:pointer'; lv.onclick = e => { e.stopPropagation(); if (performance.now() > lock) recap('won'); }; } // the red one up there works: out of here, any time
    const k = open(s, { back: () => recap('won'), lockMs: 900 }); G.flags.callScreen = 'alone'; G.flags.alone = 0; lay(); following = hole; dock(hole, 700);
    setTimeout(() => { if (k === token) following = hole; }, 750);
    await wait(1700);
    for (let i = T.length - 1; i >= 0; i--) { if (k !== token) return; T[i].classList.add('bye'); T[i]._x = 1; snd('ui_leave', { vol: .5 + .5 * i / T.length, rate: 1 - .022 * (T.length - i) }); await wait(i > 3 ? 190 : 520); if (k !== token) return; lay(); await wait(i > 3 ? 60 : 420); }
    if (k !== token) return; await wait(900); if (k !== token) return;
    const o = el('div', 'only', `You're the only one here.`, g); o.style.bottom = '118px'; requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add('on')));
    G.flags.alone = 1; G.bus.emit('ending:alone', {}); await wait(4200); // from here on there is room for the bonus slips, bottom left
    if (k === token) ask(g, k, 0);
  }
  // the ladder is done, and it looks exactly like winning. Then somebody is in the lobby who was never on the invite. -> {done}
  function fakeEnd() {
    noAlone(); lobby?._out(); lobby = null; const R = { done: false };
    const s = el('div', 'scr', chrome(mmss(G.t - S.t0), false), root); s.dataset.name = 'alone';
    const g = el('div', 'stage', null, s), H = innerHeight / scale - 110, tw = Math.min(W - 48, (H - 40) * asp()), th = tw / asp();
    const me = el('div', 'gt me', '', g); me.style.cssText = `left:${(W - tw) / 2}px;top:${(H - th) / 2 - 8}px;width:${tw}px;height:${th}px`;
    const hole = el('div', 'hole', `<div class="tag">${ICON.mic}<span>Will Portcullis</span></div>`, me); hole.style.cssText = 'left:0;top:0;right:0;bottom:0';
    let press = null; const k = open(s, { back: () => press?.(), lockMs: 600 }); G.flags.callScreen = 'fakewin'; dock(hole, 1000);
    const box = (html, label, cls, auto) => new Promise(res => { const d = el('div', 'dlg', html, g), bs = el('div', 'btns', null, d); let q = false; const go = () => { if (q) return; q = true; d.classList.remove('on'); setTimeout(() => d.remove(), 300); res(); }; press = go; const b = btn(label, cls, glyph('Enter', 'A'), go); bs.append(b);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.classList.add('on'); lock = performance.now() + 250; focus(b); })); setTimeout(go, auto * 1000); });
    (async () => {
      await wait(1500); if (k !== token) return;
      const o = el('div', 'only', `You're the only one here.`, g); o.style.bottom = '118px'; requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add('on')));
      G.say?.('call', "You're the only one here.", { name: '', voice: 'boss/call-youre-the-only-one-here', caption: false });
      await wait(3900); if (k !== token) return; o.classList.remove('on');
      await box(`<h2>Are you still there?</h2><p>You're the only one in this meeting. Everybody you invited has left.</p>`, 'End meeting', 'red', 8); if (k !== token) return;
      snd('ui_leave'); await wait(1500); if (k !== token) return; snd('ui_knock');
      await box(`<div class="row" style="display:flex;gap:16px;align-items:center"><div class="av" style="background:#292929;border:1px dashed #6a6a6a;color:#adadad">?</div><div><h2>Somebody is waiting in the lobby</h2><p style="margin-top:4px">Not on the invite list. No name given. Has a key.</p></div></div>`, 'Admit', 'pri', 8); if (k !== token) return;
      snd('ui_join'); close(800); try { G.input?.lock?.(); } catch (e) {} R.done = true;   // the fight goes on: hold the mouse again
    })().catch(e => { G.err?.('fakeEnd', e); close(0); R.done = true; });
    return R;
  }
  const ASK = [
    ['Are you still there?', `You're the only one in this meeting. It will end by itself unless you stay.`, 'Stay', 'End meeting'],
    ['Still there?', 'Nobody has joined. Nobody is in the lobby. Nobody is in the building.', 'Stay', 'End meeting'],
    ['Would you like to invite people?', 'Suggested: (0 suggestions)', 'Stay anyway', 'End meeting'],
    ['You raised your hand 4 minutes ago.', 'The organizer has been notified. You are the organizer.', 'Lower hand and stay', 'End meeting'],
    ['It looks like you are alone.', 'Would you like help? You had 40 years of it.', 'No', 'End meeting'],
  ];
  function ask(g, k, i) {
    const q = ASK[i]; if (!q) { G.bus.emit('stayed', { n: i }); if (G.save) { G.save.flags = G.save.flags || {}; G.save.flags.stayed = 1; G.saveNow?.(); } const o = g.querySelector('.only'); if (o) { o.textContent = 'Good night, sir.'; o.classList.add('on'); } snd('ui_knock'); setTimeout(() => k === token && recap('won'), 4200); return; }
    const d = el('div', 'dlg', `<h2>${esc(q[0])}</h2><p>${esc(q[1])}</p>`, g), bs = el('div', 'btns', null, d);
    const end = btn(q[3], 'red', OUT(), () => recap('won')), stay = btn(q[2], '', '', () => { d.classList.remove('on'); setTimeout(() => d.remove(), 300); G.bus.emit('stay', { n: i + 1 }); g.querySelector('.only')?.classList.add('on'); setTimeout(() => { if (k === token) ask(g, k, i + 1); }, 2600 + i * 700); });
    bs.append(stay, end); g.querySelector('.only')?.classList.remove('on'); snd('ui_knock');
    requestAnimationFrame(() => requestAnimationFrame(() => { d.classList.add('on'); lock = performance.now() + 250; focus(end); }));
  }

  // ---------------------------------------------------------------- before the call: he checks his picture, and joins. ({sec} it clicks by itself)
  function prejoin({ sec = 2.2, onJoin } = {}) {
    const s = el('div', 'scr', `<div class="bar">${ICON.app}<span>${esc(S.title)}</span>${WB}</div>`, root); s.dataset.name = 'prejoin';
    const p = el('div', 'pj', `<h2>${esc(meetingTitle((G.save?.runs || 0) || 1))}</h2>`, s), o = el('div', 'o', null, p), pv = el('div', 'prev', null, o); pv.style.height = 1120 / asp() + 'px';
    const hole = el('div', 'hole', null, pv); hole.style.height = '100%';
    el('div', 'ctr', `<span>${ICON.cam}Camera<i class="tog"></i></span><span>${ICON.micoff}Mic<i class="tog off"></i></span><span>${ICON.people}Everybody (${(G.employees || []).length || 14})</span>`, pv);
    const sd = el('div', 'side', null, o); el('div', 'card', `<div class="opt sel">${ICON.sound}<div>Computer audio<small>They will hear this from you</small></div><u></u></div><div class="opt">${ICON.phone}<div>Phone audio<small>They will hear this from their phone</small></div><u></u></div><div class="opt">${ICON.none}<div>Don't use audio<small>They will hear this from the badge reader</small></div><u></u></div>`, sd);
    const bs = el('div', 'btns', null, sd); bs.style.justifyContent = 'flex-end'; let done = false;
    const go = () => { if (done) return; done = true; snd('ui_join'); close(650); onJoin?.(); G.bus.emit('joined', {}); };
    const j = btn('Join now', 'pri', '', go), c = btn('Cancel', '', '', () => { c.textContent = 'You can\'t cancel this'; }); bs.append(c, j);
    const k = open(s, { back: go, lockMs: 150 }); G.flags.callScreen = 'prejoin'; dock(hole, 0); focus(j);
    const cur = el('div', 'cur', '<svg viewBox="0 0 26 30"><path d="M3 2v21l5.500-5 3.600 8.500 4-1.700-3.600-8.300H20z" fill="#fff" stroke="#111" stroke-width="1.500"/></svg>', s);
    const at = (e, dx = 0) => { const r = e.getBoundingClientRect(); cur.style.transform = `translate(${(r.left + r.width * (.5 + dx)) / scale}px,${(r.top + r.height * .55) / scale}px)`; };
    cur.style.transition = 'none'; at(pv, .2); setTimeout(() => { cur.style.transition = ''; at(j, .1); }, Math.max(80, sec * 1000 - 1150)); setTimeout(() => { if (k === token && !done) { j.classList.add('press'); setTimeout(go, 110); } }, sec * 1000);
    return { join: go, get done() { return done; } };
  }

  // ---------------------------------------------------------------- run
  let following = null;
  on('state', ({ to }) => { if (to === 'over') { noAlone(); setTimeout(() => G.state === 'over' && !scr && removed(), 60); } else if (to === 'ending') setTimeout(() => G.state === 'ending' && !scr && alone(), 60); else if (to === 'fight' && scr) close(200); });
  const E = { root, stats: S, fakeEnd, aloneText, removed, alone, recap, prejoin, fakeWin, pop, knock, admit, close, coach, retry, goTitle, get open() { return scr?.dataset.name || null; },
    update() { pads(); if (following && scr?.dataset.name === 'alone') { if (following.isConnected) follow(); } else following = null; } };
  return G.endscreens = E;
}
