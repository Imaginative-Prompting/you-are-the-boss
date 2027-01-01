// The "BONUS APPROVED" slip (S95): a small PANEFUL 95 dialog bottom-left, stamped, counted up, gone after 4 s.
// Installs G.bonusToast(o). o: {title, text, head, amount, icon, tier, tierName, dur}
import { TIER } from './bonus_data.js';
const CSS = `
#bonus-wrap{position:absolute;left:0;bottom:0;width:0;height:0;transform-origin:0 100%;pointer-events:none;z-index:40}
body.callfull #bonus-wrap{z-index:61}
#bonus-slip{position:absolute;left:40px;bottom:250px;width:452px;pointer-events:none;z-index:40;transform-origin:0 100%;opacity:0}
#bonus-slip.on{animation:bs-in .42s cubic-bezier(.17,1.35,.4,1) forwards}
#bonus-slip.off{animation:bs-out .34s cubic-bezier(.6,0,.9,.4) forwards}
@keyframes bs-in{0%{opacity:0;transform:translate(-60px,16px) scale(.94)}100%{opacity:1;transform:none}}
@keyframes bs-out{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(-80px,0)}}
#bonus-slip .w{background:#c3c6cc;box-shadow:inset 1px 1px #fff,inset -1px -1px #3c3f48,inset 2px 2px #e6e8ec,inset -2px -2px #84888f,0 14px 40px rgba(0,0,0,.6),0 0 34px var(--t,#0000);padding:4px;color:#14151b;font-family:'VT323',monospace}
#bonus-slip .h{height:24px;display:flex;align-items:center;gap:8px;padding:0 6px 0 8px;font-size:19px;color:#fff;background:linear-gradient(90deg,#0c1870,#3e6fd8);letter-spacing:.02em}
#bonus-slip .h i{margin-left:auto;width:18px;height:16px;background:#c3c6cc;color:#111;font:normal 15px/14px 'VT323',monospace;text-align:center;box-shadow:inset 1px 1px #fff,inset -1px -1px #3c3f48}
#bonus-slip .b{position:relative;display:flex;gap:14px;padding:12px 14px 12px 12px;min-height:88px;overflow:hidden}
#bonus-slip .ic{flex:none;width:76px;height:76px;background:radial-gradient(circle at 50% 38%,#3a4f86,#141a33 74%);box-shadow:inset 1px 1px #3c3f48,inset -1px -1px #fff;display:flex;align-items:center;justify-content:center;position:relative}
#bonus-slip .ic img{width:64px;height:64px;image-rendering:pixelated;filter:drop-shadow(0 0 9px var(--t))}
#bonus-slip .n{font:700 21px/1.08 'Cinzel',Georgia,serif;color:#10131f;letter-spacing:.01em}
#bonus-slip .a{font-size:34px;line-height:30px;color:#0b6b2c;margin:3px 0 2px;letter-spacing:.01em}
#bonus-slip .m{font:italic 600 18px/1.1 'Cormorant','Cormorant Garamond',Georgia,serif;color:#33363f;max-width:300px}
#bonus-slip .st{position:absolute;right:12px;top:31px;border:3px solid #c2182b;color:#c2182b;font:800 17px/1 'Cinzel',Georgia,serif;letter-spacing:.06em;padding:5px 7px 4px;transform:rotate(-11deg);opacity:0;mix-blend-mode:multiply}
#bonus-slip.on .st{animation:bs-st .2s .75s cubic-bezier(.2,0,.4,1) forwards}
@keyframes bs-st{0%{opacity:0;transform:rotate(-4deg) scale(2.6)}100%{opacity:.86;transform:rotate(-11deg) scale(1)}}
#bonus-slip.on .w{animation:bs-kick .16s .93s}
@keyframes bs-kick{0%{transform:none}40%{transform:translate(2px,3px)}100%{transform:none}}`;
export default function install(G) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'bonus-slip';
  el.innerHTML = `<div class="w"><div class="h"><span></span><i>x</i></div><div class="b"><div class="ic"><img alt=""></div><div><div class="n"></div><div class="a"></div><div class="m"></div></div><div class="st">Approved</div></div></div>`;
  // as large as the rest of the display in every window
  const wrap = document.createElement('div'); wrap.id = 'bonus-wrap'; wrap.dataset.over = '1'; wrap.append(el); (document.getElementById('ui') || document.body).append(wrap);
  const fit = () => { wrap.style.transform = 'scale(' + Math.min(innerWidth / 1920, innerHeight / 1080) + ')'; }; fit(); addEventListener('resize', fit);
  const q = s => el.querySelector(s); let timer = 0, raf = 0;
  const fmt = n => '+$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  // never on the title's menu; what is still up when the player leaves a fight goes at once
  G.bus.on('state', d => { if ((d?.to ?? G.state) === 'title') { clearTimeout(timer); cancelAnimationFrame(raf); el.className = ''; } });
  // and gone when a scene begins: the name card of the next one stands in the same corner. If it was hardly seen, achievements.js brings it back
  G.bus.on('scene', () => { if (el.className === 'on') { clearTimeout(timer); el.className = 'off'; } });
  G.bus.on('recap', () => { if (el.className === 'on') { clearTimeout(timer); el.className = 'off'; } });      // it lay on the last rows of the attendance list
  G.bonusToast = o => {
    if (G.state === 'title') return;
    clearTimeout(timer); cancelAnimationFrame(raf);
    // the helper's tips are of different heights: always stand above the one that's up
    const bub = document.querySelector('#helper .bub'), r = bub && bub.getBoundingClientRect(), k = Math.min(innerWidth / 1920, innerHeight / 1080);
    el.style.bottom = Math.max(250, r && r.height ? (innerHeight - r.top) / k + 14 : 0) + 'px';
    el.style.setProperty('--t', TIER[o.tier || 1] + '88');
    q('.h span').textContent = o.head === 'Undisclosed bonus' ? 'Compensation Committee: undisclosed' : 'Compensation Committee';
    q('img').src = o.icon; q('.n').textContent = o.title; q('.m').textContent = o.text;
    const goal = +String(o.amount).replace(/[^0-9]/g, '') || 0, t0 = performance.now();
    const count = now => { const k = Math.min(1, Math.max(0, (now - t0 - 180) / 620)); q('.a').textContent = fmt(goal * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(count); }; count(t0);
    el.className = ''; void el.offsetWidth; el.className = 'on';
    setTimeout(() => G.sfx?.('stamp', { vol: .4 }), 900);
    timer = setTimeout(() => { el.className = 'off'; }, (o.dur || 4.2) * 1000);
  };
}
