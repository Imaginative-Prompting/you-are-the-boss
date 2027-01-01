// PANEFUL 95: our own 1995 desktop, as a small window kit. Windows, bevels, pixel icons, sliders, tabs,
// and ONE focus navigation for keyboard, mouse and controller. (owner: S94)
export const h = (tag, at = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const k in at) {
    const v = at[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e[k] = v; else if (k.startsWith('__')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};

// ---- pixel icons, 16×16, drawn here
const PAL = { '.':null, k:'#111', w:'#fff', g:'#808080', l:'#c6c3bb', d:'#4a4a4a', b:'#0b1e8a', c:'#2fa7c9', y:'#f2c230', o:'#c8741a', r:'#a3202e', m:'#6b0f1c', e:'#2b8a3e', s:'#f1c7a0', h:'#b98a4a', t:'#e9e4d2' };
const ART = {
  pane:['kkkkkkkkkkkkkkk.','kddddddkdddddddk','kdccccdkdccccwdk','kdccccdkdcccwcdk','kdccccdkdccwcwdk','kdccccdkdcwccwdk','kdccccdkdwcwccdk','kddddddkdddddddk','kkkkkkkkkkkkkkkk','kddddddkdddddddk','kdccccdkdccccwdk','kdccccdkdccccwdk','kdccccdkdcccwcdk','kdccccdkdcccwcdk','kddddddkdddddddk','kkkkkkkkkkkkkkkk'],
  chair:['....kkkkkkk.....','...kmrrrrrmk....','...kmrrrrrmk....','...kmrrrrrmk....','...kmrrrrrmk....','...kmrrrrrmk....','.kkkmrrrrrmkkk..','.kgkmmmmmmmkgk..','.kkkrrrrrrrkkk..','...kkkkkkkkk....','......kgk.......','......kgk.......','...kkkkgkkkk....','..kg..kgk..gk...','..kk..kkk..kk...','................'],
  phone:['................','..kkkkkkkkkkkk..','.kttttttttttttk.','kttkkkkkkkkkkttk','kttk..k..k..kttk','.kkk.kkkkkk.kkk.','....kttttttk....','...kttwgwgttk...','...kttgwgwttk...','..ktttwgwgtttk..','..ktttgwgwtttk..','..kttttttttttk..','..kkkkkkkkkkkk..','................','................','................'],
  keys:['................','................','................','.kkkkkkkkkkkkkk.','kttttttttttttttk','ktwwtwwtwwtwwttk','ktggtggtggtggttk','kttttttttttttttk','ktwwtwwtwwtwwttk','ktggtggtggtggttk','kttttttttttttttk','kttwwwwwwwwwtttk','kttgggggggggtttk','.kkkkkkkkkkkkkk.','................','................'],
  sheet:['kkkkkkkkkkkkkk..','kwwwwwwwwwwwwk..','kwewwwewwwwwwk..','kwwewewwggggwk..','kwwwewwwwwwwwk..','kwwewewwggggwk..','kwewwwewwwwwwk..','kwwwwwwwwwwwwk..','kweeeweeeweewk..','kwwwwwwwwwwwwk..','kwgggwgggwggwk..','kwwwwwwwwwwwwk..','kwgggwgggwggwk..','kwwwwwwwwwwwwk..','kkkkkkkkkkkkkk..','................'],
  gear:['......kkk.......','..kk..kgk..kk...','.kggkkkgkkkggk..','.kgggggggggggk..','..kgglllllggk...','..kgllkkkllgk...','kkkglk...klgkkk.','kggglk...klgggk.','kkkglk...klgkkk.','..kgllkkkllgk...','..kgglllllggk...','.kgggggggggggk..','.kggkkkgkkkggk..','..kk..kgk..kk...','......kkk.......','................'],
  folder:['................','..kkkkk.........','.kyyyyyk........','kyyyyyyykkkkkk..','kywwwwwwwwwwwyk.','kywyyyyyyyyyyyk.','kyyyyyyyyyyyyyk.','kyyyyyyyyyyyyyk.','kyyyyyyyyyyyyyk.','kyyyyyyyyyyyyyk.','kyyyyyyyyyyyyyk.','kooooooooooooók.'.replace('ó','o'),'.kkkkkkkkkkkkkk.','................','................','................'],
  coin:['.....kkkkkk.....','...kkyyyyyykk...','..kyywwyyyyyyk..','.kyywyykkyyyyyk.','.kywyykkkkyyyok.','kyywyykyyyyyyyok','kyyyyykkkkyyyyok','kyyyyyykkkkyyyok','kyyyyyyyyykyyyok','kyyyyykkkkyyyyok','.kyyyyykkyyyyok.','.kyyyyyyyyyyook.','..kyyyyyyyyook..','...kkoooooókk...'.replace('ó','o'),'.....kkkkkk.....','................'],
  warn:['.......kk.......','......kyyk......','......kyyk......','.....kyyyyk.....','.....kykkyk.....','....kyykkyyk....','....kyykkyyk....','...kyyykkyyyk...','...kyyykkyyyk...','..kyyyykkyyyyk..','..kyyyyyyyyyyk..','.kyyyyykkyyyyyk.','.kyyyyykkyyyyyk.','kyyyyyyyyyyyyyyk','kkkkkkkkkkkkkkkk','................'],
  man:['................','.....kkkkkk.....','....khhhhhhk....','...khhhhhhhhk...','...khsssssshk...','...kkkksskkkk...','...kwwkkkkwwk...','...kkkksskkkk...','....kssssssk....','....ksskkssk....','.....kssssk.....','...kkkwbbwkkk...','..krrrrwbwrrrk..','.krrrrrwbrrrrrk.','.krrrrrrbrrrrrk.','.kkkkkkkkkkkkkk.'],
  staff:['................','.....kkkkkk.....','....kddddddk....','...kddddddddk...','...kdssssssdk...','...kssssssssk...','...kskssssksk...','....kssssssk....','....kssssssk....','....ksskkssk....','.....kssssk.....','...kkkwsswkkk...','..kccccwwccccck.'.slice(0,16),'.kccccccwcccccck','.kccccccwcccccck','.kkkkkkkkkkkkkkk'].map(r => r.slice(0, 16)),
  hour:['.kkkkkkkkkkkkk..','..kwwwwwwwwwk...','..kwwwwwwwwwk...','..kwyyyyyyywk...','...kwyyyyywk....','....kwyyywk.....','.....kwywk......','......kyk.......','.....kwywk......','....kwwywwk.....','...kwwwywwwk....','..kwwwyyywwwk...','..kwwyyyyywwk...','..kyyyyyyyyyk...','.kkkkkkkkkkkkk..','................'],
  run:['kkkkkkkkkkkkkkkk','kbbbbbbbbbbbbbbk','kkkkkkkkkkkkkkkk','kwwwwwwwwwwwwwwk','kwkkwwwwwwwwwwwk','kwwkkwwwwwwwwwwk','kwwwkkwwwwwwwwwk','kwwkkwwwwwwwwwwk','kwkkwwkkkkkwwwwk','kwwwwwwwwwwwwwwk','kwwwwwwwwwwwwwwk','kwwwwwwwwwwwwwwk','kkkkkkkkkkkkkkkk','................','................','................'],
  pad:['................','................','................','....kk....kk....','..kkddkkkkddkk..','.kddddddddddddk.','.kdkddddddddydk.','kdkkkdddddddddrk','kddkdddkkddbdedk','kdddddddddddddDk'.replace('D','d'),'kddddkdddddkdddk','kdddk.kkkkk.kddk','kddk.........kdk','.kk...........k.','................','................'],
};
const cache = {};
export function iconURL(name, s = 2) {
  const key = name + s; if (cache[key]) return cache[key];
  const a = ART[name] || ART.pane, c = document.createElement('canvas'); c.width = c.height = 16 * s; const x = c.getContext('2d', { willReadFrequently:true });
  a.forEach((row, j) => { for (let i = 0; i < 16; i++) { const p = PAL[row[i]]; if (p) { x.fillStyle = p; x.fillRect(i * s, j * s, s, s); } } });
  return cache[key] = c.toDataURL();
}
export const icon = (name, px = 32) => h('img', { class:'pxi', src:iconURL(name, 3), alt:'', style:`width:calc(var(--u)*${px});height:calc(var(--u)*${px})`, draggable:'false' });
// the arrow, black on white, as a mouse cursor
const ARROW = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="26" height="40" shape-rendering="crispEdges"><path d="M2 2V32L9 25L13 36L18 34L14 23H24Z" fill="#fff" stroke="#000" stroke-width="2"/></svg>')}") 2 2, default`;

const CSS = `
@font-face{font-family:'PanefulUI';font-weight:400;font-display:block;src:url(${new URL('../../lib/fonts/os/arimo-latin-400-normal.woff2', import.meta.url)}) format('woff2')}
@font-face{font-family:'PanefulUI';font-weight:700;font-display:block;src:url(${new URL('../../lib/fonts/os/arimo-latin-700-normal.woff2', import.meta.url)}) format('woff2')}
#menu{--u:min(calc(100vh/1080),calc(100vw/1920));position:fixed;inset:0;z-index:60;pointer-events:none;color:#efe9da;font-family:'PanefulUI',Arial,sans-serif;font-size:calc(var(--u)*19);cursor:${ARROW}}
#menu *{box-sizing:border-box}
#menu [data-f],#menu .pw,#menu .hit{pointer-events:auto;cursor:${ARROW}}
#menu .pxi{image-rendering:pixelated;display:inline-block;vertical-align:middle;flex:none}
/* windows */
#menu .desk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
#menu .desk.r{justify-content:flex-start;padding-left:calc(var(--u)*110)}
#menu .shade{position:absolute;inset:0;background:rgba(4,5,10,.62);opacity:0;transition:opacity .18s}
#menu .on>.shade{opacity:1}
.pw{position:relative;background:#c6c3bb;color:#0d0d0d;padding:calc(var(--u)*4);max-height:94vh;display:flex;flex-direction:column;
 box-shadow:inset calc(var(--u)*-2) calc(var(--u)*-2) 0 #0a0a0a,inset calc(var(--u)*2) calc(var(--u)*2) 0 #e2dfd6,inset calc(var(--u)*-4) calc(var(--u)*-4) 0 #85827a,inset calc(var(--u)*4) calc(var(--u)*4) 0 #fff,0 calc(var(--u)*30) calc(var(--u)*90) rgba(0,0,0,.65),0 0 calc(var(--u)*160) rgba(40,90,255,.10);animation:pwin .16s steps(5) both}
@keyframes pwin{from{clip-path:inset(46% 46% 46% 46%)}to{clip-path:inset(-20% -20% -20% -20%)}}
.pw-t{height:calc(var(--u)*38);margin:calc(var(--u)*2);background:linear-gradient(90deg,#0a1460,#2b7fd0);color:#fff;display:flex;align-items:center;gap:calc(var(--u)*10);padding:0 calc(var(--u)*5) 0 calc(var(--u)*8);font-weight:700;font-size:calc(var(--u)*20);letter-spacing:.01em;flex:none}
.pw.dead .pw-t{background:linear-gradient(90deg,#5c5c5c,#a9a6a0)}
.pw-t b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pw-x{width:calc(var(--u)*28);height:calc(var(--u)*26);background:#c6c3bb;color:#000;display:flex;align-items:center;justify-content:center;font:700 calc(var(--u)*20)/1 'PanefulUI';box-shadow:var(--out);pointer-events:auto}
#menu{--out:inset calc(var(--u)*-1.5) calc(var(--u)*-1.5) 0 #0a0a0a,inset calc(var(--u)*1.5) calc(var(--u)*1.5) 0 #fff,inset calc(var(--u)*-3) calc(var(--u)*-3) 0 #85827a;--in:inset calc(var(--u)*-1.5) calc(var(--u)*-1.5) 0 #fff,inset calc(var(--u)*1.5) calc(var(--u)*1.5) 0 #85827a,inset calc(var(--u)*3) calc(var(--u)*3) 0 #0a0a0a}
.pw-b{padding:calc(var(--u)*16) calc(var(--u)*18);display:flex;flex-direction:column;gap:calc(var(--u)*13);overflow:hidden;min-height:0}
.pw-r{display:flex;gap:calc(var(--u)*16);min-height:0}
.pw-btns{display:flex;justify-content:flex-end;gap:calc(var(--u)*12);padding:calc(var(--u)*4) calc(var(--u)*18) calc(var(--u)*16);align-items:center;flex:none}
.pw-btns .sp{flex:1;color:#3c3a35;font-size:calc(var(--u)*17)}
.pb{min-width:calc(var(--u)*150);height:calc(var(--u)*44);padding:0 calc(var(--u)*20);background:#c6c3bb;color:#000;box-shadow:var(--out);display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--u)*9);font-size:calc(var(--u)*19);white-space:nowrap;position:relative}
.pb.foc{outline:calc(var(--u)*2) solid #000;outline-offset:0}
.pb.foc::after{content:'';position:absolute;inset:calc(var(--u)*7);border:1px dotted #000}
.pb:active,.pb.dn{box-shadow:var(--in);padding-top:calc(var(--u)*3)}
.pb.big{font-weight:700}
.pin{background:#fff;box-shadow:var(--in);padding:calc(var(--u)*6);color:#000;overflow:auto;scrollbar-width:none}
.pin::-webkit-scrollbar{display:none}
.pgrp{border:calc(var(--u)*2) solid #85827a;box-shadow:calc(var(--u)*2) calc(var(--u)*2) 0 #fff,inset calc(var(--u)*2) calc(var(--u)*2) 0 #fff;padding:calc(var(--u)*20) calc(var(--u)*16) calc(var(--u)*14);position:relative;margin-top:calc(var(--u)*8);display:flex;flex-direction:column;gap:calc(var(--u)*8)}
.pgrp>i{position:absolute;top:calc(var(--u)*-13);left:calc(var(--u)*12);background:#c6c3bb;padding:0 calc(var(--u)*7);font-style:normal}
.pl{display:flex;align-items:center;gap:calc(var(--u)*10);padding:calc(var(--u)*5) calc(var(--u)*8);white-space:nowrap}
.pl.foc,.pl.sel{background:#0a1f8a;color:#fff}
.pl.sel:not(.foc){background:#8f8d86;color:#fff}
.pl .r{margin-left:auto;opacity:.75;font-size:.88em}
.pr{display:flex;align-items:center;gap:calc(var(--u)*11);padding:calc(var(--u)*4) calc(var(--u)*7)}
.pr.foc{outline:1px dotted #000;background:rgba(255,255,255,.35)}
.pr .bx{width:calc(var(--u)*22);height:calc(var(--u)*22);background:#fff;box-shadow:var(--in);flex:none;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:calc(var(--u)*19);line-height:1}
.pr .bx.o{border-radius:50%}
.pr .bx.o.v::after{content:'';width:40%;height:40%;border-radius:50%;background:#000}
.pr .bx.k.v::after{content:'✓'}
.ps{display:grid;grid-template-columns:calc(var(--u)*210) 1fr calc(var(--u)*64);align-items:center;gap:calc(var(--u)*14);padding:calc(var(--u)*5) calc(var(--u)*7)}
.ps.foc{outline:1px dotted #000;background:rgba(255,255,255,.35)}
.ps .tr{height:calc(var(--u)*26);position:relative}
.ps .tr::before{content:'';position:absolute;left:0;right:0;top:44%;height:calc(var(--u)*6);box-shadow:var(--in);background:#fff}
.ps .kn{position:absolute;top:0;width:calc(var(--u)*17);height:100%;margin-left:calc(var(--u)*-8);background:#c6c3bb;box-shadow:var(--out)}
.ptabs{display:flex;gap:calc(var(--u)*2);padding-left:calc(var(--u)*4);margin-bottom:calc(var(--u)*-2);position:relative;z-index:1;flex:none}
.ptab{padding:calc(var(--u)*8) calc(var(--u)*20);background:#b9b6ae;box-shadow:inset calc(var(--u)*2) calc(var(--u)*2) 0 #fff,inset calc(var(--u)*-2) 0 0 #0a0a0a;border-radius:calc(var(--u)*5) calc(var(--u)*5) 0 0;color:#222}
.ptab.v{background:#c6c3bb;padding-bottom:calc(var(--u)*11);margin-top:calc(var(--u)*-3);font-weight:700;color:#000}
.ptab.foc{outline:1px dotted #000;outline-offset:calc(var(--u)*-6)}
.ppage{box-shadow:var(--out);padding:calc(var(--u)*18);min-height:0;overflow:hidden}
.hintbar{position:absolute;left:0;right:0;bottom:calc(var(--u)*30);display:flex;justify-content:center;gap:calc(var(--u)*34);font:500 calc(var(--u)*21) 'Cormorant',serif;letter-spacing:.05em;color:#d9d2bf;text-shadow:0 1px 6px #000}
.hintbar span{display:inline-flex;align-items:center;gap:calc(var(--u)*9)}
`;
let styled = false;
export function style(extra = '') {
  if (!styled) { styled = true; document.head.append(h('style', { html:CSS })); }
  if (extra) document.head.append(h('style', { html:extra }));
}

// ---- windows
export function win({ title, icon:ic = 'pane', w = 900, ht, body = [], buttons = [], note = '', cls = '', close }) {
  return h('div', { class:'pw ' + cls, style:`width:calc(var(--u)*${w});${ht ? `height:calc(var(--u)*${ht})` : ''}` },
    h('div', { class:'pw-t' }, icon(ic, 26), h('b', {}, title), h('div', { class:'pw-x hit', onclick:close }, '×')),
    h('div', { class:'pw-b', style:ht ? 'flex:1' : '' }, body),
    (buttons.length || note) && h('div', { class:'pw-btns' }, h('div', { class:'sp' }, note), buttons));
}
export const btn = (label, on, o = {}) => h('div', { class:'pb ' + (o.big ? 'big ' : '') + (o.cls || ''), 'data-f':o.first ? 'first' : '1', onclick:on, __hint:o.hint, title:o.hint }, o.icon && icon(o.icon, 24), label);
export function check(label, get, set, o = {}) {
  const b = h('span', { class:'bx k' }); const e = h('div', { class:'pr', 'data-f':'1', onclick:() => { if (o.off?.()) return; set(!get()); draw(); }, __hint:o.hint }, b, h('span', {}, label));
  const draw = () => { const x = !!o.off?.(); b.classList.toggle('v', !!get() && !x); e.style.opacity = x ? .4 : ''; }; draw(); e.__draw = draw; e.__lr = () => e.click(); return e;
}
export function radio(label, val, get, set, o = {}) {
  const b = h('span', { class:'bx o' }); const e = h('div', { class:'pr', 'data-f':'1', onclick:() => { set(val); e.parentNode?.querySelectorAll('.pr').forEach(x => x.__draw?.()); }, __hint:o.hint }, b, h('span', {}, label, o.sub && h('div', { style:'opacity:.65;font-size:.86em' }, o.sub)));
  e.__draw = () => b.classList.toggle('v', get() === val); e.__draw(); return e;
}
export function slider(label, get, set, o = {}) {
  const { min = 0, max = 1, step = .05, fmt = v => Math.round(v * 100) + '%' } = o;
  const kn = h('div', { class:'kn' }), tr = h('div', { class:'tr' }, kn), out = h('span', { style:'text-align:right' });
  const e = h('div', { class:'ps', 'data-f':'1', __hint:o.hint }, h('span', {}, label), tr, out);
  const draw = () => { const v = get(); kn.style.left = (v - min) / (max - min) * 100 + '%'; out.textContent = fmt(v); };
  const put = v => { set(Math.max(min, Math.min(max, Math.round(v / step) * step))); draw(); };
  e.__lr = d => put(get() + d * step);
  const drag = ev => { const r = tr.getBoundingClientRect(); put(min + (max - min) * Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width))); };
  tr.onpointerdown = ev => { tr.setPointerCapture(ev.pointerId); tr.onpointermove = drag; drag(ev); };
  tr.onpointerup = () => { tr.onpointermove = null; }; draw(); return e;
}
export function tabs(list, start = 0, onPick) {
  const bar = h('div', { class:'ptabs' }), page = h('div', { class:'ppage', style:'flex:1' }); let cur = -1;
  const go = i => { i = (i + list.length) % list.length; if (i === cur) return; cur = i; page.replaceChildren(...[list[i].body()].flat()); [...bar.children].forEach((b, k) => b.classList.toggle('v', k === i)); onPick?.(i); };
  list.forEach((t, i) => bar.append(h('div', { class:'ptab', 'data-f':'1', onclick:() => go(i), __tab:true }, t.label)));
  go(start); const el = h('div', { style:'display:flex;flex-direction:column;min-height:0;flex:1' }, bar, page);
  el.__tabs = d => go(cur + d); el.__cur = () => cur; el.__redraw = () => { const i = cur; cur = -1; go(i); }; return el;
}

// ---- focus navigation over a stack of screens. nav.key(e) / nav.pad() feed it
export function createNav(snd = () => {}) {
  const stack = []; let padWas = {}, rep = 0, repK = '';
  const N = {
    stack, get top() { return stack[stack.length - 1]; }, get open() { return stack.length > 0; }, device:'kbm', lastOpen:0, onHint:null,
    items(s = N.top) { return s ? [...s.el.querySelectorAll('[data-f]')].filter(e => e.offsetParent !== null && !e.classList.contains('off')) : []; },
    push(s) { stack.push(s); N.lastOpen = performance.now(); const f = s.foc || s.el.querySelector('[data-f=first]') || N.items(s)[0]; s.foc = null; if (f) N.focus(f, true); return s; },
    pop() { const s = stack.pop(); s?.el.remove(); const t = N.top; if (t?.foc) N.focus(t.foc, true); return s; },
    clear() { while (stack.length) stack.pop().el.remove(); },
    focus(e, quiet) { const s = N.top; if (!s || !e || s.foc === e && e.classList.contains('foc')) return; s.foc?.classList.remove('foc'); s.foc = e; e.classList.add('foc'); e.__focus?.(); N.onHint?.(e.__hint || ''); if (!quiet) { snd('ui_move'); } e.scrollIntoView?.({ block:'nearest' }); },
    move(dx, dy) {
      const s = N.top; if (!s) return; const it = N.items(s); if (!it.length) return;
      if (!s.foc?.isConnected || !it.includes(s.foc)) return N.focus(it[0]);
      if (dx && s.foc.__lr) { s.foc.__lr(dx); snd('ui_move'); return; }
      const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
      const [x, y, R] = c(s.foc); let best = null, bs = 1e9;
      for (const e of it) { if (e === s.foc) continue; const [ex, ey, r] = c(e);
        const along = dx ? (ex - x) * dx : (ey - y) * dy; if (along < 3) continue;
        const gap = dx ? Math.max(0, Math.max(r.top - R.bottom, R.top - r.bottom)) : Math.max(0, Math.max(r.left - R.right, R.left - r.right));
        const off = dx ? Math.abs(ey - y) : Math.abs(ex - x); const sc = along + gap * 4 + off * .35; if (sc < bs) { bs = sc; best = e; } }
      if (!best && dy) { const col = it.filter(e => { const [, , r] = c(e); return r.left < R.right && r.right > R.left; }); best = dy > 0 ? col[0] : col[col.length - 1]; }
      if (best) N.focus(best);
    },
    ok() { const f = N.top?.foc; if (f?.isConnected) { snd('ui_ok'); f.click(); } },
    back() { const s = N.top; if (!s || performance.now() - N.lastOpen < 160) return; if (s.back) { snd('ui_back'); s.back(); } },
    tab(d) { const t = [...(N.top?.el.querySelectorAll('*') || [])].find(e => e.__tabs); if (t) { t.__tabs(d); snd('ui_move'); const it = N.items(); if (!it.includes(N.top.foc)) N.focus(it.find(e => !e.__tab) || it[0], true); } },
    key(e) {
      if (!N.open) return false; if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '') && !['Escape', 'Enter'].includes(e.code) && !(e.code === 'Backspace' && !e.repeat && !e.target.value)) return true;
      N.device = 'kbm'; const c = e.code;
      if (N.top.any) { if (e.repeat) return true; N.top.any(e); return true; }
      if (c === 'ArrowUp' || c === 'KeyW') N.move(0, -1); else if (c === 'ArrowDown' || c === 'KeyS') N.move(0, 1);
      else if (c === 'ArrowLeft' || c === 'KeyA') N.move(-1, 0); else if (c === 'ArrowRight' || c === 'KeyD') N.move(1, 0);
      else if (e.repeat) return true;
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (N.top.enter) N.top.enter(); else N.ok(); }
      else if (c === 'Escape' || c === 'Backspace') N.back();
      else if (c === 'KeyQ' || c === 'PageUp') N.tab(-1); else if (c === 'KeyE' || c === 'PageDown' || c === 'Tab') N.tab(1);
      return true;
    },
    // every frame, also when nothing is open: returns the edges of this frame
    pad(raw) {
      let p = null; for (const q of navigator.getGamepads?.() || []) if (q && q.connected !== false && (!p || q.mapping === 'standard')) p = q;
      const ed = {}; if (!p) { padWas = {}; return ed; }
      const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5)), ax = p.axes[0] || 0, ay = p.axes[1] || 0;
      const now = { ok:b(0), back:b(1), x:b(2), y:b(3), l:b(4), r:b(5), start:b(9), sel:b(8), up:b(12) || ay < -.55, down:b(13) || ay > .55, left:b(14) || ax < -.55, right:b(15) || ax > .55 };
      let any = false; for (const k in now) { ed[k] = now[k] && !padWas[k]; if (ed[k]) any = true; } ed.any = any; if (any) N.device = 'pad';
      const dir = now.up ? 'up' : now.down ? 'down' : now.left ? 'left' : now.right ? 'right' : '';
      if (dir !== repK) { repK = dir; rep = .36; } else if (dir) { rep -= raw; if (rep <= 0) { rep = .1; ed[dir] = true; } }
      padWas = now;
      if (N.open) {
        if (N.top.any) { if (any) N.top.any({ pad:true, back:ed.back }); return ed; }
        if (ed.up) N.move(0, -1); if (ed.down) N.move(0, 1); if (ed.left) N.move(-1, 0); if (ed.right) N.move(1, 0);
        if (ed.ok) { if (N.top.enter) N.top.enter(); else N.ok(); } if (ed.back) N.back(); if (ed.l) N.tab(-1); if (ed.r) N.tab(1);
      }
      return ed;
    },
  };
  addEventListener('pointermove', e => { if (!N.open || Math.abs(e.movementX) + Math.abs(e.movementY) < 1) return; N.device = 'kbm'; const f = e.target?.closest?.('#menu [data-f]'); if (f && N.top.el.contains(f)) N.focus(f); });
  return N;
}
