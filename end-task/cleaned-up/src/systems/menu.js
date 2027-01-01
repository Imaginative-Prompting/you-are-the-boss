// MENU (S94): the title, practice, controls, move list, personnel files, settings, Run…, pause.
// The front is a soulslike; everything that opens from it is PANEFUL 95. Keyboard, mouse and controller, all through src/ui/kit.js
import { h, icon, iconURL, style, win, btn, check, radio, slider, tabs, createNav } from '../ui/kit.js';

const CSS = `
#menu .title{position:absolute;inset:0;opacity:0;transition:opacity .7s}
#menu .title.on{opacity:1}
#menu .title::before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(3,4,9,.93) 0,rgba(3,4,9,.72) 24%,rgba(3,4,9,.28) 46%,transparent 62%),linear-gradient(0deg,rgba(3,4,9,.85) 0,transparent 26%),linear-gradient(180deg,rgba(3,4,9,.5) 0,transparent 20%)}
#menu .title.start::before{background:radial-gradient(ellipse 62% 62% at 50% 44%,transparent 30%,rgba(3,4,9,.62) 78%,rgba(3,4,9,.92) 100%),linear-gradient(0deg,rgba(3,4,9,.88) 0,rgba(3,4,9,.42) 34%,transparent 56%)}
#menu .dip{position:absolute;inset:0;background:#030409;opacity:0;pointer-events:none}
#menu .logo{position:absolute;left:calc(var(--u)*112);top:calc(var(--u)*150);transition:transform .5s cubic-bezier(.2,.7,.2,1),opacity .3s}
#menu .logo h1{margin:0;font:500 calc(var(--u)*158)/.95 'Cinzel',serif;letter-spacing:.035em;white-space:nowrap;background:linear-gradient(178deg,#fffaf0 8%,#e9dcc0 38%,#a8936a 58%,#f4e7c8 76%,#8a7650 98%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 calc(var(--u)*3) calc(var(--u)*2) rgba(0,0,0,.8)) drop-shadow(0 0 calc(var(--u)*34) rgba(120,170,255,.28));position:relative}
#menu .logo h1 span{display:inline-block}
#menu .logo .sheen{position:absolute;inset:0;font:inherit;letter-spacing:inherit;background:linear-gradient(100deg,transparent 42%,rgba(255,255,255,.95) 50%,transparent 58%) no-repeat;background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:sheen 7s ease-in-out infinite}
@keyframes sheen{0%,55%{background-position:130% 0}85%,100%{background-position:-60% 0}}
#menu .rule{display:flex;align-items:center;gap:calc(var(--u)*18);margin:calc(var(--u)*16) 0 calc(var(--u)*10);width:calc(var(--u)*850)}
#menu .rule i{flex:1;height:1px;background:linear-gradient(90deg,transparent,#cbb88c 30%,#cbb88c)}
#menu .rule i:last-child{background:linear-gradient(270deg,transparent,#cbb88c 30%,#cbb88c)}
#menu .tag{font:italic 500 calc(var(--u)*33)/1.2 'Cormorant',serif;color:#d8cfb8;letter-spacing:.02em;width:calc(var(--u)*850);text-align:center;text-shadow:0 1px 8px #000,0 0 calc(var(--u)*16) rgba(3,4,9,.95),0 0 calc(var(--u)*34) rgba(3,4,9,.9)}
#menu .list{position:absolute;left:calc(var(--u)*112);top:calc(var(--u)*478);width:calc(var(--u)*760)}
#menu .mi{display:flex;align-items:center;height:calc(var(--u)*54);padding-left:calc(var(--u)*46);font:500 calc(var(--u)*28)/1 'Cinzel',serif;letter-spacing:.13em;color:#a49d8c;position:relative;text-shadow:0 1px 6px #000;transition:color .12s,padding .16s}
#menu .mi small{font:500 calc(var(--u)*20) 'Cormorant',serif;letter-spacing:.04em;margin-left:calc(var(--u)*18);color:#857f70;text-transform:none}
#menu .mi.foc{color:#fff8e6;padding-left:calc(var(--u)*62);text-shadow:0 0 calc(var(--u)*22) rgba(255,214,140,.65),0 1px 4px #000}
#menu .mi::before{content:'';position:absolute;left:0;right:22%;top:12%;bottom:12%;opacity:0;background:linear-gradient(90deg,transparent,rgba(214,178,104,.26) 14%,rgba(214,178,104,.12) 55%,transparent);border-top:1px solid rgba(240,214,160,.35);border-bottom:1px solid rgba(240,214,160,.35);mask-image:linear-gradient(90deg,transparent,#000 14%,#000 40%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 40%,transparent);transition:opacity .15s}
#menu .mi.foc::before{opacity:1}
#menu .mi .cur{position:absolute;left:calc(var(--u)*18);top:50%;width:calc(var(--u)*22);height:calc(var(--u)*34);margin-top:calc(var(--u)*-15);opacity:0}
#menu .mi.foc .cur{opacity:1;animation:nudge 1.1s steps(2) infinite}
@keyframes nudge{50%{transform:translateX(calc(var(--u)*5))}}
#menu .desc{position:absolute;left:calc(var(--u)*158);top:calc(var(--u)*950);font:italic 500 calc(var(--u)*27) 'Cormorant',serif;color:#d9cfb6;text-shadow:0 1px 6px #000;white-space:nowrap}
#menu .legal{position:absolute;right:calc(var(--u)*60);bottom:calc(var(--u)*34);text-align:right;font:500 calc(var(--u)*19)/1.45 'Cormorant',serif;color:#a29b8a;letter-spacing:.03em;text-shadow:0 1px 5px #000}
#menu .legal b{font-weight:600;color:#d8cfb8}
#menu .any{position:absolute;left:0;right:0;bottom:calc(var(--u)*150);text-align:center;font:400 calc(var(--u)*40) 'VT323',monospace;letter-spacing:.06em;color:#fff;text-shadow:0 0 calc(var(--u)*18) rgba(80,140,255,.9)}
#menu .any i{display:inline-block;width:.55em;height:.12em;background:#fff;margin-left:.15em;animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
#menu .start .list,#menu .start .desc,#menu .start .legal{opacity:0}
#menu .start .logo{transform:translate(calc(50vw - var(--u)*537),calc(var(--u)*200))}
#menu .start .tag{color:#f6eed8;padding:calc(var(--u)*5) 0 calc(var(--u)*8);background:linear-gradient(90deg,transparent 4%,rgba(3,4,9,.8) 24%,rgba(3,4,9,.8) 76%,transparent 96%)}
#menu .title .list,#menu .title .desc,#menu .title .legal{transition:opacity .5s}
#menu .hintbar{z-index:5;transition:opacity .2s}
html.winopen #hud{opacity:0!important}
#menu .away .logo,#menu .away .list,#menu .away .desc,#menu .away .legal{opacity:.0}
#menu .away [data-f]{pointer-events:none}
#menu .smear{position:absolute;left:0;top:0;pointer-events:none}
#menu canvas.cards{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#menu .black{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s}
#menu .black.on{opacity:1}
/* controls */
#menu .kb{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*7) calc(var(--u)*26)}
#menu .kr{display:flex;align-items:center;gap:calc(var(--u)*14);min-height:calc(var(--u)*43);border-bottom:1px solid #a9a69e}
#menu .kr>span:first-child{width:calc(var(--u)*118);display:flex;justify-content:center;flex:none}
#menu .kr.foc{background:#0a1f8a;color:#fff}
#menu .kr em{font-style:normal;opacity:.65;margin-left:auto;font-size:.86em}
#menu .rules{display:grid;grid-template-columns:1fr 1fr 1fr;gap:calc(var(--u)*14)}
#menu .rules>div{background:#ffffe1;box-shadow:0 0 0 calc(var(--u)*1.5) #000,calc(var(--u)*5) calc(var(--u)*5) 0 rgba(0,0,0,.25);padding:calc(var(--u)*13) calc(var(--u)*15);line-height:1.32;font-size:calc(var(--u)*18.5)}
#menu .rules b{display:block;font-size:calc(var(--u)*21);margin-bottom:calc(var(--u)*4)}
/* the sheet */
#menu .xl{display:grid;grid-template-columns:calc(var(--u)*128) repeat(4,1fr);background:#8d8a83;gap:1px;box-shadow:var(--in);padding:calc(var(--u)*3);font-size:calc(var(--u)*17.5)}
#menu .xl>div{background:#fff;padding:calc(var(--u)*7) calc(var(--u)*9);min-height:calc(var(--u)*108);overflow:hidden}
#menu .xl>.hd{background:#c6c3bb;min-height:0;display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*8);box-shadow:var(--out);font-weight:700;padding:calc(var(--u)*5)}
#menu .xl .atk{padding:calc(var(--u)*2) calc(var(--u)*4);font-weight:700;line-height:1.2;text-transform:uppercase}
#menu .xl .atk.foc{background:#0a1f8a;color:#fff}
#menu .xl .atk.lock{text-transform:none;color:#9a978f;font-weight:400;font-style:italic}
#menu .xl .atk.lock.foc{color:#dcd9d0}
#menu .fx{display:flex;background:#fff;box-shadow:var(--in);min-height:calc(var(--u)*64);align-items:center;padding:calc(var(--u)*8) calc(var(--u)*14);gap:calc(var(--u)*14);line-height:1.3}
#menu .fx i{font:italic 700 calc(var(--u)*24) 'Cormorant',serif;color:#777}
#menu .chart{display:flex;align-items:flex-end;gap:calc(var(--u)*4);height:calc(var(--u)*92);background:#fff;box-shadow:var(--in);padding:calc(var(--u)*9)}
#menu .chart div{flex:1;max-width:calc(var(--u)*26);background:#0a1f8a;min-height:calc(var(--u)*3)}
#menu .chart div.won{background:#2b8a3e}
#menu input.run{width:100%;height:calc(var(--u)*42);border:0;box-shadow:var(--in);font:400 calc(var(--u)*21) 'PanefulUI',Arial;padding:0 calc(var(--u)*12);outline:none;pointer-events:auto;user-select:text;background:#fff;color:#000}
#menu .tcall{position:absolute;left:50%;top:calc(var(--u)*92);transform:translateX(-50%);background:#ffffe1;color:#000;box-shadow:0 0 0 calc(var(--u)*1.5) #000;padding:calc(var(--u)*6) calc(var(--u)*16);font-size:calc(var(--u)*18);display:none;gap:calc(var(--u)*12);align-items:center;white-space:nowrap}
#menu .tcall.on{display:flex}
`;
const CURSOR = '<svg class="cur" viewBox="0 0 26 38" shape-rendering="crispEdges"><path d="M2 2V32L9 25L13 36L18 34L14 23H24Z" fill="#fff" stroke="#000" stroke-width="2.4"/></svg>';
const PANE = '<svg width="40" height="40" viewBox="0 0 40 40" style="width:calc(var(--u)*38);height:calc(var(--u)*38)"><g fill="none" stroke="#e6d6ac" stroke-width="2"><rect x="3" y="3" width="34" height="34"/><path d="M20 3V37M3 20H37"/></g><path d="M20 20L26 25L24 29L31 31L37 37M26 25L33 22M24 29L22 35" fill="none" stroke="#fff6dc" stroke-width="1.3"/><rect x="4" y="4" width="15" height="15" fill="#8fc4ff" opacity=".28"/></svg>';

const DIRS = [['n', 'no direction'], ['f', '↑  forward'], ['s', '←→  side'], ['b', '↓  back']];
const BTNS = [['light', 'Light'], ['heavy', 'Heavy'], ['range', 'Range'], ['room', 'Room']];
const SHOTS = [
  { d:12, a:[2.5, 1.35, 5.0], b:[1.7, 1.6, 4.1], y:1.75, yaw:.30, fov:33 },
  { d:9, a:[-2.6, .5, 3.0], b:[-1.9, .72, 3.5], y:1.75, yaw:.31, fov:40 },
  { d:10, a:[-2.2, 2.55, -4.9], b:[-1.4, 2.35, -4.3], y:1.75, yaw:.30, fov:42 },
  { d:8, a:[1.15, 1.9, 2.55], b:[.85, 1.98, 2.15], y:2.0, yaw:.26, fov:32 },
];
let G, nav, root, titleEl, listEl, descEl, dip, black, hintEl, tcall, sys, T = { on:false, shot:0, t:0, idle:0, started:false }, pausedByMe = false, closedAt = 0, cards = null, fovWas = 50;
const V = () => G.save.settings;
const SND = { ui_ok:'ui_select', ui_error:'ui_deny' };
const snd = n => { try { G.sfx?.(SND[n] || n, { vol:.7, bus:'ui' }); } catch {} };
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;' })[c]);
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// everybody's own face from the call, as coarse as an icon; until the call has one: somebody, but not the boss
const face = (e, px) => { const p = G.tiles?.photo?.(e.id); if (!p?.width) return icon('staff', px); const c = h('canvas', { class:'pxi', width:26, height:26, style:`width:calc(var(--u)*${px});height:calc(var(--u)*${px})` }); try { const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p, 14, 4, 100, 100, 0, 0, 26, 26); } catch { return icon('staff', px); } return c; };
const NM = e => String(e?.name || e?.id || '').toUpperCase();
const years = y => y == null ? '' : y < .02 ? plural(Math.max(1, Math.floor(y * 365)), 'day') : y < 1 ? Math.max(1, Math.round(y * 12)) + ' mo.' : (Math.round(y * 10) / 10) + ' yrs';

// ---------------------------------------------------------------- settings
const DEF = { vol:.9, music:.7, sfx:1, voice:1, shake:1, flash:1, quality:'auto', sens:1, invertY:false, subtitles:true, rumble:true, cbTelegraph:false, helper:true };
function initSettings() {
  const s = G.save.settings ||= G.save.opts || {}; for (const k in DEF) if (s[k] === undefined) s[k] = DEF[k]; G.save.opts = s; applySettings();
}
function applySettings() {
  const s = V(); s.master = s.vol;
  try { G.bus.emit('settings', s); G.saveNow?.(); } catch {}
}
const S = k => [() => V()[k], v => { V()[k] = v; applySettings(); }];

function openSettings() {
  const page = [
    { label:'Sound', body:() => [slider('Everything', ...S('vol')), slider('Music', ...S('music')), slider('Blows and noise', ...S('sfx')), slider('Voices', ...S('voice')), check('Subtitles (people in meetings mumble)', ...S('subtitles'))] },
    { label:'Display', body:() => [h('div', { class:'pgrp' }, h('i', {}, 'Picture quality'),
        radio('Automatic', 'auto', ...S('quality'), { sub:'Keeps the frame rate up by itself' }), radio('High', 'high', ...S('quality'), { sub:'For machines the company never bought' }), radio('Low', 'low', ...S('quality'), { sub:'Company laptop' })),
      slider('Camera shake', ...S('shake')), slider('Flashes', ...S('flash')), check('High-contrast warnings on the floor', ...S('cbTelegraph'))] },
    { label:'Input', body:() => [slider('Mouse and stick speed', ...S('sens'), { min:.3, max:2, step:.1, fmt:v => v.toFixed(1) + '×' }), check('Invert vertical look', ...S('invertY')), check('Controller vibration', ...S('rumble')), check('The Helpful Assistant may interrupt', ...S('helper'), { hint:'You will miss it. It will not miss you.' })] },
  ];
  const tb = tabs(page.map(p => ({ label:p.label, body:() => h('div', { style:'display:flex;flex-direction:column;gap:calc(var(--u)*11)' }, p.body()) })));
  desk({ title:'Settings', icon:'gear', w:760, ht:560, body:[tb], note:'Changes are applied at once. Nobody was consulted.', buttons:[btn('Back', back, { big:true })] });
}

// ---------------------------------------------------------------- windows on the desk
function back() { const s = nav.pop(); setTimeout(() => s?.el.remove(), 0); s?.after?.(); refresh(); }
function desk(o, extra = {}) {
  const w = win({ ...o, close:() => { snd('ui_back'); (extra.back || back)(); } });
  const el = h('div', { class:'desk on ' + (extra.cls || '') }, h('div', { class:'shade' }), w);
  root.append(el); nav.push({ el, back, ...extra }); snd('ui_open'); refresh(); return el;
}
function refresh() {
  const deep = nav.stack.length > (T.on ? 1 : 0); titleEl.classList.toggle('away', deep && T.on);
  if (G.input) G.input.blocked = nav.open || !!G.state?.match?.(/title/);
  document.documentElement.classList.toggle('winopen', nav.open && !T.on);
  hintDraw();
}
function box(title, text, buttons, o = {}) {
  return desk({ title, icon:o.icon || 'warn', w:o.w || 640, body:[h('div', { class:'pw-r', style:'align-items:flex-start;line-height:1.4;font-size:calc(var(--u)*20)' }, icon(o.icon || 'warn', 52), h('div', { html:text }))], buttons:buttons || [btn('OK', back, { big:true, first:true })] }, o);
}
let hintKey = '';
function hintDraw() {
  const on = nav.open && !nav.top.ext && (T.started || !T.on); hintEl.style.opacity = on ? 1 : 0; if (!on) return;
  const dev = nav.device === 'pad' ? 'pad' : 'kbm', sub = nav.stack.length > 1 || !T.on, tabbed = sub && [...nav.top.el.querySelectorAll('.ptabs')].length > 0, wait = !!nav.top.any, typing = !!nav.top.el.querySelector('input'), pz = pausedByMe && nav.stack.length === 1;
  const k = [dev, sub, tabbed, wait, pz, typing].join(); if (k === hintKey) return; hintKey = k;
  const g = a => { try { return G.input.glyphHTML(a, 26, dev); } catch { return a; } };
  const out = dev === 'pad' || typing ? g('back') : `${g(pz ? 'P' : 'BACKSPACE')} or ${g('back')}`;
  hintEl.innerHTML = wait ? `<span>${g('back')} ${dev === 'pad' ? 'Back' : 'Leave it as it is'}</span>` : `<span>${dev === 'pad' ? '✛' : sub ? '↑ ↓ ← →' : '↑ ↓'} Choose</span><span>${g('ok')} OK</span>` + (sub ? `<span>${out} ${pz ? 'Back to the fight' : 'Back'}</span>` : '') + (tabbed ? `<span>${dev === 'pad' ? 'LB / RB' : g('Q') + ' ' + g('E')} Tab</span>` : '');
}

// ---------------------------------------------------------------- controls + moves
const ROWS = [['move', 'Roll the chair'], ['light', 'Light attack: quick'], ['heavy', 'Heavy attack: slow, hurts'], ['range', 'Range attack: missiles, discs, cards'], ['room', 'Room attack: wrecks the office'], ['kick', 'Push off'], ['spin', 'Spin'], ['ult', 'Escalate, when the bar is full'], ['pause', 'Pause'], ['meeting', 'Look at the meeting']];
const ALSO = { light:'KeyJ', heavy:'KeyK', pause:'KeyP' }, FIXED = ['move', 'pause', 'meeting', 'T', 'F2', 'L3+R3'];
function keysPage(dev) {
  const I = G.input, rows = (I.controls || ROWS).filter(r => !String(r[0]).startsWith('+')).concat(dev === 'pad' ? [['meeting', 'Hold: Task Manager'], ['L3+R3', 'Print Screen: take a picture']] : [['T', 'Task Manager'], ['F2', 'Print Screen: take a picture']]);
  const gl = a => { try { const x = dev === 'kbm' && ALSO[a]; return I.glyphHTML(a, 29, dev) + (x && I.bindings?.[x]?.includes(a) ? `<i style="font-style:normal;margin:0 calc(var(--u)*5)">/</i>` + I.glyphHTML(x.slice(3), 29, dev) : ''); } catch { return esc(a); } };
  return h('div', { style:'display:flex;flex-direction:column;gap:calc(var(--u)*15)' },
    h('div', { class:'kb' }, rows.map(([a, t]) => { const can = dev === 'kbm' && I.rebind && !FIXED.includes(a); return h('div', { class:'kr', 'data-f':can && '1', onclick:can && (() => askKey(a, t)) }, h('span', { html:gl(a) }), h('span', {}, t), can && h('em', {}, 'change')); })),
    h('div', { class:'rules' },
      h('div', { html:`<b>Tap = now. Hold = wait.</b>Hold an attack button and the swing hangs in the air. Let go when they have already rolled. They always roll early.` }),
      h('div', { html:`<b>Direction + button</b>Four buttons, and each does something else with forward, back or side. That is ${plural(G.attacks[1].length + G.attacks[2].length, 'attack')} in all.` }),
      h('div', { html:`<b>They get tired. You don't.</b>Every dodge costs them stamina. Make them roll until the green bar is gone, then swing. And never let them drink in peace.` }),
      h('div', { html:`<b>Under your bar</b>Diamonds are focus: a good hit earns one, changing the attack in mid-swing costs one. Synergy: when it is full, escalate.` }),
      h('div', { html:`<b>Losing balance</b>Every blow you take shakes the chair. When it says so, one more and you tip over.` }),
      h('div', { html:`<b>The eyes under an attack</b>How well they know it by now. Three open eyes: do something else.` })));
}
let ctab = null;
const takenBy = (code, a) => { const x = G.input.takenBy?.(code, a); return x && ((G.input.controls || ROWS).find(r => r[0] === x)?.[1] || x); };
function askKey(a, t) {
  const say = h('div', { html:`Press the new key for<br><b>${esc(t)}</b><br><span style="opacity:.6">Esc leaves everything the way it is. It usually does.</span>` });
  desk({ title:'New key', icon:'keys', w:640, body:[h('div', { class:'pw-r', style:'align-items:center;line-height:1.4;min-height:calc(var(--u)*84)' }, icon('keys', 52), say)], buttons:[btn('Back', back)] },
    { any:e => { if (e.pad) { if (e.back) back(); return; } if (!e.code) return;
      if (e.code !== 'Escape' && e.code !== 'Backspace') {
        const who = takenBy(e.code, a); if (who) { snd('ui_error'); say.innerHTML = `That key is taken:<br><b>${esc(who)}</b><br><span style="opacity:.6">Press another one for ${esc(t.split(':')[0])}.</span>`; return; }
        try { G.input.rebind(a, e.code); snd('ui_ok'); } catch (err) { G.err?.('rebind', err); } }
      back(); ctab?.__redraw(); nav.focus(nav.items().find(x => x.textContent.includes(t)) || nav.items()[0], true); } });
}
function movesPage(phase) {
  const I = G.input, runs = G.save.runs || 0, fx = h('div', { style:'grid-area:1/1' }, 'Pick a cell.'), all = G.attacks[phase];
  /* the box is as high as its longest text from the start: when it grew, the table slid away under the mouse and the choice jumped to and fro */
  const says = (a, lock) => lock ? `<b>Update pending.</b> Will be installed at meeting ${a.unlock}. Do not turn off the building.` : `<b>${esc(String(a.name || a.id).toUpperCase())}</b> &nbsp;${esc(a.desc || '')}${a.tip && a.btn !== 'ult' ? `<br><span style="opacity:.7">${esc(a.tip)}</span>` : ''}`;
  const box = h('div', { style:'display:grid;flex:1;min-width:0;align-items:center' }, all.map(a => h('div', { style:'grid-area:1/1;visibility:hidden;pointer-events:none', 'aria-hidden':'true', html:says(a, false) })), fx);
  const grid = h('div', { class:'xl' }, h('div', { class:'hd' }, phase === 1 ? 'IN THE CHAIR' : 'HELPFUL'),
    BTNS.map(([b, n]) => h('div', { class:'hd' }, h('span', { html:(() => { try { return I.glyphHTML(b, 26, nav.device === 'pad' ? 'pad' : 'kbm'); } catch { return ''; } })() }), n)),
    DIRS.map(([d, dn]) => [h('div', { class:'hd', style:'font-weight:400' }, dn), BTNS.map(([b]) => h('div', {}, all.filter(a => (a.btn || 'light') === b && (a.dir || 'n')[0] === d).map(a => {
      const lock = a.unlock && a.unlock > runs && !G.practice;
      return h('div', { class:'atk ' + (lock ? 'lock' : ''), 'data-f':'1', __focus:() => { fx.innerHTML = lock ? `<b>Update pending.</b> Will be installed at meeting ${a.unlock}. Do not turn off the building.` : `<b>${esc(String(a.name || a.id).toUpperCase())}</b> &nbsp;${esc(a.desc || '')}${a.tip ? `<br><span style="opacity:.7">${esc(a.tip)}</span>` : ''}`; } }, lock ? 'Update pending' : (a.name || a.id));
    })))]));
  const ults = all.filter(a => a.btn === 'ult'); if (ults.length) grid.append(h('div', { class:'hd' }, h('span', { html:(() => { try { return I.glyphHTML('ult', 24, nav.device === 'pad' ? 'pad' : 'kbm'); } catch { return ''; } })() }), 'Escalate'), h('div', { style:'grid-column:span 4;display:flex;gap:calc(var(--u)*20);min-height:0' }, ults.map(a => h('div', { class:'atk', 'data-f':'1', __focus:() => { fx.innerHTML = `<b>${esc(String(a.name || a.id).toUpperCase())}</b> &nbsp;${esc(a.desc || '')}`; } }, a.name || a.id))));
  return h('div', { style:'display:flex;flex-direction:column;gap:calc(var(--u)*12)' }, h('div', { class:'fx' }, h('i', {}, 'ƒx'), box), grid);
}
function openControls(start = nav.device === 'pad' ? 1 : 0) {
  const tb = tabs([{ label:'Keyboard & mouse', body:() => keysPage('kbm') }, { label:'Controller', body:() => keysPage('pad') }, { label:'Attacks: first form', body:() => movesPage(1) }, { label:'Attacks: second form', body:() => movesPage(2) }], start); ctab = tb;
  desk({ title:'Controls', icon:start === 1 ? 'pad' : 'keys', w:1240, ht:896, body:[tb], note:'Four buttons, one direction, no regrets.', buttons:[G.input.rebind && btn('Reset keys', () => { G.input.rebind(); tb.__redraw(); }), btn('Back', back, { big:true, first:true })].filter(Boolean) });
}

// ---------------------------------------------------------------- practice
const P = { emp:0, from:'start', lock:true, stay1:false };
function openPractice() {
  const list = h('div', { class:'pin', style:'flex:1;height:calc(var(--u)*420)' }), info = h('div', { style:'min-height:calc(var(--u)*50);line-height:1.35;color:#33312c' });
  const E = G.employees.filter(e => !(e.secret || e.guest) || G.save.fought?.[e.id] || G.save.flags?.specials?.[e.id]); P.emp = Math.min(P.emp, Math.max(0, E.length - 1));
  E.forEach((e, i) => list.append(h('div', { class:'pl' + (i === P.emp ? ' sel' : ''), 'data-f':'1', onclick:() => { P.emp = i; [...list.children].forEach((c, k) => c.classList.toggle('sel', k === i)); show(e); }, __focus:() => show(e) }, face(e, 26), h('span', {}, NM(e)), h('span', { class:'r' }, (G.save.beaten?.[e.id] ? '' : G.save.fought?.[e.id] || G.save.lostTo?.[e.id] ? '' : 'not met yet · ') + years(e.years)))));
  const show = e => { info.innerHTML = `<b>${esc(NM(e))}</b>, ${esc(e.title || '')}${e.forces2 ? '. Good enough to see the second form.' : '.'}`; }; if (E[P.emp]) show(E[P.emp]);
  const stay = check('Stay in the first form', () => P.stay1, v => { P.stay1 = v; }, { off:() => P.from !== 'start' }), get = () => P.from, set = v => { P.from = v; stay.__draw(); };
  desk({ title:'Practice: make a test call', icon:'phone', w:1060, body:[
    h('div', { class:'pw-r' }, h('div', { style:'flex:1.15;display:flex;flex-direction:column;gap:calc(var(--u)*8)' }, h('span', {}, 'Who comes up?'), list, info),
      h('div', { style:'flex:1;display:flex;flex-direction:column;gap:calc(var(--u)*14)' },
        h('div', { class:'pgrp' }, h('i', {}, 'Start'), radio('From the beginning', 'start', get, set, { sub:'In the chair, full health' }), radio('At the change at half health', 'half', get, set, { sub:'It happens right away' }), radio('In the second form', 'p2', get, set, { sub:'No scene, straight in' })),
        h('div', { class:'pgrp' }, h('i', {}, 'Options'), check('Keep sending the same person', () => P.lock, v => { P.lock = v; }), stay,
          h('div', { style:'line-height:1.35;color:#33312c;padding:calc(var(--u)*4) calc(var(--u)*7)' }, 'In a test call you can\'t lose the chair. All updates are installed. Nothing is recorded, as far as you know.'))))],
    buttons:[btn('Start the call', () => startPractice(E[P.emp], E), { big:true, first:true, icon:'phone' }), btn('Back', back)] });
}
function startPractice(e, L = G.employees) {
  go(() => { const p2 = P.from === 'p2';
    G.start({ index:Math.max(0, L.indexOf(e)), list:L.slice(), phase:p2 ? 2 : 1, practice:{ p2, phase:p2 ? 2 : 1, immortal:true, lock:P.lock, stay1:P.stay1 && P.from === 'start', fromHalf:P.from === 'half', emp:e?.id } }); });
}

// ---------------------------------------------------------------- personnel files
function openFiles() {
  const s = G.save, met = e => (s.fought?.[e.id] || 0) + (s.beaten?.[e.id] || 0) + (s.lostTo?.[e.id] || s.deaths?.[e.id] || 0) > 0;
  const card = h('div', { class:'pin', style:'flex:1.2;padding:calc(var(--u)*20);line-height:1.45' });
  const show = e => { const m = met(e), b = s.beaten?.[e.id] || 0, l = s.lostTo?.[e.id] || s.deaths?.[e.id] || 0, f = s.fastest?.[e.id];
    card.innerHTML = m ? `<div style="display:flex;gap:calc(var(--u)*18);align-items:center"><img class="pxi" src="${iconURL('staff', 6)}" style="width:calc(var(--u)*96)"><div><b style="font-size:1.45em">${esc(e.name)}</b><br>${esc(e.title || '')}<br><span style="opacity:.65">${years(e.years)} with the company</span></div></div><hr style="border:0;border-top:1px solid #999;margin:calc(var(--u)*16) 0">Let go: <b>${b}×</b><br>Took your chair: <b>${l}×</b>${f ? `<br>Fastest exit interview: <b>${Math.floor(f)} s</b>` : ''}<br><br>${esc(e.file || e.bio || e.desc || e.lines?.taunt?.[0] && '“' + e.lines.taunt[0] + '”' || '')}${b >= 3 && (e.weak || e.tip) ? `<br><br><b>Weakness on file:</b> ${esc(e.weak || e.tip)}` : m && (e.weak || e.tip) ? `<br><br><span style="opacity:.6">Weakness: let them go ${plural(3 - b, 'more time')} to unseal.</span>` : ''}`
      : `<div style="display:flex;height:100%;align-items:center;justify-content:center;text-align:center;opacity:.6">This file is sealed.<br>You have never met this employee.<br>You signed the letter anyway.</div>`; };
  const list = h('div', { class:'pin', style:'flex:1;height:calc(var(--u)*430)' }, G.employees.filter(e => !(e.secret || e.guest) || met(e)).map(e => h('div', { class:'pl', 'data-f':'1', __focus:() => show(e), onclick:() => show(e) }, met(e) ? face(e, 26) : icon('folder', 26), h('span', {}, met(e) ? NM(e) : 'Sealed'), h('span', { class:'r' }, met(e) ? `${s.beaten?.[e.id] || 0} : ${s.lostTo?.[e.id] || s.deaths?.[e.id] || 0}` : ''))));
  const H = (s.history || []).slice(-30), top = Math.max(9, ...H.map(x => x.beaten || 0));
  desk({ title:'Personnel files', icon:'folder', w:1080, body:[h('div', { class:'pw-r' }, list, card),
    h('div', {}, h('div', { style:'margin-bottom:calc(var(--u)*6)' }, `People let go per meeting, last ${H.length || 0} meetings`), h('div', { class:'chart' }, H.length ? H.map(x => h('div', { class:x.won ? 'won' : '', style:`height:${6 + 94 * (x.beaten || 0) / top}%` })) : h('span', { style:'align-self:center;opacity:.6' }, 'No data. Hold a meeting.')))],
    note:`${plural(s.runs || 0, 'meeting')} · ${plural(s.wins || 0, 'win')} · best: ${plural(s.best || 0, 'person').replace('persons', 'people')} let go`, buttons:[btn('Back', back, { big:true })] });
}

// ---------------------------------------------------------------- Run…
const CMD = {
  help:() => box('Help', 'Known programs: <b>about, solitaire, format c:, bighead, calc, exit</b>.<br>There are others. IT was let go before they could write them down.', null, { icon:'run' }),
  about:() => box('About PANEFUL 95', '<b>PANEFUL 95</b><br>Version 4.00.950, for ever<br><br>This product is licensed to:<br><b>WILL PORTCULLIS</b><br>' + `${G.employees.length} users, 0 of them active<br><br>Memory: they remember everything.`, null, { icon:'pane' }),
  solitaire:() => { back(); cardCascade(14); },
  'format c:':() => box('Format', 'WARNING: everybody will lose everything they have worked for.<br>Proceed?', [btn('They already did', back, { big:true, first:true }), btn('Cancel', back)]),
  bighead:() => { const f = G.save.flags ||= {}; f.bighead = !f.bighead; G.saveNow?.(); box('Management training', f.bighead ? 'Egos have been resized. All of them.' : 'Egos are back to their contractual size.', null, { icon:'man' }); },
  calc:() => box('Calculator', `1 company − ${G.employees.length} employees =<br><b style="font-size:1.6em">1 bonus</b>`, null, { icon:'coin' }),
  exit:() => box('Shut down', 'It is now unsafe to turn off your company.', null, { icon:'pane' }),
};
CMD.files = () => { back(); openFiles(); }; CMD.demo = () => { back(); startDemo(); }; CMD.cards = CMD.solitaire; CMD.ver = CMD.about; CMD.format = CMD['format c:']; CMD['?'] = CMD.help;
function openRun() {
  const inp = h('input', { class:'run', spellcheck:'false', maxlength:'40', autocomplete:'off' });
  const go = () => { const c = inp.value.trim().toLowerCase(); if (!c) return back(); const ev = { code:c, handled:false }; G.bus.emit('runcode', ev);
    if (ev.handled) { back(); if (ev.text) box(ev.title || 'Run', ev.text, null, { icon:ev.icon || 'run' }); return; }
    if (CMD[c]) return CMD[c]();
    snd('ui_error'); box('Run', `Cannot find '<b>${esc(c)}</b>' or one of its components.<br>The person who knew where it was is in the lift.`); };
  desk({ title:'Run', icon:'run', w:640, body:[h('div', { class:'pw-r', style:'align-items:center;line-height:1.35' }, icon('run', 48), h('span', {}, 'Type the name of a program, a folder or a grievance, and PANEFUL will open it for you.')), inp],
    buttons:[btn('OK', go, { big:true, first:true }), btn('Back', back)] }, { enter:go });
  setTimeout(() => inp.focus(), 60);
}

// ---------------------------------------------------------------- the cards fall down the title, like they did when you had won
function cardCascade(sec = 12) {
  cards?.el.remove(); const el = h('canvas', { class:'cards' }); el.width = 1920; el.height = 1080; titleEl.append(el);
  const c = el.getContext('2d'), sheet = []; const SU = ['♠', '♥', '♣', '♦'], RK = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  for (let i = 0; i < 52; i++) { const k = document.createElement('canvas'); k.width = 104; k.height = 146; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = 2; x.beginPath(); x.roundRect(1, 1, 102, 144, 7); x.fill(); x.stroke();
    x.fillStyle = i % 2 ? '#b3202c' : '#111'; x.font = '700 24px PanefulUI,Arial'; x.fillText(RK[i % 13], 8, 27); x.font = '24px serif'; x.fillText(SU[i % 4], 9, 50); x.font = '62px serif'; x.textAlign = 'center'; x.fillText(SU[i % 4], 52, 96); sheet.push(k); }
  cards = { el, c, sheet, live:[], n:0, t:0, sec };
}
function stepCards(dt) {
  const k = cards; if (!k) return; k.t += dt; if (k.t < k.sec && k.t * 3.2 > k.n) { const s = k.n++; k.live.push({ i:(s * 17) % 52, x:900 + (s % 4) * 240, y:60, vx:(Math.random() < .5 ? -1 : 1) * (180 + Math.random() * 420), vy:-Math.random() * 200 }); }
  for (let q = 0; q < 2; q++) for (const p of k.live) { const d = dt / 2; p.vy += 1900 * d; p.x += p.vx * d; p.y += p.vy * d; if (p.y > 934) { p.y = 934; p.vy *= -.82; } k.c.drawImage(k.sheet[p.i], p.x | 0, p.y | 0); }
  k.live = k.live.filter(p => p.x > -120 && p.x < 1960);
  if (k.t > k.sec + 3) { k.el.style.transition = 'opacity 1.2s'; k.el.style.opacity = 0; if (k.t > k.sec + 4.4) { k.el.remove(); cards = null; } }
}

// ---------------------------------------------------------------- the title
function buildTitle() {
  titleEl = h('div', { class:'title start' }); dip = h('div', { class:'dip' });
  const logo = h('div', { class:'logo', html:`<h1>END TASK<div class="sheen" aria-hidden="true">END TASK</div></h1><div class="rule"><i></i>${PANE}<i></i></div><div class="tag"></div>` });
  listEl = h('div', { class:'list' }); descEl = h('div', { class:'desc' }); hintEl = h('div', { class:'hintbar' });
  root.append(hintEl); hintEl.style.opacity = 0;
  titleEl.append(dip, logo, listEl, descEl, h('div', { class:'legal' }), h('div', { class:'any' }, 'Press any key to fire everyone', h('i')));
  root.append(titleEl);
}
function fillTitle() {
  const s = G.save, last = s.lastWinner && (G.employees.find(e => e.id === s.lastWinner)?.name || s.lastWinnerName), won = s.wins > 0;
  titleEl.querySelector('.tag').textContent = last ? `${String(last).toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase())} has your chair.` : won ? 'You were the only one here.' : 'You are the boss. They have read the wiki.';
  titleEl.querySelector('.legal').innerHTML = `${s.runs ? `<b>${plural(s.runs, 'meeting')} held</b> · best: ${s.best || 0} let go${won ? ` · <b>${plural(s.wins, 'company').replace('companys', 'companies')} emptied</b>` : ''}<br>` : ''}© 1995 PANEFUL Corporation. All rights reserved. All staff isn't.`;
  const aw = Object.keys(s.ach || {}).length, item = (t, sub, d, fn) => h('div', { class:'mi', 'data-f':'1', onclick:fn, __hint:d, html:CURSOR }, t, sub && h('small', {}, sub));
  listEl.replaceChildren(...[
    item(last ? 'Take the chair back' : 'New meeting', '', last ? 'Full health, same speech, new faces.' : 'Lay off the whole company. Then deal with it.', () => go(() => G.start({}))),
    item('Practice', '', 'Make a test call. Nobody can take your chair in it.', openPractice),
    item('Controls', '', 'Keyboard, controller, and every attack you have.', () => openControls()),
    !G.openBonuses && item('Personnel files', '', 'Everybody you have met on their last day.', openFiles),
    G.wiki?.open && item('Staff wiki', '', 'What they wrote about you. They read it in the lift.', () => ext(f => G.wiki.open(f))),
    G.openBonuses && item('Compensation', aw ? `${aw} approved` : '', 'Bonuses, chairs, personnel files, the annual report.', () => ext(G.openBonuses)),
    G.lostfound && item('Lost & found', `${G.lostfound.count?.() ?? 0} / ${G.lostfound.total ?? '?'}`, 'Things people left on their desks.', () => ext(f => G.lostfound.open(f))),
    item('Settings', '', 'Volume, picture, how much the room shakes.', openSettings),
    item('Run…', '', 'If you know what to type.', openRun)].filter(Boolean));
  const n = listEl.children.length; listEl.style.setProperty('top', `calc(var(--u)*${n > 8 ? 442 : n > 7 ? 462 : 490})`);
}
function ext(open) { nav.top.el.style.visibility = 'hidden'; const s = nav.push({ el:h('div', { style:'display:none' }), ext:true, any:() => {} }); refresh(); titleEl.classList.add('away');
  const done = () => { if (nav.top === s) nav.pop(); if (nav.top) nav.top.el.style.visibility = ''; closedAt = nav.lastOpen = performance.now(); refresh(); if (T.on) fillTitle(); if (!T.on && nav.top?.foc) nav.focus(nav.top.foc, true); if (T.on) nav.focus(nav.items()[0], true); }; try { open(done); } catch (e) { G.err?.('menu ext', e); done(); } }
function showTitle() {
  if (T.on) return; T.on = true; T.t = 0; T.shot = 0; T.idle = 0; fovWas = G.camera.fov; nav.clear(); fillTitle(); black.classList.remove('on');
  if (!titleEl.isConnected) root.append(titleEl);
  seatWinner(); requestAnimationFrame(() => titleEl.classList.add('on')); G.hud?.show?.(false); G.input?.unlock?.();
  if (!T.started) nav.push({ el:h('div'), any:e => { if (e?.code === 'F5' || e?.code === 'F12') return; begin(); } });
  else menuOn();
  refresh();
}
function menuOn() { titleEl.classList.remove('start'); titleEl.querySelector('.any').style.display = 'none'; const s = { el:titleEl, back() {} }; nav.push(s); nav.focus(listEl.children[0], true); refresh(); }
function begin() { if (T.started) return; T.started = true; snd('ui_start'); try { G.audio?.unlock?.(); G.audio?.resume?.(); } catch {} G.bus.emit('unlock', {}); nav.stack.length = 0; menuOn(); }
function hideTitle() { if (!T.on) return; T.on = false; unseat(); titleEl.classList.remove('on'); setTimeout(() => { if (!T.on) titleEl.remove(); }, 700); nav.clear(); cards?.el.remove(); cards = null; if (G.camera.isPerspectiveCamera) { G.camera.fov = 50; G.camera.updateProjectionMatrix(); } refresh(); }
// the title hangs like a dead window and is dragged off the screen, then the meeting begins
function go(fn, still) {
  if (go.busy) return; go.busy = true; snd('ui_start'); const logo = titleEl.querySelector('.logo');
  if (T.on && nav.stack.length === 1) for (let i = 1; i < 16; i++) setTimeout(() => { const c = logo.cloneNode(true); c.querySelector('.sheen')?.remove(); c.style.transition = 'none'; c.style.transform = `translate(calc(var(--u)*${i * 26}),calc(var(--u)*${i * i * 2.4 + i * 14}))`; c.className = 'logo smearc'; titleEl.append(c); }, i * 24);
  setTimeout(() => black.classList.add('on'), 260);
  setTimeout(() => { titleEl.querySelectorAll('.smearc').forEach(e => e.remove()); nav.clear(); T.on = true; hideTitle(); closedAt = performance.now(); try { fn(); } catch (e) { G.err?.('start', e); } G.input?.clear?.(); if (!still) G.input?.lock?.(); go.busy = false; setTimeout(() => black.classList.remove('on'), 140); }, 740);
}

// ---------------------------------------------------------------- whoever beat you last sits in your chair on the title
let U = null; const SIT = { hips:[-.1, 0, 0], spine:[.06, 0, 0], chest:[-.02, 0, 0], neck:[.02, 0, 0], head:[-.02, 0, 0], hipL:[-1.46, 0, .16], hipR:[-1.46, 0, -.16], knL:[1.28, 0, 0], knR:[1.28, 0, 0], ftL:[.35, 0, 0], ftR:[.35, 0, 0], shL:[-.42, 0, .86], shR:[-.42, 0, -.86], elL:[-.95, 0, -.25], elR:[-.95, 0, .25], handL:[.2, 0, 0], handR:[.2, 0, 0] };
async function seatWinner() {
  const def = G.save.lastWinner && G.employees.find(e => e.id === G.save.lastWinner), B = G.bossBodies?.[1] || G.boss?.body || G.boss?.rig; if (U || !def || !B?.j?.seat) return;
  try {
    const { createEmployee } = await import('../core/ai.js'); for (let i = 0; i < 150 && T.on && G.people?.ready && !G.people.ready(def); i++) await new Promise(r => setTimeout(r, 100)); if (!T.on || U) return; const e = createEmployee(G, def), rig = e.rig; if (!rig?.j?.hips) { e.remove?.(); return; }
    if (e.root && !e.root.parent) G.scene.add(e.root); const scl = (B.root.getObjectByName?.('root') || B.root).scale.y || 1.72, man = B.j.man && B.j.man !== B.root ? B.j.man : B.j.hips;
    U = { e, rig, man, t:0, hy:((B.j.seat.position.y || .62) + .06) * scl + .085 * (rig.rest?.scale || 1) }; man.visible = false;
  } catch (err) { G.err?.('menu usurper', err); }
}
function stepWinner(dt) {
  if (!U) return; const u = U, p = G.boss.pos, y = G.boss.seatYaw ?? G.boss.yaw ?? 0; u.t += dt; try { u.rig.update?.(dt); } catch {}
  u.e.root.position.set(p.x + Math.sin(y) * .16, 0, p.z + Math.cos(y) * .16); u.e.root.rotation.set(0, y, 0); u.e.root.visible = true; u.man.visible = false;
  for (const n in SIT) { const j = u.rig.j[n]; if (!j) continue; let [a, b, c] = SIT[n]; if (n === 'knL') a += Math.sin(u.t * 2.6) * .28; if (n === 'knR') a -= Math.sin(u.t * 2.6) * .28; if (n === 'chest') a += Math.sin(u.t * 1.9) * .02; if (n === 'head') { b += Math.sin(u.t * .45) * .35; a += Math.sin(u.t * .7) * .06; } j.rotation.set(a, b, c); }
  u.rig.j.hips.position.set(0, u.hy, 0);
}
function unseat() { if (!U) return; const u = U; U = null; u.man.visible = true; try { u.e.remove?.(); } catch {} G.scene.remove(u.e.root); }

// ---------------------------------------------------------------- nobody at the keyboard: the game plays itself, like in the arcade
let demo = 0;
async function startDemo() {
  try { const m = await import('../core/bot.js'); if (!T.on || nav.stack.length !== 1 || demo) return; demo = 1; const p2 = Math.random() < .45;
    go(() => { demo = performance.now(); G.start({ index:Math.floor(Math.random() * G.employees.length), list:G.employees.slice(), phase:p2 ? 2 : 1, practice:{ p2, phase:p2 ? 2 : 1, lock:false, immortal:true, demo:true } }); G.bot = m.makeBot('good', G); }, true);
  } catch (e) { demo = 0; G.err?.('demo', e); }
}
function endDemo() { if (!demo || demo === 1 || performance.now() - demo < 900) return; demo = 0; try { G.input.freeBot?.(); } catch {} G.bot = null; G.paused = false; G.toTitle(); T.idle = 0; }

// ---------------------------------------------------------------- pause: the list of who is still running
const busyElsewhere = () => !!(G.taskManager?.isOpen || G.photo?.active || G.bonusesOpen || G.wiki?.isOpen || demo);
function openPause() {
  if (nav.open || busyElsewhere() || G.state !== 'fight' || performance.now() - closedAt < 260) return;
  G.paused = true; pausedByMe = true; G.input?.unlock?.(); G.bus.emit('pause', { on:true });
  const R = G.run || { list:[], index:0 }, b = G.boss, pct = b ? Math.max(0, Math.round(100 * b.hp / b.maxHp)) : 100;
  const row = (n, st, o = {}) => h('div', { class:'pl' + (o.sel ? ' sel' : ''), style:o.dim ? 'opacity:.45' : '' }, o.e ? face(o.e, 24) : icon(o.ic || 'man', 24), h('span', {}, n), h('span', { class:'r' }, st));
  const list = h('div', { class:'pin', style:'height:calc(var(--u)*396)' }, row(b?.phase === 2 ? 'PAPERCLYPSE' : 'WILL PORTCULLIS', G.practice ? 'Practice, can\'t end' : `Running, ${pct} %`, { ic:'chair' }),
    (G.practice ? [G.emp?.def].filter(Boolean) : R.list).map((e, i) => { const k = G.practice ? 0 : i - R.index; return row(NM(e), k < 0 ? 'Ended' : k === 0 ? 'Not responding to reason' : k === 1 ? 'In the lift' : 'Waiting', { e, sel:k === 0, dim:k < 0 }); }));
  const sub = fn => () => fn(), leave = () => box('End Task', G.practice ? 'Hang up the test call?' : 'This meeting is not over. If you end it now, everybody you haven\'t beaten keeps their job.', [btn('End Task', () => { resume(true); go(() => G.toTitle(), true); }, { big:true }), btn('Back', back, { first:true })]);
  // Task Manager and Print Screen lead back to this window, not into the running fight
  const visit = open => () => { resume(true); open({ back:() => { closedAt = 0; if (G.state === 'fight' && G.boss?.hp > 0) openPause(); } }); };
  const col = h('div', { style:'display:flex;flex-direction:column;gap:calc(var(--u)*9)' }, [btn('Back to it', () => resume(), { big:true, first:true }), btn('Controls and attacks', () => openControls(b?.phase === 2 ? 3 : 2)), btn('Settings', openSettings),
    G.practice && btn('Start over', () => { resume(true); G.phaseStart = G.practice.p2 ? 2 : 1; G.practice.used = false; G.nextFight(R.index); G.input?.lock?.(); }), G.practice && btn('Somebody else', () => { resume(true); P.from = G.practice.p2 ? 'p2' : G.practice.fromHalf ? 'half' : 'start'; G.toTitle(); openPractice(); }),
    G.wiki?.open && btn('Staff wiki', () => ext(f => G.wiki.open(f))), G.lostfound && btn('Lost & found', () => ext(f => G.lostfound.open(f))), G.taskManager && btn('Task Manager', visit(o => G.taskManager.open(o))), G.photo && btn('Print Screen (photo)', visit(o => G.photo.open(o))), btn('End Task (to the title)', leave)].filter(Boolean));
  desk({ title:'Paused: Close Program', icon:'pane', w:980, body:[h('div', { class:'pw-r' }, h('div', { style:'flex:1' }, list, h('div', { style:'line-height:1.4;padding-top:calc(var(--u)*12);color:#33312c' }, 'WARNING: Ending a task does not end the person. They will be back up here, and they will have practised.')), h('div', { style:'width:calc(var(--u)*270)' }, col))] }, { back:() => resume() });
}
function resume(quiet) { while (nav.stack.length) nav.stack.pop().el.remove(); G.paused = false; pausedByMe = false; closedAt = performance.now(); G.input?.clear?.(); refresh(); if (!quiet) G.input?.lock?.(); G.bus.emit('pause', { on:false }); }

// ---------------------------------------------------------------- the system
export default sys = {
  id:'menu', order:95,
  init(g) {
    G = g; if (typeof document === 'undefined') return; style(CSS); initSettings();
    if (!document.querySelector('link[href*="lib/fonts/hud/fonts.css"]')) document.head.append(h('link', { rel:'stylesheet', href:new URL('../../lib/fonts/hud/fonts.css', import.meta.url).href }));
    root = h('div', { id:'menu' }); document.body.append(root); nav = createNav(snd); nav.onHint = t => { if (T.on && nav.stack.length === 1) descEl.textContent = t; };
    buildTitle(); titleEl.remove(); black = h('div', { class:'black' }); root.append(black); tcall = h('div', { class:'tcall' }); root.append(tcall);
    addEventListener('keydown', e => { T.idle = 0; if (go.busy) return; if (demo) { e.preventDefault(); e.stopImmediatePropagation(); return endDemo(); } if (nav.open && nav.top.ext) return; if (nav.open && pausedByMe && e.code === 'KeyP' && !nav.top.any) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { snd('ui_back'); resume(); } return; } if (nav.open) { if (nav.key(e)) { if (!/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '')) e.preventDefault(); e.stopImmediatePropagation(); } hintDraw(); } }, true);
    addEventListener('pointerdown', () => { T.idle = 0; if (demo) return endDemo(); if (nav.open && nav.top.any && !nav.top.ext) nav.top.any({}); }, true);
    G.bus.on('state', d => { if (d.to === 'title') showTitle(); else if (T.on && !go.busy) hideTitle(); tcall.classList.toggle('on', !!G.practice && d.to === 'fight'); if (G.input) G.input.blocked = nav.open || d.to === 'title'; });
    G.bus.on('photo', d => tcall.classList.toggle('on', !!G.practice && !d.on && G.state === 'fight'));
    G.bus.on('press', d => { if (d?.a === 'pause') openPause(); });
    G.bus.on('pause', d => { if (d?.on && !pausedByMe && !nav.open && G.state === 'fight' && !busyElsewhere()) { closedAt = 0; openPause(); } });
    G.bus.on('fight', () => { const p = G.practice; if (!p) return; tcall.innerHTML = p.demo ? '<b>Automatic mode.</b> The company runs itself. Press any key to interfere.' : `<b>Test call</b> You can't lose the chair. <span style="display:inline-flex;align-items:center;gap:calc(var(--u)*7)">${G.input.glyphHTML(G.input.device === 'pad' ? 'pause' : 'P', 24)} switch people or hang up</span>`;
      if (p.fromHalf && !p.used && G.boss) { p.used = true; G.phaseStart = 2; G.boss.hp = Math.min(G.boss.hp, G.boss.maxHp * .5); } });
    G.menu = { title:showTitle, pause:openPause, resume, practice:openPractice, controls:openControls, settings:openSettings, files:openFiles, run:openRun, box, close:back, cards:cardCascade, nav, isOpen:() => nav.open };
    if (G.state === 'title') showTitle();
  },
  update(g, dt, raw = dt) {
    if (!nav) return; const ed = nav.pad(raw || 1 / 60); if (ed.any) { T.idle = 0; if (demo) return endDemo(); hintDraw(); if (ed.start) { if (nav.open && pausedByMe && performance.now() - nav.lastOpen > 200) resume(); else openPause(); } }
    if (G.state === 'title') { if (!T.on && !go.busy) showTitle(); T.idle += raw || 0; if (nav.stack.length === 1 && T.started && !go.busy) { if (T.idle > 40 && !cards && !T.cards) { T.cards = true; cardCascade(14); } if (T.idle > 66) { T.idle = 0; T.cards = false; startDemo(); } } }
    stepCards(Math.min(.05, raw || 0));
  },
  late(g, dt, raw = dt) {
    if (G.save?.flags?.bighead) { const j = G.emp?.rig?.j?.head; if (j) j.scale.setScalar(1.9); }
    if (G.state !== 'title' || !T.on) return; stepWinner(raw || 0);
    const s = SHOTS[T.shot]; T.t += raw || 0; const k = Math.min(1, T.t / s.d), e = k * k * (3 - 2 * k) * .5 + k * .5, c = G.camera, p = G.boss?.pos || { x:0, z:0 };
    const L = (a, b) => a + (b - a) * e, sw = Math.sin(G.rt * .5) * .012;
    c.position.set(p.x + L(s.a[0], s.b[0]), L(s.a[1], s.b[1]) + sw, p.z + L(s.a[2], s.b[2])); c.up.set(0, 1, 0); c.lookAt(p.x, s.y, p.z); if (T.started) c.rotateY(s.yaw);
    if (c.fov !== s.fov) { c.fov = s.fov; c.updateProjectionMatrix(); }
    dip.style.opacity = Math.max(0, 1 - T.t / .5, (T.t - s.d + .5) / .5); if (T.t >= s.d) { T.t = 0; T.shot = (T.shot + 1) % SHOTS.length; }
  },
};
