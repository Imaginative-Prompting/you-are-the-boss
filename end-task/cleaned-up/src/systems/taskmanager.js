// TASK MANAGER (S99). The game is called END TASK, so of course there is one. Key T, the pause menu, or hold BACK on a controller.
// Staff are processes. The numbers are real: stamina is CPU, health is memory, and the performance page is the game's own.
// G.taskManager = {open(), close(), toggle(), isOpen, run(cmd)}   events: 'resign' {} · 'tm' {cmd} · 'tmDenied' {n}
const CSS = `
#tm{position:absolute;inset:0;z-index:70;pointer-events:auto;font:13px/1.3 Tahoma,Verdana,"DejaVu Sans",sans-serif;color:#000;background:rgba(0,0,0,.28);display:none}
#tm.on{display:block}
#tm *{box-sizing:border-box}
#tm .w{position:absolute;background:#c3c3c3;border:1px solid;border-color:#dfdfdf #000 #000 #dfdfdf;box-shadow:inset 1px 1px #fff,inset -1px -1px #808080,12px 14px 40px rgba(0,0,0,.45);padding:3px}
#tm .main{left:50%;top:50%;width:620px;margin:-262px 0 0 -310px;transform-origin:50% 50%;animation:tmin .12s steps(4)}
@keyframes tmin{from{transform:scale(.35,.1);opacity:.4}}
#tm .tb{height:24px;background:linear-gradient(90deg,#000082,#1386d4);color:#fff;font-weight:700;display:flex;align-items:center;padding:0 3px 0 7px;cursor:default;letter-spacing:.01em}
#tm .tb.off{background:linear-gradient(90deg,#7b7b7b,#b7b7b7)}
#tm .tb span{flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#tm .tb b{width:19px;height:17px;margin-left:2px;display:grid;place-items:center;color:#000;font:700 12px/1 Tahoma,sans-serif}
#tm .b,#tm .tb b{background:#c3c3c3;border:1px solid;border-color:#fff #000 #000 #fff;box-shadow:inset -1px -1px #808080;cursor:pointer}
#tm .b{display:inline-block;min-width:104px;padding:5px 12px;text-align:center;font:inherit;color:#000;outline:0}
#tm .b:active,#tm .tb b:active{border-color:#000 #fff #fff #000;box-shadow:inset 1px 1px #808080}
#tm .b.def{outline:1px solid #000}
#tm .b.def::first-letter{text-decoration:underline}
#tm .tabs{display:flex;padding:9px 8px 0;position:relative;top:1px}
#tm .tabs i{font-style:normal;padding:4px 12px 5px;background:#c3c3c3;border:1px solid;border-color:#fff #000 transparent #fff;border-radius:3px 3px 0 0;margin-right:1px;cursor:pointer}
#tm .tabs i.on{padding:6px 14px 6px;margin:-2px 0 0 -2px;z-index:2}
#tm .pg{margin:0 8px;border:1px solid;border-color:#fff #000 #000 #fff;box-shadow:inset -1px -1px #808080;padding:12px;height:374px}
#tm .ls{height:304px;background:#fff;border:1px solid;border-color:#808080 #fff #fff #808080;box-shadow:inset 1px 1px #000;overflow-y:auto;scrollbar-width:auto}
#tm table{border-collapse:collapse;width:100%}
#tm th{position:sticky;top:0;background:#c3c3c3;text-align:left;font-weight:400;padding:3px 8px;border:1px solid;border-color:#fff #000 #000 #fff}
#tm td{padding:2px 8px;white-space:nowrap;cursor:default;height:21px}
#tm td:nth-child(n+3){text-align:right}#tm td:last-child,#tm th:last-child{text-align:left}
#tm tr.s td{background:#000082;color:#fff}
#tm tr.d td{color:#9a9a9a}#tm tr.s.d td{color:#b9c3dd}
#tm .ft{display:flex;justify-content:flex-end;gap:8px;padding-top:12px}
#tm .st{display:flex;margin:7px 8px 6px;gap:3px}
#tm .st div{border:1px solid;border-color:#808080 #fff #fff #808080;padding:3px 8px;flex:1;white-space:nowrap;overflow:hidden}
#tm .st .b{min-width:92px;padding:2px 10px;margin-left:5px}
#tm .gr{display:grid;grid-template-columns:106px 1fr;gap:12px 12px}
#tm fieldset{border:1px solid #808080;box-shadow:1px 1px #fff,inset 1px 1px #fff;margin:0;padding:6px 9px 9px}
#tm legend{padding:0 4px}
#tm canvas{display:block;background:#000;border:1px solid;border-color:#808080 #fff #fff #808080}
#tm .kv{display:grid;grid-template-columns:1fr auto;gap:2px 10px}
#tm .kv b{font-weight:400;text-align:right}
#tm .dlg{width:420px;animation:tmin .1s steps(3)}
#tm .dlg .bd{display:flex;gap:18px;padding:20px 18px 14px;align-items:flex-start;min-height:74px}
#tm .dlg .ic{width:36px;height:36px;flex:none}
#tm .dlg p{margin:0;padding-top:3px;white-space:pre-line;line-height:1.45}
#tm .dlg .ft{justify-content:center;padding:2px 0 12px}
#tm input{width:100%;font:inherit;padding:4px 6px;margin-top:9px;border:1px solid;border-color:#808080 #fff #fff #808080;box-shadow:inset 1px 1px #000;outline:0;background:#fff;color:#000}
#tm .hint{position:absolute;left:50%;top:calc(100% + 12px);transform:translateX(-50%);white-space:nowrap;padding:4px 14px 5px;background:rgba(0,0,0,.62);color:#fff;font-size:13px}
#tmfx{position:absolute;inset:0;width:100%;height:100%;z-index:71;pointer-events:none;display:none}
#tmup{position:absolute;inset:0;z-index:72;background:#0b62ad;color:#fff;display:none;place-items:center;text-align:center;font:300 30px/1.5 "Segoe UI","Selawik",Tahoma,sans-serif;pointer-events:auto}
#tmup.on{display:grid}
#tmup .sp{width:64px;height:64px;margin:0 auto 26px;position:relative;animation:tmr 1.6s cubic-bezier(.5,.15,.5,.85) infinite}
#tmup .sp i{position:absolute;inset:0;transform:rotate(calc(var(--i)*17deg))}#tmup .sp i::after{content:"";position:absolute;left:29px;top:0;width:7px;height:7px;border-radius:50%;background:#fff}
@keyframes tmr{to{transform:rotate(360deg)}}`;

const ICON = {
  stop: '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" fill="#e01b1b" stroke="#6d0000"/><path d="M11 11l14 14M25 11L11 25" stroke="#fff" stroke-width="4.4" stroke-linecap="square"/></svg>',
  warn: '<svg viewBox="0 0 36 36"><path d="M18 3L34 32H2z" fill="#ffd900" stroke="#000" stroke-linejoin="round" stroke-width="1.4"/><path d="M18 12v10" stroke="#000" stroke-width="4"/><circle cx="18" cy="27" r="2.3"/></svg>',
  info: '<svg viewBox="0 0 36 36"><path d="M18 2a15 13 0 0 1 4 25.6L20 34l-4.500-6A15 13 0 0 1 18 2z" fill="#fff" stroke="#000"/><path d="M18 13v9" stroke="#0a22c4" stroke-width="4"/><circle cx="18" cy="8.600" r="2.400" fill="#0a22c4"/></svg>',
  ask: '<svg viewBox="0 0 36 36"><path d="M18 2a15 13 0 0 1 4 25.6L20 34l-4.500-6A15 13 0 0 1 18 2z" fill="#fff" stroke="#000"/><path d="M13.500 11c0-6 9-6 9 0 0 3.600-4.500 3.400-4.500 7" fill="none" stroke="#0a22c4" stroke-width="3.400"/><circle cx="18" cy="22.500" r="2.100" fill="#0a22c4"/></svg>',
};
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let G, root, fx, up, win, list, page, bar, isOpen = false, wasPaused = false, tab = 'proc', backTo = null, sel = 0, rows = [], dlgs = [], tick = 0, denied = 0, zTop = 5;
let gc, gs, kv, cards = null, upT = 0, padPrev = [], backT = 0, msAvg = 16, cpuAvg = 8, t0 = 0;
const hist = new Float32Array(90), staff = new Float32Array(90);

const exe = d => ((d.exe || (d.name || d.id || 'temp').split(/\s+/)[0]).toLowerCase().normalize('NFD').replace(/[^a-z0-9_]/g, '') || 'temp') + '.exe';
const lineup = () => G.run?.list || G.employees || [];
const inFight = () => !!(G.emp && G.run && (G.state === 'fight' || G.state === 'scene'));
const wob = (a, b, s) => Math.round(a + (b - a) * (.5 + .5 * Math.sin(G.rt * 1.7 + s * 7.1)));

// ---------------------------------------------------------------- the processes
function processes() {
  const out = [], b = G.boss, cur = G.emp?.def?.id, seen2 = !!(G.save?.seen?.transform || b?.phase === 2), dead = G.run?.dead || [];
  const hp = b && b.maxHp ? b.hp / b.maxHp : 1, fight = inFight();
  out.push({ k: 'boss', n: 'portcullis.exe', u: 'CEO', c: fight ? wob(71, 99, 1) : 3, m: Math.round(65536 * hp), s: b?.phase === 2 ? 'Upgraded' : fight ? 'Running (on wheels)' : 'Idle' });
  if (seen2) out.push({ k: 'clip', n: 'helpful.exe', u: 'SYSTEM', c: b?.phase === 2 ? wob(80, 99, 2) : 0, m: 131072, s: b?.phase === 2 ? 'Running' : 'Suspended until half' });
  else out.push({ k: 'clip', n: '????????.exe', u: 'SYSTEM', c: 0, m: 131072, s: 'Suspended' });
  lineup().forEach((d, i) => {
    const e = d.id === cur ? G.emp : null, gone = dead.includes(d.id);
    const st = e ? (e.maxStamina ? e.stamina / e.maxStamina : 1) : 0, h = e ? Math.max(0, e.hp / (e.maxHp || 100)) : 1;
    out.push({ k: 'emp', d, i, cur: !!e, gone, n: exe(d), u: (d.title || 'staff').split(/[,(]/)[0].slice(0, 22), c: gone ? 0 : e ? Math.round(st * 99) : wob(0, 3, i), m: gone ? 0 : Math.round((d.years || 1) * 1024 * h) + 24,
      s: gone ? 'Ended' : e ? (e.heals > 0 || e.heals == null ? 'Not responding to layoffs' : 'Out of coffee') : fight || G.run ? 'Waiting in lobby' : 'Laid off' });
  });
  const left = Math.max(0, lineup().length - dead.length);
  out.push({ k: 'meeting', n: 'meeting.exe', u: 'everybody', c: 0, m: 4194304, s: left + ' watching' });
  out.push({ k: 'coffee', n: 'coffee.exe', u: 'staff', c: 12, m: 3, s: 'Running low' });
  out.push({ k: 'synergy', n: 'synergy.dll', u: 'consultant', c: 0, m: 880000, s: 'Nobody knows' });
  out.push({ k: 'morale', n: 'morale.exe', u: 'HR', c: 0, m: 0, s: 'Stopped' });
  out.push({ k: 'severance', n: 'severance.exe', u: 'Legal', c: 0, m: 0, s: 'Not found' });
  return out;
}
const kb = n => n.toLocaleString('en-US') + ' K';

function drawList() {
  rows = processes(); if (sel >= rows.length) sel = rows.length - 1;
  if (!list) return;
  if (list._n !== rows.length) {
    list.innerHTML = '<table><thead><tr><th>Image Name</th><th>User Name</th><th>CPU</th><th>Mem Usage</th><th>Status</th></tr></thead><tbody></tbody></table>';
    const tb = list.querySelector('tbody'); list._r = rows.map((r, i) => { const tr = el('tr', '', '<td></td><td></td><td></td><td></td><td></td>'); tr.onmousedown = () => { sel = i; drawList(); beep('tick'); }; tr.ondblclick = () => endTask(); tb.append(tr); return tr; });
    list._n = rows.length;
  }
  rows.forEach((r, i) => { const tr = list._r[i], c = tr.children, v = [r.n, r.u, String(r.c).padStart(2, '0'), kb(r.m), r.s]; for (let j = 0; j < 5; j++) if (c[j].textContent !== v[j]) c[j].textContent = v[j]; tr.className = (i === sel ? 's' : '') + (r.gone || r.s === 'Stopped' || r.s === 'Not found' ? ' d' : ''); });
}
function scrollSel() { const tr = list?._r?.[sel]; if (tr) { const a = tr.offsetTop - 24, b = tr.offsetTop + 24; if (a < list.scrollTop) list.scrollTop = a; else if (b > list.scrollTop + list.clientHeight) list.scrollTop = b - list.clientHeight; } }

// ---------------------------------------------------------------- the window
function build() {
  const st = el('style'); st.textContent = CSS; document.head.append(st);
  root = el('div'); root.id = 'tm'; root.setAttribute('data-ui', ''); fx = el('canvas'); fx.id = 'tmfx'; up = el('div'); up.id = 'tmup'; up.setAttribute('data-ui', '');
  (G.ui || document.body).append(root, fx, up);
  win = el('div', 'w main');
  win.innerHTML = '<div class="tb"><span>Task Manager</span><b data-a="min">_</b><b data-a="x">×</b></div><div class="tabs"><i data-t="proc">Processes</i><i data-t="perf">Performance</i></div><div class="pg"></div><div class="st"><div></div><div></div><div></div><button class="b" data-a="back" tabindex="-1">Back</button></div>';
  page = win.querySelector('.pg'); bar = win.querySelectorAll('.st div'); root.append(win);
  win.append(el('div', 'hint', ''));
  win.querySelector('[data-a=x]').onclick = win.querySelector('[data-a=back]').onclick = () => close();
  win.querySelector('[data-a=min]').onclick = () => dlg({ title: 'Task Manager', icon: 'info', text: 'You can only minimize staff.', buttons: [['OK']] });
  win.querySelectorAll('.tabs i').forEach(i => i.onclick = () => setTab(i.dataset.t));
  drag(win, win.querySelector('.tb'));
}
function drag(w, h) { h.onmousedown = e => { if (e.target.tagName === 'B') return; const r = w.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; w.style.margin = '0'; w.style.zIndex = ++zTop; const mv = q => { w.style.left = q.clientX - ox + 'px'; w.style.top = q.clientY - oy + 'px'; }; mv(e); const upf = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', upf); }; addEventListener('mousemove', mv); addEventListener('mouseup', upf); }; }
function setTab(t) {
  tab = t; page.innerHTML = ''; list = gc = gs = kv = null; win.querySelectorAll('.tabs i').forEach(i => i.classList.toggle('on', i.dataset.t === t));
  if (t === 'proc') {
    list = el('div', 'ls'); page.append(list); const f = el('div', 'ft'); const run = el('button', 'b', 'New Task…'), end = el('button', 'b def', 'End Task'); run.onclick = () => runBox(); end.onclick = () => endTask(); f.append(run, end); page.append(f); drawList();
  } else {
    const g = el('div', 'gr', '<fieldset><legend>CPU Usage</legend><canvas width="84" height="92"></canvas></fieldset><fieldset><legend>CPU Usage History</legend><canvas width="428" height="92"></canvas></fieldset><fieldset><legend>Staff</legend><canvas width="84" height="92"></canvas></fieldset><fieldset><legend>Staff Usage History</legend><canvas width="428" height="92"></canvas></fieldset>');
    page.append(g); const c = [...g.querySelectorAll('canvas')]; gc = [c[0], c[1]]; gs = [c[2], c[3]];
    kv = el('div', 'gr'); kv.style.cssText = 'grid-template-columns:1fr 1fr 1fr;margin-top:12px'; page.append(kv);
  }
  drawPerf(); beep('tick');
}
function led(c, k, col, txt) { const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); const n = 16; for (let i = 0; i < n; i++) { const on = i / n < k; x.fillStyle = on ? col : '#063c06'; x.fillRect(24, c.height - 24 - i * 4, 17, 2.500); x.fillRect(43, c.height - 24 - i * 4, 17, 2.500); } x.fillStyle = col; x.font = '12px Tahoma,sans-serif'; x.textAlign = 'center'; x.fillText(txt, c.width / 2, c.height - 6); }
function plot(c, a, col) { const x = c.getContext('2d'), w = c.width, h = c.height; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#0a5a1c'; x.lineWidth = 1; x.beginPath(); const o = (G.rt * 6) % 12; for (let i = 12 - o; i < w; i += 12) { x.moveTo(i + .5, 0); x.lineTo(i + .5, h); } for (let j = 11; j < h; j += 12) { x.moveTo(0, j + .5); x.lineTo(w, j + .5); } x.stroke(); x.strokeStyle = col; x.lineWidth = 1.500; x.beginPath(); for (let i = 0; i < a.length; i++) { const px = i / (a.length - 1) * w, py = h - 3 - a[i] * (h - 8); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
function drawPerf() {
  const dead = G.run?.dead?.length || 0, all = lineup().length || 1, left = all - dead; const cpu = Math.min(1, cpuAvg / 16.700);
  if (bar) { bar[0].textContent = 'Processes: ' + (left + 6); bar[1].textContent = 'CPU Usage: ' + Math.round(cpu * 100) + '%'; bar[2].textContent = 'Commitment: none'; }
  if (!gc) return;
  led(gc[0], cpu, '#19ff3c', Math.round(cpu * 100) + '%'); plot(gc[1], hist, '#19ff3c'); led(gs[0], left / all, '#ffe600', String(left)); plot(gs[1], staff, '#ffe600');
  const r = G.renderer?.info, i = G.perf?.calls ?? r?.render?.calls ?? 0, tr = G.perf?.tris ?? r?.render?.triangles ?? 0;
  const box = (n, a) => `<fieldset><legend>${n}</legend><div class="kv">${a.map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('')}</div></fieldset>`;
  kv.innerHTML = box('Totals', [['Frames/s', Math.round(1000 / Math.max(1, msAvg))], ['Draw calls', i], ['Triangles', Math.round(tr / 1000) + ' K']]) + box('Staff (K)', [['Physical', left], ['Virtual', lineup().filter(d => /remote/i.test(d.id)).length], ['Available', 0]]) + box('Severance (K)', [['Total', 0], ['Limit', 0], ['Peak', 0]]);
}

// ---------------------------------------------------------------- dialogs
function dlg({ title = 'Task Manager', icon = 'info', text, buttons = [['OK']], input }) {
  const w = el('div', 'w dlg', `<div class="tb"><span>${esc(title)}</span><b>×</b></div><div class="bd"><div class="ic">${ICON[icon]}</div><div style="flex:1"><p>${esc(text)}</p></div></div>`);
  const n = dlgs.length; w.style.cssText = `left:calc(50% + ${-210 + n * 22}px);top:calc(50% + ${-96 + n * 24}px);z-index:${++zTop}`;
  const f = el('div', 'ft'); const D = { w, buttons, sel: 0, close() { w.remove(); dlgs = dlgs.filter(d => d !== D); mark(); } };
  let inp = null; if (input) { inp = el('input'); inp.spellcheck = false; inp.maxLength = 40; w.querySelector('.bd>div:last-child').append(inp); setTimeout(() => inp.focus(), 30); }
  D.go = i => { const v = inp?.value; D.close(); buttons[i]?.[1]?.(v); };
  buttons.forEach((b, i) => { const x = el('button', 'b', esc(b[0])); x.onclick = () => D.go(i); f.append(x); }); w.append(f);
  w.querySelector('.tb b').onclick = () => D.go(buttons.length - 1); drag(w, w.querySelector('.tb')); root.append(w); dlgs.push(D); D.f = f; mark(); beep(icon === 'stop' ? 'error' : icon === 'warn' ? 'warn' : 'ding'); return D;
}
function mark() { const top = dlgs[dlgs.length - 1]; win.querySelector('.tb').classList.toggle('off', !!top); for (const d of dlgs) { d.w.querySelector('.tb').classList.toggle('off', d !== top);[...d.f.children].forEach((b, i) => b.classList.toggle('def', d === top && i === d.sel)); } }

function endTask() {
  const p = rows[sel]; if (!p) return; const T = p.n;
  const say = (icon, text, buttons) => dlg({ title: T, icon, text, buttons });
  switch (p.k) {
    case 'boss': return inFight() && !G.practice
      ? say('warn', 'portcullis.exe is a critical process.\nIf you end it, the company may become stable.\n\nEnd it anyway?', [['Keep going'], ['Resign', () => resign()]])
      : say('stop', G.practice ? 'You can\'t die in training. You can\'t leave it either.' : 'There is nobody here to resign to. Start a meeting first.');
    case 'clip': return p.n[0] === '?' ? say('stop', 'This process is suspended.\nIt wakes up when half of you is gone.') : say('ask', 'It looks like you\'re trying to end me.\nWould you like help with that?', [['No'], ['Yes', () => say('info', 'No.')]]);
    case 'meeting': return say('stop', 'This meeting can\'t be ended.\nIt was scheduled as recurring.');
    case 'coffee': return say('warn', 'Ending coffee.exe will also end:\nevery other process in this list.', [['Cancel']]);
    case 'synergy': return say('info', 'synergy.dll isn\'t doing anything.\nThis is by design.');
    case 'morale': return say('stop', 'morale.exe has already stopped.\nSend a report? There is nobody left to read it.', [['Don\'t send'], ['Send', () => say('info', 'Thank you. Your feedback has been scheduled for last quarter.')]]);
    case 'severance': return say('stop', 'severance.exe was not found.\nIt may never have been installed.');
  }
  if (p.gone) return say('info', `${T} has already ended.\nThe calendar invites have not.`);
  if (!p.cur) return say('stop', G.run ? `${T} is still in the lobby.\nYou can't end somebody who hasn't started on you yet.` : `${T} was laid off ${(p.d.years || 1) < 1 ? 'in the first week' : 'after ' + Math.round(p.d.years) + (Math.round(p.d.years) === 1 ? ' year' : ' years')}.\nIt is on its way up to your office.`);
  return say('warn', `${T} is not responding to layoffs.\n\nYou can wait, or end it now.\nYou will lose any unsaved loyalty.`, [['Wait'], ['End Now', () => {
    if (G.practice) { backTo = null; close(); if (G.emp) G.emp.hp = 0; return; }
    denied++; G.bus.emit('tmDenied', { n: denied });
    const L = ['Access is denied.\nSome employees have to be ended in person.', 'Access is still denied.\nThat is what the chair is for.', `Access is denied. ${T} has seen you try,\nand has forwarded it to the whole call.`, 'You were always so good at doing this from behind a window.', 'Access is denied. Your request has been logged,\nprinted, laminated and hung up in the kitchen.'];
    say('stop', L[Math.min(denied - 1, L.length - 1)]);
  }]]);
}
function resign() { backTo = null; close(); G.bus.emit('resign', {}); if (G.save) { G.save.flags = G.save.flags || {}; G.save.flags.resigned = (G.save.flags.resigned || 0) + 1; G.saveNow?.(); } if (G.boss && G.state === 'fight') G.boss.hp = 0; }

// ---------------------------------------------------------------- New Task: the secret commands
const CMD = {
  help: () => dlg({ title: 'New Task', icon: 'info', text: 'Try: solitaire · update · whoami · ping · payroll\nThere are more. Nobody documented them.\nThe person who knew was on the call.' }),
  solitaire: () => solitaire(), update: () => update(), updates: () => update(),
  whoami: () => { const s = G.save || {}; dlg({ title: 'whoami', icon: 'info', text: `CEO. Founder. Organizer.\nRuns: ${s.runs || 0}   Chairs kept: ${s.wins || 0}   Chairs lost: ${s.losses || 0}\nReports to: nobody. Reported by: everybody.` }); },
  ping: () => dlg({ title: 'ping staff', icon: 'warn', text: `Pinging staff with 32 bytes of appreciation:\n\nRequest timed out.\nRequest timed out.\nRequest timed out.\n${lineup().length} laid off, 0 received (100% loss)` }),
  payroll: () => dlg({ title: 'payroll.exe', icon: 'stop', text: 'payroll.exe performed an illegal operation\nand has been running fine ever since.' }),
  format: () => dlg({ title: 'format c:', icon: 'warn', text: 'This erases everything everyone here ever built.\nAre you sure?', buttons: [['No'], ['Yes', () => dlg({ title: 'format c:', icon: 'info', text: 'Already done. That was this morning\'s call.' })]] }),
  exit: () => close(), quit: () => dlg({ title: 'quit', icon: 'info', text: 'They tried that too.' }), cls: () => dlg({ title: 'cls', icon: 'info', text: 'You already cleared the office.' }),
  sudo: () => dlg({ title: 'sudo', icon: 'stop', text: 'You are the boss, but you are not in the sudoers file.\nThis incident will be reported.' }),
  dir: () => dlg({ title: 'dir', icon: 'info', text: ' Volume in drive C is COMPANY\n Directory of C:\\STAFF\n\n 0 File(s)   0 bytes\n 0 bytes of severance free' }),
  raise: () => dlg({ title: 'raise', icon: 'stop', text: 'Not enough memory of anybody\'s good work.' }), hire: () => dlg({ title: 'hire', icon: 'stop', text: 'There is a hiring freeze.\nAnd, since this morning, the other thing.' }),
};
Object.assign(CMD, { sol: CMD.solitaire, cards: CMD.solitaire, ls: CMD.dir, 'format c:': CMD.format, 'ping staff': CMD.ping, '?': CMD.help });
function runBox() { dlg({ title: 'Create New Task', icon: 'info', text: 'Type the name of a program, folder or employee,\nand Paneful will ignore it for you.', input: true, buttons: [['OK', v => run(v)], ['Cancel']] }); }
function run(v) {
  const c = String(v || '').trim().toLowerCase().replace(/\.exe$/, ''); if (!c) return; G.bus.emit('tm', { cmd: c });
  if (CMD[c]) return CMD[c]();
  const w = CMD[c.split(' ')[0]]; if (w) return w();
  const d = (G.employees || []).find(e => exe(e) === c + '.exe' || e.id === c || (e.name || '').toLowerCase() === c);
  if (d) return dlg({ title: exe(d), icon: 'stop', text: `${d.name} can't be started again.\nYou should have thought of that before the call.` });
  const ev = (G.events || []).find(e => e.id === c);
  if (ev) return dlg({ title: c, icon: 'info', text: 'You\'re not supposed to know about that one.\nIt starts when it wants to.' });
  dlg({ title: c.slice(0, 30), icon: 'stop', text: `Cannot find '${c.slice(0, 40)}'.\nThe person who knew where it was\nworked here until this morning.` });
}
// the cards you win with, one last time
function solitaire() {
  const dpr = Math.min(1.5, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; fx.style.display = 'block'; const x = fx.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight);
  cards = { x, t: 0, n: 0, live: null, wait: 0 };
}
function card(x, px, py, s, v) { const red = s === 1 || s === 2; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1; x.beginPath(); x.roundRect(px + .5, py + .5, 86, 118, 6); x.fill(); x.stroke(); x.fillStyle = red ? '#d40000' : '#000'; x.font = '700 19px Tahoma,sans-serif'; x.textAlign = 'left'; const V = ['K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2', 'A'][v]; x.fillText(V, px + 7, py + 22); x.font = '18px serif'; x.fillText('♠♥♦♣'[s] + '\uFE0E', px + 7, py + 41); x.font = '46px serif'; x.textAlign = 'center'; x.fillText('♠♥♦♣'[s] + '\uFE0E', px + 48, py + 84); }
function stepCards(dt) {
  const c = cards; c.t += dt; if (c.t > 14 && !c.live) { cards = null; fx.style.display = 'none'; return; }
  for (let i = 0; i < 2; i++) {
    if (!c.live) { if (c.n >= 52 || c.t > 13) { c.wait += dt; if (c.wait > 1.600) c.t = 99; return; } const s = c.n % 4, v = Math.floor(c.n / 4) % 13; c.n++; c.live = { s, v, x: innerWidth * (.46 + s * .12), y: 26, vx: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 7), vy: -Math.random() * 4 }; }
    const k = c.live; k.vy += .620; k.x += k.vx; k.y += k.vy; if (k.y > innerHeight - 120) { k.y = innerHeight - 120; k.vy *= -.82; } card(c.x, k.x, k.y, k.s, k.v); if (k.x < -100 || k.x > innerWidth + 20) c.live = null;
  }
}
// forced update: 99 % is where everybody lives
function update() { upT = .01; up.innerHTML = '<div><div class="sp">' + [0, 1, 2, 3, 4, 5].map(i => `<i style="--i:${i}"></i>`).join('') + '</div><div id="tmp">Working on updates</div><div style="font-size:19px;opacity:.85;margin-top:8px">Don\'t turn off your boss.</div></div>'; up.classList.add('on'); }
function stepUpdate(dt) { upT += dt; const k = upT < 3 ? upT / 3 * .99 : .99, e = up.querySelector('#tmp'); if (e) e.textContent = upT > 6.400 ? 'Undoing changes' : `Working on updates  ${Math.floor(k * 100)}% complete`; if (upT > 8.200) { upT = 0; up.classList.remove('on'); dlg({ title: 'Paneful Update', icon: 'info', text: 'Update complete.\n\nNew: nothing.\nFixed: nothing.\nMoved: everything.' }); } }

// ---------------------------------------------------------------- little machine sounds, made here
let ac;
function beep(kind) {
  if (G.q?.mute) return;
  try {
    if (G.audio?.ui) { G.audio.ui(kind); return; }
    ac = G.audio?.ctx || ac || new AudioContext(); if (ac.state !== 'running') return; const out = G.audio?.uiBus || G.audio?.master || ac.destination; const vol = .11 * (G.save?.settings?.volume ?? G.save?.opts?.vol ?? 1), t = ac.currentTime;
    const S = { tick: [[1900, 0, .018, 'square', .35]], ding: [[1046, 0, .5, 'sine', 1], [2093, 0, .25, 'sine', .4]], warn: [[523, 0, .22, 'triangle', 1], [392, .09, .35, 'triangle', 1]], error: [[196, 0, .4, 'square', .5], [185, 0, .42, 'square', .5], [98, 0, .45, 'sine', 1.400]] }[kind] || [];
    for (const [f, d, l, w, g] of S) { const o = ac.createOscillator(), a = ac.createGain(); o.type = w; o.frequency.value = f; a.gain.setValueAtTime(vol * g, t + d); a.gain.exponentialRampToValueAtTime(.0001, t + d + l); o.connect(a).connect(out); o.start(t + d); o.stop(t + d + l + .02); }
  } catch (e) { /* no sound, no problem */ }
}

// ---------------------------------------------------------------- open, close, controls
function open(o) { // o.back: the pause window opened it and wants to come back
  if (isOpen || G.state === 'boot') return; isOpen = true; padPrev = Array(20).fill(true); /* what is held down now has to be let go first */ backTo = o?.back || null; wasPaused = !!G.paused; G.paused = true; try { G.input?.unlock?.(); } catch (e) { }
  const s = Math.min(1.45, Math.max(.85, innerHeight / 800)); root.style.zoom = s; root.classList.add('on'); win.style.cssText = '';
  const i = processes().findIndex(p => p.cur); sel = i < 0 ? 0 : i; setTab('proc'); scrollSel();
  const pad = G.input?.device === 'pad'; root.querySelector('.hint').textContent = pad ? '↑↓ select   ·   A End Task   ·   LB/RB page   ·   B back' : '↑↓ select   ·   ENTER End Task   ·   ← → page   ·   BACKSPACE or T back';
  G.bus.emit('taskmanager', { open: true });
}
function close() { if (!isOpen) return; isOpen = false; for (const d of [...dlgs]) d.close(); root.classList.remove('on'); G.paused = wasPaused; const f = backTo; backTo = null; try { if (!f && !wasPaused && G.state === 'fight') G.input?.lock?.(); } catch (e) { } G.bus.emit('taskmanager', { open: false }); f?.(); }
function key(a) {
  const d = dlgs[dlgs.length - 1];
  if (d) { if (a === 'ok') d.go(d.sel); else if (a === 'back') d.go(d.buttons.length - 1 && d.buttons[d.buttons.length - 1][1] ? d.buttons.findIndex(b => !b[1]) : d.buttons.length - 1); else if (a === 'left' || a === 'right') { d.sel = (d.sel + (a === 'left' ? d.buttons.length - 1 : 1)) % d.buttons.length; mark(); beep('tick'); } return; }
  if (a === 'back') return close();
  if (a === 'left' || a === 'right' || a === 'tab') return setTab(tab === 'proc' ? 'perf' : 'proc');
  if (tab !== 'proc') return;
  if (a === 'up' || a === 'down') { sel = (sel + (a === 'up' ? rows.length - 1 : 1)) % rows.length; drawList(); scrollSel(); beep('tick'); } else if (a === 'ok') endTask();
}
const MAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back', Backspace: 'back', Tab: 'tab', Delete: 'ok', KeyT: 'back' };
const free = () => G.state === 'fight' && !G.paused && !G.photo?.active && !G.menu?.isOpen?.(); // only in a running fight: under the end screens nobody would see it
function onKey(e) {
  if (upT) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (!isOpen) { if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') && free()) { e.preventDefault(); e.stopImmediatePropagation(); open(); } return; }
  const typing = e.target?.tagName === 'INPUT'; e.stopImmediatePropagation();
  if (typing) { if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); dlgs[dlgs.length - 1]?.go(0); } else if (e.code === 'Escape') { e.preventDefault(); dlgs[dlgs.length - 1]?.go(1); } return; }
  const a = MAP[e.code]; if (a) { e.preventDefault(); if (!e.repeat || a === 'up' || a === 'down') key(a); }
}
function pollPad(raw) {
  const p = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected); if (!p) { padPrev = []; return; }
  const on = i => !!p.buttons[i]?.pressed, hit = i => on(i) && !padPrev[i];
  if (isOpen) { if (!upT) { if (hit(12)) key('up'); if (hit(13)) key('down'); if (hit(14)) key('left'); if (hit(15)) key('right'); if (hit(4) || hit(5)) key('tab'); if (hit(0)) key('ok'); else if (hit(1) || hit(9)) key('back'); } }
  else if (on(8) && free()) { backT += raw; if (backT > .8) { backT = -99; open(); } } else backT = 0;
  padPrev = p.buttons.map(b => b.pressed);
}

export default {
  id: 'taskmanager', order: 97,
  init(g) {
    G = g; if (typeof document === 'undefined') return; build();
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', e => { if (isOpen) e.stopPropagation(); }, true);
    for (const n of ['mousedown', 'mouseup', 'click', 'wheel']) for (const r of [root, up]) r.addEventListener(n, e => e.stopPropagation());
    G.taskManager = { open, close, toggle: () => isOpen ? close() : open(), run, get isOpen() { return isOpen; } };
    G.bus.on('state', s => { if (isOpen && s.to !== 'fight' && s.to !== 'title') { backTo = null; close(); } });
  },
  update(g, dt, raw) {
    if (!root) return; t0 = performance.now(); msAvg += (raw * 1000 - msAvg) * .06; pollPad(raw);
    if (cards) stepCards(raw); if (upT) stepUpdate(raw);
    tick += raw; if (tick > .25) { tick = 0; hist.copyWithin(0, 1); hist[89] = Math.min(1, cpuAvg / 16.700 + (Math.random() - .5) * .03); staff.copyWithin(0, 1); staff[89] = 1 - (G.run?.dead?.length || 0) / (lineup().length || 1); if (isOpen) { if (tab === 'proc') drawList(); drawPerf(); } }
  },
  overlay() { if (t0) cpuAvg += ((G.perf?.cpu ?? performance.now() - t0) - cpuAvg) * .08; },
};
