// COMPENSATION (S95): the full-screen page behind the menu button. One PANEFUL 95 window, four tabs:
// bonuses · office chairs · personnel files · annual report. Keyboard, mouse and controller.
//   G.openBonuses(onClose, {tab:'bonuses'|'chairs'|'people'|'report'}) · G.closeBonuses() · G.bonusesOpen
import { BONUSES, TIER, TIER_NAME, money } from './bonus_data.js';
import { iconURL } from './icons.js';

const CSS = `
#comp{position:fixed;inset:0;z-index:80;pointer-events:auto;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 40%,rgba(12,20,48,.62),rgba(2,3,8,.9));font-family:'VT323',monospace;color:#14151b;cursor:default}
#comp.on{display:flex;animation:cp-f .18s}
@keyframes cp-f{0%{opacity:0}100%{opacity:1}}
#comp *{box-sizing:border-box}
#comp .win{width:1560px;height:900px;background:#c3c6cc;padding:5px;display:flex;flex-direction:column;box-shadow:inset 1px 1px #fff,inset -1px -1px #2c2f38,inset 2px 2px #e6e8ec,inset -2px -2px #84888f,0 40px 120px #000c,0 0 0 1px #0008;transform:scale(var(--z,1));animation:cp-w .26s cubic-bezier(.2,1.2,.4,1)}
@keyframes cp-w{0%{transform:scale(calc(var(--z,1)*.92));opacity:0}100%{transform:scale(var(--z,1));opacity:1}}
#comp .tb{height:38px;display:flex;align-items:center;gap:10px;padding:0 6px 0 10px;background:linear-gradient(90deg,#0a1560,#2c58c8 70%,#7aa2ee);color:#fff;font-size:27px}
#comp .tb img{width:26px;height:26px;image-rendering:pixelated}
#comp .tb b{margin-left:auto;font-weight:400;width:32px;height:26px;line-height:24px;text-align:center;background:#c3c6cc;color:#111;cursor:pointer}
#comp .up{box-shadow:inset 1px 1px #fff,inset -1px -1px #2c2f38,inset 2px 2px #e6e8ec,inset -2px -2px #84888f}
#comp .dn{box-shadow:inset 1px 1px #6b6f78,inset -1px -1px #fff,inset 2px 2px #2c2f38,inset -2px -2px #dcdfe4}
#comp .tabs{display:flex;padding:12px 12px 0;gap:2px;position:relative;z-index:2}
#comp .tabs div{padding:7px 24px 5px;font-size:27px;cursor:pointer;background:#b2b6be;border-radius:7px 7px 0 0;box-shadow:inset 1px 1px #fff,inset -1px 0 #2c2f38;margin-top:5px;color:#3a3e48}
#comp .tabs div.on{background:#c3c6cc;margin-top:0;padding-top:10px;padding-bottom:7px;margin-bottom:-2px;color:#0a0b10;box-shadow:inset 1px 1px #fff,inset -1px 0 #2c2f38,inset 2px 2px #e6e8ec}
#comp .tabs s{text-decoration:none;margin-left:auto;align-self:center;font-size:23px;color:#4a4e58;padding-right:8px}
#comp .body{flex:1;min-height:0;margin:0 8px;padding:14px;display:flex;gap:14px;box-shadow:inset 1px 1px #fff,inset -1px -1px #2c2f38}
#comp .side{width:372px;flex:none;display:flex;flex-direction:column;padding:22px 22px 18px;color:#e9ecf6;background:radial-gradient(ellipse at 50% 18%,#33508f,#101733 62%,#080b1c)}
#comp .side .big{height:200px;display:flex;align-items:center;justify-content:center}
#comp .side .big img{width:160px;height:160px;image-rendering:pixelated;filter:drop-shadow(0 0 26px var(--t))}
#comp .side h2{margin:12px 0 4px;font:700 31px/1.12 'Cinzel',serif;color:#fff;text-wrap:balance}
#comp .side .amt{font-size:42px;line-height:42px;color:var(--t)}
#comp .side .tier{font:600 21px 'Cormorant',serif;color:var(--t);margin-bottom:12px}
#comp .side .how{font-size:27px;line-height:28px;color:#e9ecf6}
#comp .side .memo{font:italic 600 25px/1.22 'Cormorant',serif;color:#b9c4e6;margin-top:14px}
#comp .side .foot{margin-top:auto;font-size:23px;color:#8f9cc6;line-height:24px}
#comp .side canvas{width:320px;height:320px;margin:-6px auto -16px;display:block}
#comp .main{flex:1;min-width:0;background:#fff;overflow:hidden auto;padding:14px}
#comp .main::-webkit-scrollbar{width:22px}#comp .main::-webkit-scrollbar-track{background:#dfe2e8}#comp .main::-webkit-scrollbar-thumb{background:#c3c6cc;box-shadow:inset 1px 1px #fff,inset -1px -1px #2c2f38,inset 2px 2px #e6e8ec,inset -2px -2px #84888f}
@supports not selector(::-webkit-scrollbar){#comp .main{scrollbar-color:#84888f #dcdfe4}}
#comp .grid{display:grid;grid-template-columns:repeat(9,1fr);gap:4px 2px}
#comp .cell{height:112px;display:flex;flex-direction:column;align-items:center;padding:7px 3px 2px;font-size:19px;line-height:17px;text-align:center;cursor:pointer;color:#14151b;overflow:hidden;text-wrap:balance}
#comp .cell img{width:64px;height:64px;image-rendering:pixelated;flex:none;margin-bottom:3px}
#comp .cell.off{color:#8d929c}
#comp .cell.sel span,#comp .cell.sel b{background:#0c1e8c;color:#fff;outline:1px dotted #ffe27a}
#comp .cell.sel img{filter:drop-shadow(0 0 7px #2c62e0)}
#comp .cell b{font-weight:400;padding:0 3px}
#comp .chairs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
#comp .chc{height:322px;background:linear-gradient(#e9ecf2,#c9ced8);display:flex;flex-direction:column;align-items:center;cursor:pointer;position:relative;padding:6px;font-size:25px;line-height:23px;text-align:center}
#comp .chc canvas{width:226px;height:226px}
#comp .chc small{font-size:20px;color:#5b606c;line-height:19px;margin-top:3px}
#comp .chc.sel{outline:4px solid #0c1e8c;background:linear-gradient(#fff,#cfdcff)}
#comp .chc .in{position:absolute;right:8px;top:8px;background:#0b6b2c;color:#fff;padding:1px 9px;font-size:21px}
#comp .bar{width:180px;height:12px;background:#9aa0ab;margin-top:5px}#comp .bar i{display:block;height:100%;background:repeating-linear-gradient(90deg,#0c1e8c 0 9px,#0000 9px 11px)}
#comp table{width:100%;border-collapse:collapse;font-size:27px}#comp th{position:sticky;top:-14px;font-weight:400;text-align:left;background:#c3c6cc;padding:5px 12px;box-shadow:inset 1px 1px #fff,inset -1px -1px #6b6f78}#comp td{padding:6px 12px;border-bottom:1px solid #e3e5ea}#comp tr.sel td{background:#0c1e8c;color:#fff}#comp td.r,#comp th.r{text-align:right}
#comp .rep{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px}
#comp .kpi{padding:14px 18px;background:#f2f4f8;font-size:24px;color:#4a4e58;line-height:24px}#comp .kpi b{display:block;font:700 40px/1.15 'Cinzel',serif;color:#0c1870}
#comp .st{height:46px;display:flex;align-items:stretch;gap:4px;padding:5px 8px 4px;font-size:24px;line-height:28px}#comp .st div{padding:0 12px;box-shadow:inset 1px 1px #84888f,inset -1px -1px #fff}#comp .st div:first-child{flex:1}
#comp .st .keys{color:#30343e}
#comp .bk{font:400 27px/1 'VT323',monospace;border:0;margin:0 0 0 8px;padding:0 22px;background:#c3c6cc;color:#0a0b10;cursor:pointer;white-space:nowrap}#comp .bk i{font-style:normal;font-size:22px;color:#4a4e58;margin-left:12px}#comp .bk:hover{background:#dfe2e8}#comp .st .mo{flex:none;color:#0c1e8c}`;

export default function install(G) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'comp'; document.body.append(el);
  const TABS = [['bonuses', 'Bonuses'], ['chairs', 'Office chairs'], ['people', 'Personnel files'], ['report', 'Annual report']];
  let tab = 'bonuses', sel = 0, onClose = null, raf = 0, padHeld = {}, padT = 0, spin = 0, pad = false, last = 0;
  const S = () => G.save, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clock = s => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '-';
  const got = b => !!S().ach[b.id], cols = () => ({ bonuses: 9, chairs: 4, people: 1, report: 1 }[tab]);
  const people = () => (G.employees || []).filter(e => S().fought[e.id] || (!e.secret && !e.finale));
  const count = () => ({ bonuses: BONUSES.length, chairs: G.chairs?.list.length || 0, people: people().length, report: 0 }[tab]);
  const nGot = () => BONUSES.filter(got).length;
  const progress = id => { const s = S(), c = G.run?.beaten || 0; return { tenruns: [s.runs, 10], lose10: [s.losses, 10], win3: [s.wins, 3], road_show: [Math.round(s.metres || 0), 5000, ' m'], facilities: [s.broken || 0, 200], three: [Math.max(s.best, c), 3], five: [Math.max(s.best, c), 5], seven: [Math.max(s.best, c), 7], lose_six: [Object.keys(s.lostTo || {}).length, 6], chairs: [Object.keys(s.flags.chairsUsed || {}).length, 4], everyone: (() => { const a = (G.employees || []).filter(e => !e.secret && !e.guest && !e.finale); return [a.filter(e => s.beaten[e.id]).length, a.length]; })(), features1: (() => { const a = (G.attacks?.[1] || []).filter(x => x.btn || x.slot); return [a.filter(x => s.atk[x.id]?.hit).length, a.length]; })(), features2: (() => { const a = (G.attacks?.[2] || []).filter(x => x.btn || x.slot); return [a.filter(x => s.atk[x.id]?.hit).length, a.length]; })() }[id]; };

  const tenure = e => { const y = e.years; if (!Number.isFinite(y) || y === 0) return 'Not on the payroll.'; if (y < .06) return 'With the company for a few days.'; if (y < 1) { const m = Math.max(1, Math.round(y * 12)); return `With the company for ${m} ${m === 1 ? 'month' : 'months'}.`; } return `With the company for ${y} ${y === 1 ? 'year' : 'years'}.`; };
  function side() {
    if (tab === 'bonuses') {
      const b = BONUSES[sel], g = got(b), hide = b.s && !g, p = !g && progress(b.id);
      return `<div class="big"><img src="${iconURL(hide ? '?' : b.id, 160, !g)}"></div><h2>${hide ? 'Undisclosed' : esc(b.n)}</h2><div class="amt">${money(b.$)}</div><div class="tier">${TIER_NAME[b.t]} bonus</div><div class="how">${hide ? 'The committee does not wish to comment.' : esc(b.how)}</div>${p && p[1] ? `<div class="how" style="color:#ffd94a">${Math.min(p[0], p[1])} of ${p[1]}${p[2] || ''}</div>` : ''}${g ? `<div class="memo">${esc(b.memo)}</div>` : ''}<div class="foot">${g ? 'Approved on ' + new Date(S().ach[b.id]).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not approved yet'}</div>`;
    }
    if (tab === 'chairs') { const c = G.chairs.list[sel], o = G.chairs.isOpen(c.id); return `<canvas width="320" height="320" id="comp-pv"></canvas><h2>${o ? esc(c.n) : 'Not in stock'}</h2><div class="how">${esc(c.how)}</div>${o ? `<div class="memo">${esc(c.d)}</div>` : ''}<div class="foot">${o ? (G.chairs.current() === c.id ? 'You are sitting on it.' : 'Press Enter to sit down.') : 'Facilities will deliver it when you have earned it.'}</div>`; }
    if (tab === 'people') { const e = people()[sel]; if (!e) return ''; const s = S(), met = s.fought[e.id]; return `<h2 style="margin-top:0">${met ? esc(e.name) : 'Not met yet'}</h2><div class="tier" style="--t:#ffd94a">${met ? esc(e.title) : 'File sealed'}</div><div class="how">${met ? tenure(e) : 'Meet them once and you may read their file.'}</div>${met ? `<div class="how" style="margin-top:16px">Fights: ${met}<br>Laid off again: ${s.beaten[e.id] || 0}<br>Took your chair: ${s.lostTo[e.id] || 0}<br>Fastest: ${clock(s.fastest[e.id])}</div><div class="memo">${esc((e.file || e.bio || e.desc || e.lines?.die?.[0] && `Last words: “${typeof e.lines.die[0] === 'string' ? e.lines.die[0] : e.lines.die[0].text || ''}”`) || '')}</div>` : ''}<div class="foot">Confidential. Do not reply all.</div>`; }
    return `<h2 style="margin-top:0">Letter to the shareholders</h2><div class="memo">${esc(letter())}</div><div class="foot">Will Portcullis<br>Chairman, CEO and only shareholder present</div>`;
  }
  function letter() { const s = S(); if (!s.runs) return 'Nothing has happened yet. Expectations are high.'; if (s.wins) return `This year we reduced headcount to one. It took ${s.runs} ${s.runs === 1 ? 'attempt' : 'attempts'}. We consider this a success and have started hiring.`; if (s.losses > 12) return `We replaced our CEO ${s.losses} times this year and learned something each time. Mostly names.`; return `It was a year of change. ${s.losses} ${s.losses === 1 ? 'person' : 'people'} took my chair. I took it back. The outlook remains strong.`; }
  function main() {
    const s = S();
    if (tab === 'bonuses') return `<div class="grid">${BONUSES.map((b, i) => { const g = got(b); return `<div class="cell${g ? '' : ' off'}${i === sel ? ' sel' : ''}" data-i="${i}"><img src="${iconURL(b.s && !g ? '?' : b.id, 64, !g)}"><b>${b.s && !g ? '???' : esc(b.n)}</b></div>`; }).join('')}</div>`;
    if (tab === 'chairs') return `<div class="chairs">${(G.chairs?.list || []).map((c, i) => { const o = G.chairs.isOpen(c.id), p = !o && c.p?.(s); return `<div class="chc up${i === sel ? ' sel' : ''}" data-i="${i}"><canvas width="226" height="226" data-c="${c.id}"></canvas>${o ? esc(c.n) : '???'}<small>${o ? '' : esc(c.how)}</small>${p ? `<div class="bar"><i style="width:${Math.min(100, p[0] / p[1] * 100)}%"></i></div>` : ''}${G.chairs.current() === c.id ? '<div class="in">In use</div>' : ''}</div>`; }).join('')}</div>`;
    if (tab === 'people') return `<table><tr><th>Name</th><th>Job</th><th class="r">Fights</th><th class="r">Laid off</th><th class="r">Took your chair</th><th class="r">Fastest</th></tr>${people().map((e, i) => { const m = s.fought[e.id]; return `<tr data-i="${i}" class="${i === sel ? 'sel' : ''}"><td>${m ? esc(e.name) : '???'}</td><td>${m ? esc(e.title) : '-'}</td><td class="r">${m || '-'}</td><td class="r">${s.beaten[e.id] || '-'}</td><td class="r">${s.lostTo[e.id] || '-'}</td><td class="r">${clock(s.fastest[e.id])}</td></tr>`; }).join('')}</table>`;
    const fav = Object.entries(s.atk || {}).sort((a, b) => (b[1].hit || 0) - (a[1].hit || 0))[0], nem = Object.entries(s.lostTo || {}).sort((a, b) => b[1] - a[1])[0], nm = id => (G.employees || []).find(e => e.id === id)?.name || id;
    const k = (v, t) => `<div class="kpi dn"><b>${esc(v)}</b>${esc(t)}</div>`;
    return `<div class="rep">${k(money(s.bonus || 0), 'your compensation')}${k(s.runs || 0, 'announcements made')}${k(Object.values(s.beaten).reduce((a, b) => a + b, 0), 'people laid off twice')}${k(s.wins || 0, 'times alone at last')}${k(s.losses || 0, 'times replaced')}${k(s.best || 0, 'most in one run')}${k(fav ? G.attackById?.(fav[0])?.name || fav[0] : '-', fav ? `favourite tool, ${fav[1].hit || 0} hits` : 'favourite tool')}${k(nem ? nm(nem[0]) : '-', nem ? `took your chair ${nem[1]} times` : 'took your chair most often')}${k(Math.round(s.metres || 0) + ' m', 'rolled on this carpet')}</div><table><tr><th>Run</th><th>Beaten</th><th>Ended by</th><th class="r">Time</th></tr>${[...(s.history || [])].reverse().slice(0, 12).map(h => `<tr><td>${h.n}</td><td>${h.beaten}</td><td>${h.won ? 'Nobody. You won.' : esc(nm(h.killer))}</td><td class="r">${clock(h.time)}</td></tr>`).join('') || '<tr><td colspan="4">No runs yet.</td></tr>'}</table>`;
  }
  function render(keep) {
    const top = keep ? el.querySelector('.main')?.scrollTop : 0;
    el.innerHTML = `<div class="win"><div class="tb"><img src="${iconURL('close', 32)}">Compensation - W. Portcullis<b class="up" data-x>x</b></div><div class="tabs">${TABS.map(([id, n]) => `<div data-tab="${id}" class="${id === tab ? 'on' : ''}">${n}</div>`).join('')}<s>${pad ? 'LB / RB' : 'Q / E'} to switch</s></div><div class="body"><div class="side dn"></div><div class="main dn">${main()}</div></div><div class="st"><div>${nGot()} of ${BONUSES.length} bonuses approved</div><div class="mo"></div><div>Total: ${money(S().bonus || 0)}</div>${tab === 'chairs' ? `<div class="keys">${pad ? 'A' : 'Enter'}: sit down</div>` : ''}<button class="bk up" data-x tabindex="-1">Back<i>${pad ? 'B' : 'Backspace'}</i></button></div></div>`;
    if (top) el.querySelector('.main').scrollTop = top; paint(); cue();
    if (tab === 'chairs') el.querySelectorAll('canvas[data-c]').forEach((c, i) => { const go = () => { try { G.chairs.preview(c.dataset.c, c, 2.55, !G.chairs.isOpen(c.dataset.c)); } catch (e) { G.err?.('chair preview', e); } }; setTimeout(go, 20 + i * 25); });
  }
  // the list goes on below the edge: say so, browsers often hide the scrollbar
  function cue() { const m = el.querySelector('.main'), c = el.querySelector('.mo'); if (!m || !c) return; const all = m.scrollHeight - m.clientHeight; c.style.display = all > 8 ? '' : 'none'; c.textContent = all - m.scrollTop > 8 ? '▼ more below' : '▲ more above'; }
  el.addEventListener('scroll', cue, true);
  function paint() {
    const sd = el.querySelector('.side'); if (!sd) return; sd.style.setProperty('--t', tab === 'bonuses' ? TIER[BONUSES[sel].t] : '#ffd94a'); sd.innerHTML = side();
    el.querySelectorAll('[data-i]').forEach(x => x.classList.toggle('sel', +x.dataset.i === sel)); el.querySelector('.main .sel')?.scrollIntoView?.({ block: 'nearest' });
  }
  const pick = i => { const n = count(); if (!n) { const m = el.querySelector('.main'); m && (m.scrollTop += (i > sel ? 90 : -90)); return; } i = Math.max(0, Math.min(n - 1, i)); if (i !== sel) { sel = i; G.sfx?.('uiMove', { vol: .35 }); paint(); } };
  const go = d => { const i = TABS.findIndex(t => t[0] === tab); setTab(TABS[(i + d + TABS.length) % TABS.length][0]); };
  const setTab = t => { tab = t; sel = t === 'chairs' ? Math.max(0, G.chairs?.list.findIndex(c => c.id === G.chairs.current()) ?? 0) : 0; G.sfx?.('uiTab', { vol: .4 }); render(); };
  const enter = () => { if (tab === 'chairs' && G.chairs) { const c = G.chairs.list[sel]; if (G.chairs.equip(c.id)) render(true); else G.sfx?.('uiDeny', { vol: .5 }); } };
  const act = a => { const c = cols(); if (a === 'back') close(); else if (a === 'ok') enter(); else if (a === 'l') pick(sel - 1); else if (a === 'r') pick(sel + 1); else if (a === 'u') pick(tab === 'report' ? sel - 1 : sel - c); else if (a === 'd') pick(sel + c); else if (a === 'tl') go(-1); else if (a === 'tr') go(1); };
  const KEYS = { Escape: 'back', Backspace: 'back', Enter: 'ok', Space: 'ok', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyQ: 'tl', KeyE: 'tr', Tab: 'tr' };
  addEventListener('keydown', e => { if (!G.bonusesOpen) return; e.stopImmediatePropagation(); e.preventDefault(); const a = KEYS[e.code]; if (a) { if (pad) { pad = false; } act(e.shiftKey && a === 'tr' ? 'tl' : a); } }, true);
  addEventListener('keyup', e => { if (G.bonusesOpen) e.stopImmediatePropagation(); }, true);
  for (const ev of ['mousedown', 'mouseup', 'click', 'pointerdown', 'pointerup', 'wheel', 'mousemove', 'contextmenu']) el.addEventListener(ev, e => e.stopPropagation());
  el.addEventListener('mouseover', e => { const c = e.target.closest?.('[data-i]'); if (c && G.bonusesOpen) pick(+c.dataset.i); });
  el.addEventListener('click', e => { const t = e.target; if (t.closest('[data-x]')) return close(); const tb = t.closest('[data-tab]'); if (tb) return setTab(tb.dataset.tab); const c = t.closest('[data-i]'); if (c) { pick(+c.dataset.i); enter(); } });
  function loop(now) {
    if (!G.bonusesOpen) return; raf = requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now;
    el.style.setProperty('--z', Math.min(innerWidth / 1640, innerHeight / 960).toFixed(3));
    const p = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected);
    if (p) { const b = i => p.buttons[i]?.pressed, x = p.axes[0] || 0, y = p.axes[1] || 0, d = { back: b(1), ok: b(0), l: b(14) || x < -.55, r: b(15) || x > .55, u: b(12) || y < -.55, d: b(13) || y > .55, tl: b(4), tr: b(5) }; for (const k in d) { if (d[k]) { if (!padHeld[k]) { padHeld[k] = now + 380; if (!pad) { pad = true; render(true); } act(k); if (!G.bonusesOpen) return; } else if ('lrud'.includes(k) && now > padHeld[k]) { padHeld[k] = now + 95; act(k); } } else padHeld[k] = 0; } }
    if (tab === 'chairs' && (loop.n = (loop.n || 0) + 1) % 2 === 0) { spin += dt * 1.6; const c = el.querySelector('#comp-pv'), h = G.chairs?.list[sel]; if (c && h) try { G.chairs.preview(h.id, c, 2.55 + spin, !G.chairs.isOpen(h.id)); } catch (e) { G.err?.('chair preview', e); } }
  }
  function close() { if (!G.bonusesOpen) return; G.bonusesOpen = false; el.className = ''; el.innerHTML = ''; cancelAnimationFrame(raf); G.sfx?.('uiBack', { vol: .4 }); const f = onClose; onClose = null; setTimeout(() => f?.(), 60); }
  G.openBonuses = (cb, o = {}) => { onClose = cb || null; tab = TABS.some(t => t[0] === o.tab) ? o.tab : 'bonuses'; sel = 0; spin = 0; pad = (G.menu?.nav?.open ? G.menu.nav.device : G.input?.device) === 'pad'; G.bonusesOpen = true; last = performance.now(); const p = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected); padHeld = {}; if (p) for (const k of ['back', 'ok']) padHeld[k] = p.buttons[k === 'ok' ? 0 : 1]?.pressed ? Infinity : 0; if (document.pointerLockElement) document.exitPointerLock(); el.className = 'on'; el.style.setProperty('--z', Math.min(innerWidth / 1640, innerHeight / 960).toFixed(3)); render(); raf = requestAnimationFrame(loop); };
  G.closeBonuses = close;
}
