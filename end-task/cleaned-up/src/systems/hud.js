// HUD (S93). The joke: it's a soulslike HUD seen from the other side. The big named bar at the bottom is YOURS, the little hero bars top-left are THEIRS.
// API: G.hud.banner(text,{sub,style,dur}) · G.hud.toast({title,text,icon}) · G.hud.prompt(html,sec) · G.hud.show(bool) · G.hud.float(text,{cls,pos}) · G.hud.sub(who,text,sec)
import * as THREE from 'three';
import { iconURL } from '../ui/icons.js';

const CSS = `
#hud{position:absolute;left:0;top:0;transform-origin:0 0;pointer-events:none;color:#f3ece0;font-family:'MeetUI','Segoe UI',system-ui,sans-serif;transition:opacity .35s}
#hud.off{opacity:0}
#hud *{box-sizing:border-box}
#hud.sc #bill{opacity:0!important}
.h-sh{text-shadow:0 0 2px #000,0 0 4px #000,0 1px 7px #000}
/* --- the boss bar */
#hb{position:absolute;left:50%;bottom:44px;width:1000px;margin-left:-500px;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .5s}
#hb .nm{position:absolute;left:26px;bottom:52px;font:600 25px/1 'Cinzel',serif;letter-spacing:.09em;color:#f2e8d4;white-space:nowrap}
#hb .nm small{font:italic 600 21px/1 'Cormorant',serif;letter-spacing:.02em;color:#cdbf9f;margin-left:12px}
#hb .nm i{display:inline-block;margin-right:13px;padding:0 9px 0 10px;background:#cbb98a;color:#16100c;font:400 23px/24px 'VT323',monospace;letter-spacing:.08em;vertical-align:1px;text-shadow:none}#hb.p2 .nm i{background:#dfe8ff;color:#0a259e;font-size:26px;vertical-align:3px}
#hb .nm b{display:inline-block;margin-left:16px;padding:0 8px;background:#ffb347;color:#111;font:400 23px/24px 'VT323',monospace;letter-spacing:.04em;vertical-align:1px;text-shadow:none;opacity:0;transition:opacity .1s}#hb.p2 .nm b{font-size:26px;vertical-align:3px}#hb .nm b.on{opacity:1}
#hb.sw .nm i{display:none}#he.sw .nm:before{content:'YOU';margin-right:11px;padding:0 7px 0 8px;background:#cbb98a;color:#16100c;font:400 21px/22px 'VT323',monospace;letter-spacing:.08em;vertical-align:1px;text-shadow:none}
#hb .dm{position:absolute;right:30px;bottom:52px;font:600 25px/1 'Cinzel',serif;color:#ffd9b0;opacity:0;transition:opacity .4s}
#hb .dm.on{opacity:1;transition:opacity .05s}
#hb canvas{display:block;width:1000px;height:90px;margin-bottom:-44px}
#hb.p2 .nm{font:400 34px/.8 'VT323',monospace;color:#fff;letter-spacing:.03em;text-shadow:0 0 12px #3d6bff,0 0 2px #fff}
#hb.p2 .nm small{font:400 26px/.8 'VT323',monospace;color:#b9ccff}
#hb.hit{animation:hbhit .22s linear}
@keyframes hbhit{0%{transform:translate(0,0)}25%{transform:translate(-7px,3px)}50%{transform:translate(6px,-3px)}75%{transform:translate(-3px,1px)}100%{transform:none}}
/* --- focus panes */
#hf{position:absolute;left:50%;bottom:14px;margin-left:-474px;display:flex;gap:7px}
#hf i{width:15px;height:15px;transform:rotate(45deg);border:1.5px solid #cbb98a;background:rgba(10,8,8,.7);transition:background .2s,box-shadow .2s}
#hf i.on{background:#ffd98a;box-shadow:0 0 12px #ffb84a}
/* --- the hero's plate: top left, like in every game they ever played */
#he{position:absolute;left:52px;top:44px;width:560px;transition:transform .5s cubic-bezier(.2,.8,.2,1),opacity .4s}
#he.gone{transform:translateX(-90px);opacity:0}
#he .face{position:absolute;left:0;top:0;width:84px;height:84px;background:#120f12;border:2px solid #cbb98a;box-shadow:0 0 0 1px #000,0 6px 20px rgba(0,0,0,.6);overflow:hidden}
#he .face canvas{width:100%;height:100%;display:block}
#he .rk{position:absolute;left:-7px;top:-9px;min-width:28px;height:28px;padding:0 6px;background:#1a1416;border:1.5px solid #cbb98a;font:700 15px/25px 'Cinzel',serif;text-align:center;color:#ffe7b8}
#he .nm{position:absolute;left:100px;top:-3px;white-space:nowrap;font:600 23px/1 'Cinzel',serif;letter-spacing:.05em}
#he .nm small{font:italic 600 21px/1 'Cormorant',serif;color:#f0e4c6;margin-left:10px;letter-spacing:0}
#he .bar{position:absolute;left:100px;height:15px;background:rgba(8,6,8,.72);border:1.5px solid rgba(214,196,150,.75);box-shadow:0 0 0 1px rgba(0,0,0,.8)}
#he .bar b,#he .bar u{position:absolute;inset:0;transform-origin:0 50%;display:block}
#he .bar u{background:#f0d58c;transition:transform .55s .35s cubic-bezier(.4,0,.2,1)}
#he .hp{top:29px;width:440px}#he .hp b{background:linear-gradient(#e0574a,#a8202a 55%,#7d1420)}
#he .st{top:50px;width:330px;height:12px}#he .st b{background:linear-gradient(#a9e07a,#4f9a3c 60%,#2e6b26)}
#he .st.out b{background:linear-gradient(#777,#444)}#he .st.out{border-color:#ff8a5a;animation:hpulse .3s infinite alternate}
@keyframes hpulse{to{box-shadow:0 0 14px #ff6a3a}}
#he .fl{position:absolute;left:100px;top:70px;display:flex;gap:5px}
#he .fl i{width:25px;height:27px;background-size:contain;background-repeat:no-repeat;image-rendering:pixelated;transition:opacity .3s,filter .3s}
#he .fl i.no{opacity:.28;filter:grayscale(1)}
#he .tg{position:absolute;left:442px;top:47px;font:400 23px/18px 'VT323',monospace;letter-spacing:.04em;padding:0 7px;color:#111;background:#ffb347;opacity:0;transition:opacity .1s;white-space:nowrap}
#he .tg.on{opacity:1}
/* --- run strip: who's still running */
#hr{position:absolute;left:52px;top:150px;display:flex;gap:6px;align-items:center;transition:opacity .4s}
#hr i{width:19px;height:15px;border:1px solid rgba(236,220,176,.85);border-top-width:4px;background:rgba(60,84,140,.55);box-shadow:0 0 4px rgba(0,0,0,.7)}
#hr i.dead{background:rgba(5,5,8,.8);border-color:rgba(130,120,100,.38)}
#hr i.now{background:#ffd98a;box-shadow:0 0 10px #ffb84a;border-color:#fff0c8}
#hr span{font:400 22px/1 'VT323',monospace;color:#efe3c4;margin-left:7px;letter-spacing:.03em;text-shadow:0 0 3px #000,0 0 7px #000,0 1px 0 #000}
/* --- on the target */
#ht{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
#ht .dot{position:absolute;left:-5px;top:-5px;width:10px;height:10px;background:#fff;transform:rotate(45deg);box-shadow:0 0 10px #fff,0 0 2px #000;transition:background .15s}
#ht.open .dot{background:#ff5a3a;box-shadow:0 0 16px #ff5a3a;animation:hdot .22s infinite alternate}
@keyframes hdot{to{transform:rotate(45deg) scale(1.9)}}
#hm{position:absolute;left:0;top:0;width:0;height:0;will-change:transform;transition:opacity .3s}
#hm .b{position:absolute;left:-60px;width:120px;height:7px;background:rgba(6,5,7,.75);border:1px solid rgba(0,0,0,.9);outline:1px solid rgba(230,214,170,.5)}
#hm .b b,#hm .b u{position:absolute;inset:0;transform-origin:0 50%;display:block}
#hm .b u{background:#f0d58c;transition:transform .5s .3s}
#hm .h{top:-14px}#hm .h b{background:#d4392f}
#hm .s{top:-4px;height:5px}#hm .s b{background:#7dc95a}#hm .s.out{outline-color:#ff7a3a}#hm .s.out b{background:#777}
#hm .t{position:absolute;left:-160px;width:320px;top:-44px;text-align:center;font:400 26px/1 'VT323',monospace;letter-spacing:.05em;color:#ffd27a;text-shadow:0 0 8px #000,0 1px 0 #000,0 0 3px #000;opacity:0;transition:opacity .1s}
#hm .t.on{opacity:1}
#hm .t.heal{color:#8dff9a}#hm .t.out{color:#ff9a5a}
#hm .say{position:absolute;left:36px;bottom:40px;width:max-content;max-width:330px;padding:9px 14px 10px;background:rgba(250,248,240,.95);color:#16130f;font:600 19px/1.22 'MeetUI','Segoe UI',sans-serif;border-radius:12px 12px 12px 2px;box-shadow:0 6px 22px rgba(0,0,0,.45);opacity:0;transform:translateY(8px) scale(.94);transform-origin:0 100%;transition:opacity .15s,transform .2s cubic-bezier(.2,1.6,.4,1)}
#hm .say.on{opacity:1;transform:none}#hm .say.up{bottom:124px}
#hud.hung #hb,#hud.hung #hs,#hud.hung #he{filter:grayscale(.75) brightness(1.55) contrast(.8);cursor:wait}
.hfl{position:absolute;left:0;top:0;white-space:nowrap;font:400 30px/1 'VT323',monospace;letter-spacing:.04em;text-shadow:0 0 3px #000,0 2px 0 #000,0 0 12px rgba(0,0,0,.8);will-change:transform,opacity}
.hfl.dmg{font:700 38px/1 'Cinzel',serif;color:#fff2d2}
.hfl.big{font-size:56px;color:#ffcf6a;text-shadow:0 0 18px #ff7a1a,0 2px 0 #000}
.hfl.miss{color:#c9d3e6}.hfl.good{color:#ffc75a}.hfl.heal{color:#8dff9a}
/* --- attack slots */
#hs{position:absolute;right:40px;bottom:34px;width:520px;height:292px;transition:opacity .4s}
#hs .sl{position:absolute;width:78px;height:78px}
#hs .sl .ic{position:absolute;inset:0;background:rgba(14,11,14,.78);border:2px solid #cbb98a;box-shadow:inset 0 0 0 2px rgba(0,0,0,.6),0 4px 16px rgba(0,0,0,.5);transition:border-color .1s,transform .12s,box-shadow .12s}
#hs .sl .ic img{position:absolute;left:7px;top:7px;width:60px;height:60px;image-rendering:pixelated}
#hs .sl .ic svg.cd{position:absolute;inset:-2px;width:78px;height:78px}
#hs .sl.cool .ic{border-color:#6d6452}#hs .sl.cool img{filter:grayscale(1) brightness(.5)}
#hs .sl.act .ic{border-color:#fff;transform:scale(1.12);box-shadow:0 0 26px #ffb84a}
#hs .sl.no .ic{animation:hno .24s linear;border-color:#e0322c}
@keyframes hno{20%{transform:translateX(-7px)}45%{transform:translateX(6px)}70%{transform:translateX(-4px)}}
#hs .sl.flip .ic{animation:hflip .16s linear}
@keyframes hflip{0%{transform:scaleX(.1)}100%{transform:scaleX(1)}}
#hs .sl.rdy .ic{animation:hrdy .35s ease-out}
@keyframes hrdy{0%{box-shadow:0 0 0 0 rgba(255,215,130,.95)}100%{box-shadow:0 0 0 22px rgba(255,215,130,0)}}
#hs .sl .gl{position:absolute;filter:drop-shadow(0 1px 2px #000)}
#hs .sl .tx{position:absolute;width:150px;font:600 16px/1.08 'Cinzel',serif;letter-spacing:.02em;color:#f4ead4;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 7px #000}
#hs .sl.cool .tx{color:#968d7c}
#hs .sl .ey{position:absolute;left:0;right:0;top:100%;margin-top:3px;display:flex;gap:4px;justify-content:center}
#hs .sl .ey i{width:17px;height:10px;border-radius:60% 60% 60% 60%/90% 90% 90% 90%;background:radial-gradient(circle at 50% 50%,#1a1009 0 2.6px,#ffcf73 3px 4.4px,#fff6dd 4.8px);box-shadow:0 0 5px rgba(0,0,0,.9);opacity:0;transform:scaleY(.1);transition:opacity .25s,transform .25s cubic-bezier(.2,1.8,.4,1)}
#hs .sl .ey i.on{opacity:1;transform:none}#hs .sl .ey.all i{background:radial-gradient(circle at 50% 50%,#1a0000 0 2.6px,#ff3b22 3px 4.4px,#ffd9cc 4.8px);box-shadow:0 0 9px #ff3b22}
#hs .cn{position:absolute;left:223px;top:115px;width:60px;height:60px}
#hs .hold{position:absolute;right:0;bottom:-20px;font:400 20px/1 'VT323',monospace;color:#cdbf9f;white-space:nowrap;text-shadow:0 0 4px #000,0 0 8px #000}
/* --- escalate meter */
#hf:after{content:'FOCUS';margin:-3px 0 0 3px;font:400 21px/21px 'VT323',monospace;color:#e2d5b6;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 7px #000}
#hu{position:absolute;left:50%;bottom:16px;margin-left:-334px;width:240px;height:8px;background:rgba(8,6,8,.7);border:1px solid rgba(214,196,150,.6);opacity:0;transition:opacity .3s}
#hu.has{opacity:1}#hu b{position:absolute;inset:0;transform-origin:0 50%;background:linear-gradient(90deg,#c8892c,#ffe2a0)}
#hu.full{box-shadow:0 0 16px #ffb84a}#hu span{position:absolute;left:250px;top:-7px;white-space:nowrap;font:400 21px/1 "VT323",monospace;color:#e2d5b6;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 7px #000}
/* --- subtitles, prompts, banners, toasts */
#hq{position:absolute;left:50%;bottom:158px;width:1200px;margin-left:-600px;text-align:center;transition:opacity .2s;opacity:0}
#hq.on{opacity:1}
#hq span{font:600 31px/1.16 'Cormorant',serif;color:#fff8e8;text-shadow:0 1px 2px #000,0 0 14px #000,0 0 5px rgba(0,0,0,.9)}
#hq em{display:block;font:400 21px/1 'VT323',monospace;letter-spacing:.08em;color:#e8c987;margin-bottom:5px;text-shadow:0 0 6px #000,0 1px 0 #000}
#hq.p2 span{font:400 34px/1 'VT323',monospace;color:#fff;text-shadow:0 0 10px #1c46ff,0 0 3px #000}
#hp{position:absolute;left:50%;top:172px;transform:translateX(-50%);padding:11px 24px 12px;background:linear-gradient(90deg,transparent,rgba(8,6,9,.82) 14%,rgba(8,6,9,.82) 86%,transparent);font:600 25px/1.25 'Cormorant',serif;color:#fff5dd;white-space:nowrap;opacity:0;transition:opacity .25s;text-align:center;min-width:560px}
#hp.on{opacity:1}#hp b{font:700 21px/1 'Cinzel',serif;color:#ffd98a;letter-spacing:.04em}
#hn{position:absolute;left:0;right:0;top:50%;height:250px;margin-top:-150px;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;background:linear-gradient(transparent,rgba(3,2,4,.86) 26%,rgba(3,2,4,.86) 74%,transparent)}
#hn .a{font:500 112px/1 'Cinzel',serif;letter-spacing:.12em;padding-left:.12em;white-space:nowrap}
#hn .b{font:italic 600 32px/1.2 'Cormorant',serif;color:#d9ccb0;margin-top:12px;white-space:nowrap}
#hn.go{animation:hban var(--d,3.4s) linear both}
@keyframes hban{0%{opacity:0}9%{opacity:1}80%{opacity:1}100%{opacity:0}}
#hn.go .a{animation:hbsc var(--d,3.4s) cubic-bezier(.1,.6,.3,1) both}
@keyframes hbsc{0%{transform:scale(.86);filter:blur(9px)}12%{filter:blur(0)}100%{transform:scale(1.07)}}
#hn.win .a{color:#ffdf9a;text-shadow:0 0 34px #d98a1e,0 0 6px #fff1c8}
#hn.lose .a{color:#c1262b;text-shadow:0 0 40px #7a0008}
#hn.name .a{color:#f4ead4;text-shadow:0 0 26px rgba(255,190,110,.55);font-size:86px}
#hn.half{background:#0a32c8}#hn.half .a{font:400 92px/1 'VT323',monospace;letter-spacing:.02em;color:#fff}#hn.half .b{font:400 34px/1 'VT323',monospace;color:#cfe0ff}
#hv,#hl{will-change:opacity}      /* their own sheet of glass: when they pulse, the browser only blends, it doesn't paint the whole screen again */
#hv{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 52%,rgba(150,8,14,.62) 100%)}
#hl{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at center,transparent 48%,rgba(90,0,6,.55) 100%)}
#ho{transition:opacity .25s;position:absolute;left:52px;top:200px;display:flex;flex-direction:column;gap:10px}
#ho .to{width:392px;background:#c3c3c3;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:0 12px 34px rgba(0,0,0,.55);color:#111;padding:3px;transform:translateX(-470px);transition:transform .35s cubic-bezier(.2,1.1,.3,1),opacity .3s}
#ho .to.on{transform:none}
#ho .to .t{height:25px;background:linear-gradient(90deg,#10127a,#2f79c8);color:#fff;font:400 22px/25px 'VT323',monospace;padding:0 7px;letter-spacing:.02em;overflow:hidden;white-space:nowrap}
#ho .to .c{display:flex;gap:12px;align-items:center;padding:10px 10px 9px;font:600 17px/1.25 'MeetUI','Segoe UI',sans-serif}
#ho .to .c img{width:40px;height:40px;image-rendering:pixelated;flex:none}
`;
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const BTN = ['light', 'heavy', 'range', 'room'];
const POS = { light: [112, 107], heavy: [214, 5], range: [316, 107], room: [214, 209] };
const YOU = '<i>YOU</i>';
const DIRN = { n: 'STILL', f: 'FORWARD', b: 'BACK', s: 'SIDEWAYS' };

let G, R, E = {}, sc = 1, VW = 1920, VH = 1080, shown = true, v3;
const S = { hp: 1, ghost: 1, ghostT: 0, blocks: [], dmgSum: 0, dmgT: 0, hang: 0, casc: null, key: {}, slot: {}, floats: [], pool: [], boot: 1, vign: 0, subT: 0, promptT: 0, sayT: 0, tagT: 0, tag: '', comboT: 0 };

function layout() {
  sc = Math.min(innerWidth / 1920, innerHeight / 1080); VW = innerWidth / sc; VH = innerHeight / sc;
  R.style.width = VW + 'px'; R.style.height = VH + 'px'; R.style.transform = 'scale(' + sc + ')';
  // the bar's canvas is as sharp as the screen shows it, not sharper
  const k = clamp(sc * (window.devicePixelRatio || 1), 1, 2); if (E.cv && S.res !== k) { S.res = k; E.cv.width = Math.round(1000 * k); E.cv.height = Math.round(90 * k); S.barHp = -1; }
}
// Every attack icon of both forms is painted and decoded while the game loads: in the fight a change of direction only swaps pictures that are there already.
const READY = [];
function warmIcons() { const put = u => { const im = new Image(); im.src = u; im.decode?.().catch(() => {}); READY.push(im); }; try { for (const p of [1, 2]) for (const a of G.attacks?.[p] || []) put(iconURL(a.icon || a.id, p)); for (const id of ['coffee', 'info']) put(iconURL(id, 1)); } catch (e) { G.err?.('hud icons', e); } }
const set = (k, v, f) => { if (S.key[k] !== v) { S.key[k] = v; f(v); } };

function build() {
  if (!document.getElementById('hudfonts')) { const l = document.createElement('link'); l.id = 'hudfonts'; l.rel = 'stylesheet'; l.href = 'lib/fonts/hud/fonts.css'; document.head.appendChild(l); }
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  R = $(`<div id="hud" class="off"><div id="hl"></div><div id="hv"></div>
  <div id="ht"><div class="dot"></div></div>
  <div id="hm"><div class="b h"><u></u><b></b></div><div class="b s"><b></b></div><div class="t"></div><div class="say"></div></div>
  <div id="hfl"></div>
  <div id="he" class="gone"><div class="face"><canvas width="168" height="168"></canvas></div><div class="rk">1</div><div class="nm h-sh"></div>
    <div class="bar hp"><u></u><b></b></div><div class="bar st"><b></b></div><div class="fl"></div><div class="tg"></div></div>
  <div id="hr"></div>
  <div id="hb"><div class="nm h-sh"></div><div class="dm h-sh"></div><canvas width="2000" height="180"></canvas></div>
  <div id="hf"><i></i><i></i><i></i></div><div id="hu"><b></b><span></span></div>
  <div id="hs">${BTN.map(b => `<div class="sl" data-b="${b}" style="left:${POS[b][0]}px;top:${POS[b][1]}px"><div class="ic"><img alt=""><svg class="cd" viewBox="0 0 78 78"><path fill="rgba(4,3,6,.66)"/><circle cx="39" cy="39" r="35" fill="none" stroke="#fff4cf" stroke-width="5" stroke-dasharray="0 300" transform="rotate(-90 39 39)"/></svg></div><div class="ey"><i></i><i></i><i></i></div><div class="gl"></div><div class="tx"></div></div>`).join('')}
    <svg class="cn" viewBox="0 0 60 60"><g fill="none" stroke="#cbb98a" stroke-width="2"><path data-d="f" d="M30 4L38 16H22Z"/><path data-d="b" d="M30 56L38 44H22Z"/><path data-d="s" d="M4 30L16 22V38ZM56 30L44 22V38Z"/><circle data-d="n" cx="30" cy="30" r="6"/></g></svg>
    <div class="hold"></div></div>
  <div id="hq"></div><div id="hp"></div><div id="ho"></div><div id="hn"><div class="a"></div><div class="b"></div></div></div>`);
  (document.getElementById('ui') || document.body).appendChild(R);
  const q = s => R.querySelector(s);
  E = { bar: q('#hb'), bnm: q('#hb .nm'), bdm: q('#hb .dm'), cv: q('#hb canvas'), foc: [...R.querySelectorAll('#hf i')], ult: q('#hu'), ultb: q('#hu b'), ults: q('#hu span'),
    he: q('#he'), face: q('#he canvas'), rk: q('#he .rk'), enm: q('#he .nm'), ehp: q('#he .hp b'), ehu: q('#he .hp u'), est: q('#he .st'), esb: q('#he .st b'), fl: q('#he .fl'), tg: q('#he .tg'), run: q('#hr'),
    ht: q('#ht'), hm: q('#hm'), mh: q('#hm .h b'), mu: q('#hm .h u'), ms: q('#hm .s'), msb: q('#hm .s b'), mt: q('#hm .t'), say: q('#hm .say'), fls: q('#hfl'), sub: q('#hq'), pr: q('#hp'), ban: q('#hn'), to: q('#ho'),
    vg: q('#hv'), low: q('#hl'), slots: {}, cn: [...R.querySelectorAll('#hs .cn [data-d]')], hold: q('#hs .hold'), hs: q('#hs') };
  for (const el of R.querySelectorAll('#hs .sl')) { const o = E.slots[el.dataset.b] = { el, img: el.querySelector('img'), pie: el.querySelector('path'), ring: el.querySelector('circle'), ey: el.querySelector('.ey'), eyes: [...el.querySelectorAll('.ey i')], gl: el.querySelector('.gl'), tx: el.querySelector('.tx') };
    const b = el.dataset.b; const g = o.gl.style, t = o.tx.style;
    if (b === 'light') { g.right = '86px'; g.top = '4px'; t.right = '86px'; t.top = '38px'; t.textAlign = 'right'; }
    if (b === 'range') { g.left = '86px'; g.top = '4px'; t.left = '86px'; t.top = '38px'; t.width = '116px'; }
    if (b === 'heavy') { g.left = '86px'; g.top = '6px'; t.left = '86px'; t.top = '40px'; t.width = '210px'; }
    if (b === 'room') { g.left = '86px'; g.top = '24px'; t.left = '86px'; t.top = '57px'; t.width = '210px'; } }
  E.ctx = E.cv.getContext('2d');
  layout(); addEventListener('resize', layout);
}

// ---------- the boss bar: 50 blocks, like an installer that runs backwards
const NB = 50, X0 = 24, BW = 19.04, BH = 17, Y0 = 9;
function drawBar(dt) {
  const c = E.ctx, b = G.boss; if (!b) return; const p2 = b.phase === 2;
  const still = S.boot >= 1 && !S.blocks.length && S.hp >= .2 && S.barHp === S.hp && S.barP === b.phase && Math.abs(S.ghost - S.hp) < 5e-4 && Math.abs((S.po || 0) - (S.pov || 0)) < .004;
  S.barT = (S.barT || 0) + dt; if (still && S.barT < .03) return; dt = S.barT; S.barT = 0; S.barHp = S.hp; S.barP = b.phase;
  c.setTransform(S.res, 0, 0, S.res, 0, 0); c.clearRect(0, 0, 1000, 90);
  // frame
  c.fillStyle = p2 ? 'rgba(4,8,34,.82)' : 'rgba(10,7,9,.78)'; c.fillRect(X0 - 6, Y0 - 5, 964, BH + 10);
  c.strokeStyle = p2 ? '#dfe8ff' : '#cbb98a'; c.lineWidth = 1.6; c.strokeRect(X0 - 6, Y0 - 5, 964, BH + 10);
  c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 1; c.strokeRect(X0 - 8, Y0 - 7, 968, BH + 14); c.strokeRect(X0 - 4, Y0 - 3, 960, BH + 6);
  for (const s of [-1, 1]) { // finials: the window with the cracked pane
    const x = s < 0 ? X0 - 13 : X0 + 965; c.save(); c.translate(x, Y0 + BH / 2); c.rotate(Math.PI / 4); c.fillStyle = p2 ? '#0a32c8' : '#1a1214'; c.fillRect(-9, -9, 18, 18); c.strokeStyle = p2 ? '#fff' : '#e2cf9c'; c.lineWidth = 1.7; c.strokeRect(-9, -9, 18, 18);
    c.beginPath(); c.moveTo(0, -9); c.lineTo(0, 9); c.moveTo(-9, 0); c.lineTo(9, 0); c.stroke(); c.lineWidth = .8; c.beginPath(); c.moveTo(1, 1); c.lineTo(5, 4); c.lineTo(3, 6); c.lineTo(8, 9); c.stroke(); c.restore(); }
  const bk = S.boot < 1 ? Math.floor((1 - (1 - S.boot) ** 2) * NB) / NB : 1, k = Math.min(S.hp, bk), full = k * NB, low = k < .2, pulse = low ? .75 + .25 * Math.sin(G.rt * 11) : 1;
  const g = S.gr && S.grp === (p2 ? 2 : 1) ? S.gr : (S.grp = p2 ? 2 : 1, S.gr = (() => { const g = c.createLinearGradient(0, Y0, 0, Y0 + BH); if (p2) { g.addColorStop(0, '#cfe0ff'); g.addColorStop(.16, '#5b8cff'); g.addColorStop(.55, '#1c4cf0'); g.addColorStop(1, '#0a259e'); } else { g.addColorStop(0, '#ff9d8c'); g.addColorStop(.16, '#dc4a44'); g.addColorStop(.55, '#a51f2c'); g.addColorStop(1, '#64101c'); } return g; })());
  c.globalAlpha = pulse; c.fillStyle = g;
  for (let i = 0; i < Math.ceil(full - .001); i++) { const w = Math.min(1, full - i) * (BW - 2.6); c.fillRect(X0 + i * BW, Y0, w, BH); }
  // ghost: what the last blow took, still hanging there
  c.globalAlpha = 1; const gh = Math.min(S.ghost, bk) * NB; if (S.boot < 1 && full > 0) { c.fillStyle = '#fff'; c.fillRect(X0 + (full - 1) * BW, Y0, BW - 2.6, BH); } if (gh > full + .01) { c.fillStyle = p2 ? '#ffffff' : '#ffe3a6'; for (let i = Math.floor(full); i < Math.ceil(gh); i++) { const a = Math.max(full, i), z = Math.min(gh, i + 1); if (z > a) c.fillRect(X0 + a * BW, Y0, (z - a) * BW - (z === i + 1 ? 2.6 : 0), BH); } }
  // moving glint
  const gx = (G.rt * 260) % 1700 - 300; if (gx < full * BW + 60) { c.save(); c.beginPath(); c.rect(X0, Y0, full * BW, BH); c.clip(); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(X0 + gx, Y0); c.lineTo(X0 + gx + 46, Y0); c.lineTo(X0 + gx + 30, Y0 + BH); c.lineTo(X0 + gx - 16, Y0 + BH); c.fill(); c.restore(); }
  if (!p2) { const x = X0 + 25 * BW - 1.3; c.fillStyle = '#fff3cf'; c.beginPath(); c.moveTo(x - 6, Y0 + BH + 12); c.lineTo(x + 6, Y0 + BH + 12); c.lineTo(x, Y0 + BH + 3); c.fill(); c.fillRect(x - .8, Y0 - 3, 1.6, BH + 6); }
  // composure: grows from the middle, full = the chair tips over
  const po = S.pov = (S.pov || 0) + ((S.po || 0) - (S.pov || 0)) * Math.min(1, dt * 14); if (po > .01) { const w = 330 * po, hot = po > .75; c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(500 - w - 1, Y0 + BH + 8, w * 2 + 2, 6); c.fillStyle = hot ? (Math.sin(G.rt * 22) > 0 ? '#fff' : '#ff7a2a') : '#f0b050'; c.fillRect(500 - w, Y0 + BH + 9, w * 2, 4);
    if (po > .5) { c.font = "400 19px 'VT323',monospace"; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText('LOSING BALANCE', 640, Y0 + BH + 28); c.fillStyle = hot ? '#ffb27a' : '#f0c98a'; c.fillText('LOSING BALANCE', 640, Y0 + BH + 28); } }
  // blocks that fell out
  for (let i = S.blocks.length; i--;) { const q = S.blocks[i]; q.t += dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; if (q.t > .75) { S.blocks.splice(i, 1); continue; } c.save(); c.globalAlpha = 1 - q.t / .75; c.translate(q.x, q.y); c.rotate(q.r); c.fillStyle = p2 ? '#6f9bff' : '#d4504a'; c.fillRect(-8, -8, 16, 16); c.restore(); }
}

// ---------- faces: a stamp-size portrait for the plate (def.face(ctx,w,h) overrides)
function face(d) {
  const c = E.face.getContext('2d'), W = 168; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
  try { if (G.meeting?.drawFace) { G.meeting.drawFace(c, d, 0, 0, W, W); return; } if (d.face) { d.face(c, W, W); return; } } catch (e) {}
  const l = d.palette || d.colors || {}; let h = 0; for (const ch of d.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, `hsl(${h % 360},22%,34%)`); g.addColorStop(1, `hsl(${h % 360},30%,14%)`); c.fillStyle = g; c.fillRect(0, 0, W, W);
  const sk = l.skin || ['#e8b997', '#c98d63', '#8d5a3a', '#f0cdb0'][h % 4], hr = l.hair || ['#2a1c14', '#5b3a1e', '#111', '#a9a39a'][(h >> 3) % 4], sh = l.shirt || l.top || `hsl(${(h >> 5) % 360},35%,45%)`;
  const hex = v => typeof v === 'number' ? '#' + v.toString(16).padStart(6, '0') : v;
  c.fillStyle = hex(sh); c.beginPath(); c.ellipse(84, 178, 66, 52, 0, 0, 7); c.fill(); c.fillStyle = hex(sk); c.fillRect(70, 104, 28, 30); c.beginPath(); c.ellipse(84, 80, 31, 38, 0, 0, 7); c.fill();
  c.fillStyle = hex(hr); c.beginPath(); c.ellipse(84, 58, 35, 26, 0, Math.PI, 0); c.fill(); c.fillRect(50, 54, 9, 22); c.fillRect(109, 54, 9, 22);
  c.fillStyle = '#1b1512'; c.fillRect(69, 78, 8, 6); c.fillRect(92, 78, 8, 6); c.fillRect(74, 100, 20, 3);
}

// ---------- reading the core without depending on its exact names
const num = (...a) => { for (const v of a) if (typeof v === 'number' && isFinite(v)) return v; return 0; };
function empState(e) { const s = String(e.state?.id || e.state?.name || e.state || e.act?.id || '').toLowerCase(); return s; }
function flagsOf(e) { const s = empState(e);
  return { heal: !!(e.healing || /heal|drink|flask/.test(s)), out: !!(e.exhausted || /exhaust|winded|tired/.test(s)), down: !!(e.down || /down|knock|stagger|stun|hurt|launch/.test(s)), roll: /roll|dash|dodge/.test(s), rec: s === 'attack' && !!e.cur && (e.t || 0) > (e.cur.m?.windup ?? .2) + (e.cur.m?.active ?? .1) }; }
function slotOf(b, btn, dir) {
  try { if (b.peek) return b.peek(btn, dir); } catch (e) {}
  const L = G.attacks?.[b.phase] || []; let a = L.filter(x => x.btn === btn && x.dir === dir && !x.locked); if (!a.length) a = L.filter(x => x.btn === btn && x.dir === 'n'); return a[0] || null; }
function coolOf(b, a) { if (!a) return 0; try { if (b.cdLeft) return b.cdLeft(a); } catch (e) {} const c = b.cd || b.cool || b.cooldowns; let v = c ? (c instanceof Map ? c.get(a.id) : c[a.id]) : 0; if (v && v > 60 + (a.cd || 0)) v = 0; return Math.max(0, num(v)); }

function slots(dt) {
  const b = G.boss, I = G.input; if (!b) return; const dir = b.atk ? S.dir || 'n' : (I.dir || 'n'); S.dir = dir; const dev = I.device;
  set('dir', dir + dev, () => { for (const p of E.cn) { const on = p.dataset.d === dir; p.setAttribute('fill', on ? '#ffd98a' : 'none'); p.setAttribute('stroke', on ? '#fff3cf' : '#8f8468'); }
    E.hold.textContent = ''; });
  if (b.denied && b.denied !== S.den) { S.den = b.denied; const o = E.slots[b.denied.btn]; if (o) { o.el.classList.remove('no'); void o.el.offsetWidth; o.el.classList.add('no'); } }
  const cur = b.atk?.def || b.atk || null, curId = cur?.id, stuck = b.state === 'winded' || b.state === 'stagger';
  for (const n of BTN) { const o = E.slots[n], a = slotOf(b, n, dir), id = a?.id || '';
    if (o.id !== id + dir) { const was = o.id; o.id = id + dir; if (a) { o.img.src = iconURL(a.icon || a.id, b.phase); o.tx.textContent = String(a.name || a.id).toUpperCase(); o.tx.style.fontSize = (a.name || '').length > 17 ? '14px' : ''; } o.img.style.opacity = a ? 1 : 0; if (!a) o.tx.textContent = ''; if (was) { o.el.classList.remove('flip'); void o.el.offsetWidth; o.el.classList.add('flip'); } }
    if (o.dev !== dev) { o.dev = dev; o.gl.innerHTML = I.glyphHTML ? I.glyphHTML(n, 27) : (I.glyph?.(n) || ''); }
    const cd = a ? coolOf(b, a) : 0, tot = Math.max(.01, a?.cd || 1), k = clamp(cd / tot, 0, 1);
    if (o.k !== k && (k <= 0 || k >= .999 || !(o.k > 0) || Math.abs(o.k - k) > .008)) { if (k > 0) { const t = k * Math.PI * 2, x = 39 - Math.sin(t) * 60, y = 39 - Math.cos(t) * 60; o.pie.setAttribute('d', k >= .999 ? 'M0 0H78V78H0Z' : `M39 39L39 -21A60 60 0 ${k > .5 ? 1 : 0} 0 ${x.toFixed(1)} ${y.toFixed(1)}Z`); } else { o.pie.setAttribute('d', ''); if (o.k > 0) { o.el.classList.remove('rdy'); void o.el.offsetWidth; o.el.classList.add('rdy'); } } o.k = k; }
    const fam = a && G.emp?.mem?.familiar ? G.emp.mem.familiar(a.id) : 0, ne = fam > .82 ? 3 : fam > .52 ? 2 : fam > .2 ? 1 : 0; if (o.ne !== ne) { o.ne = ne; o.eyes.forEach((x, i) => x.classList.toggle('on', i < ne)); o.ey.classList.toggle('all', ne === 3); }
    const act = !!curId && curId === id, cls = ((k > 0 || stuck) && !act ? 'c' : '') + (act ? 'a' : ''); if (o.cls !== cls) { o.cls = cls; o.el.classList.toggle('cool', cls === 'c'); o.el.classList.toggle('act', act); }
    const h = act && b.A?.held > .05 && I.held?.(n) ? clamp(b.A.held / 1.2, 0, 1) : 0; if (o.h !== h) { o.h = h; o.ring.setAttribute('stroke-dasharray', h > .08 ? (h * 220).toFixed(0) + ' 300' : '0 300'); o.ring.setAttribute('stroke', h >= 1 ? '#ff6a3a' : '#fff4cf'); }
  }
}

function project(x, y, z) { v3.set(x, y, z).project(G.camera); return v3.z < 1 ? [(v3.x * .5 + .5) * VW, (-v3.y * .5 + .5) * VH] : null; }

const HUD = {
  show(on) { shown = !!on && G.q?.hud !== '0'; },
  sub(who, text, sec) { if (G.save?.settings?.subtitles === false || G.save?.opts?.subtitles === false) return; E.sub.innerHTML = (who ? `<em>${who}</em>` : '') + '<span></span>'; E.sub.lastChild.textContent = text; E.sub.classList.toggle('p2', G.boss?.phase === 2 && who !== ' '); E.sub.classList.add('on'); S.subT = sec || clamp(1.1 + text.length * .055, 1.7, 7); },
  prompt(html, sec = 4) { const I = G.input; html = html.replace(/\[(\w+)\]/g, (m, a) => I.glyphHTML ? I.glyphHTML(a, 32) : `<b>${I.glyph?.(a) || a}</b>`); if (E.pr.innerHTML !== html) E.pr.innerHTML = html; E.pr.classList.add('on'); S.promptT = sec; },
  banner(text, o = {}) { const n = E.ban, d = o.dur || 3.4; n.className = ''; n.querySelector('.a').textContent = text; n.querySelector('.b').textContent = o.sub || ''; n.style.setProperty('--d', d + 's'); const w = text.length; n.querySelector('.a').style.fontSize = w > 20 ? Math.max(48, 112 * 20 / w) + 'px' : ''; void n.offsetWidth; n.className = 'go ' + (o.style || 'win'); },
  toast(o) { const t = $(`<div class="to"><div class="t"></div><div class="c"><img alt=""><div></div></div></div>`); t.querySelector('.t').textContent = o.title || 'PANEFUL'; t.querySelector('.c div').textContent = o.text || ''; t.querySelector('img').src = o.img || iconURL(o.icon || 'info', 1); E.to.appendChild(t); requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('on'))); const T = (o.sec || 4) * 1000; setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 400); }, T); while (E.to.children.length > 3) E.to.firstChild.remove(); G.sfx?.('ui_toast', { vol: .5 }); },
  crash: hang,
  float(text, o = {}) { const e = G.emp, el = S.pool.pop() || document.createElement('div'); el.className = 'hfl ' + (o.cls || ''); el.textContent = text; E.fls.appendChild(el); const p = o.pos || e?.pos; S.floats.push({ el, x: p?.x || 0, y: (p?.y || 0) + (o.y ?? 2.2), z: p?.z || 0, t: 0, d: o.dur || .95, dx: o.dx ?? (Math.random() - .5) * 60, vy: o.vy ?? 70 }); },
  icon: iconURL,
};

function onSay(d) {
  const t = d.text; if (!t) return; const w = String(d.who?.id || d.who || '').toLowerCase(), e = G.emp;
  const isBoss = !w || w === 'boss' || w === 'ceo' || w === 'you', isEmp = !isBoss && e && (w === 'emp' || w === e.def?.id || w === String(e.def?.name).toLowerCase());
  if (d.sub === false) return;
  if (isEmp && G.state === 'fight') { E.say.textContent = t; E.say.classList.add('on'); S.sayT = clamp(1 + t.length * .05, 1.6, 5); }
  else if (G.captions || S.captions) return;
  else HUD.sub(isBoss ? (G.boss?.phase === 2 ? 'PAPERCLYPSE' : 'WILL PORTCULLIS') : (isEmp ? e.def.name : String(d.name || d.who)).toUpperCase(), t, d.dur);
}

// the number at the hit (the WHY next to it is src/systems/why.js, S6)
function onHit(d) {
  const e = d.emp?.pos ? d.emp : G.emp; if (!e || !(d.dmg > 0)) return; const dm = Math.round(d.dmg);
  HUD.float(String(dm), { cls: 'dmg' + (dm >= 34 ? ' big' : ''), y: 1.35, dx: 78, vy: 38, pos: e.pos });      // beside the body: over the head hang the bars, the words and the bubble
}

// half health: the HUD hangs too, goes white, and then leaves the way the cards do when you've won
function hang() {
  G.captions?.clear?.();                                       // the last line of the fight doesn't wander into the scene
  if (!shown || S.hang > 0) return; S.hang = .62; R.classList.add('hung'); E.bnm.innerHTML = YOU + 'WILL PORTCULLIS<small>(Not Responding)</small>';
}
function cascade() {
  const cv = document.createElement('canvas'); cv.width = Math.round(VW); cv.height = Math.round(VH); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;transition:opacity .5s;z-index:3'; const c = cv.getContext('2d'); R.appendChild(cv);
  const L = [], add = (w, h, x, y, f) => { const k = document.createElement('canvas'); k.width = w; k.height = h; try { f(k.getContext('2d')); } catch (e) {} L.push({ k, w, h, x, y, vx: 0, vy: 0, t0: L.length * .1 }); };
  for (const b of ['heavy', 'range', 'room', 'light']) add(78, 78, VW - 40 - 520 + POS[b][0], VH - 34 - 292 + POS[b][1], q => { q.fillStyle = '#fff'; q.fillRect(0, 0, 78, 78); q.fillStyle = '#1b161a'; q.fillRect(2, 2, 74, 74); q.imageSmoothingEnabled = false; q.drawImage(E.slots[b].img, 9, 9, 60, 60); });
  add(88, 88, 52, 44, q => { q.fillStyle = '#fff'; q.fillRect(0, 0, 88, 88); q.drawImage(E.face, 3, 3, 82, 82); });
  add(1000, 42, VW / 2 - 500, VH - 90, q => { q.drawImage(E.cv, 0, 0, E.cv.width, 42 * S.res, 0, 0, 1000, 42); });
  L.forEach((o, i) => { o.vx = (i % 2 ? 1 : -1) * (190 + Math.random() * 320) * (o.x > VW / 2 ? -1 : 1) * (o.w > 500 ? .8 : 1); o.vy = -300 - Math.random() * 420; });
  let t = 0, n = 0; S.casc = { cv, step(dt) { t += dt; for (let q = 0; q < 3; q++) for (const o of L) { if (t < o.t0) continue; const d = dt / 3; o.vy += 2700 * d; o.x += o.vx * d; o.y += o.vy * d; if (o.y + o.h > VH) { o.y = VH - o.h; o.vy *= -.8; } if (q === 1 || o.w < 500) c.drawImage(o.k, Math.round(o.x), Math.round(o.y)); } if (t > 1.9 && !n) { n = 1; cv.style.opacity = 0; } if (t > 2.5) { cv.remove(); S.casc = null; } } };
}

function runStrip() { const r = G.run; if (!r?.list) return; if (G.practice) { set('run', 'practice', () => E.run.innerHTML = ''); return; }      // practice: the yellow strip of the call says it
  const h = r.list.map((e, i) => `<i class="${i < r.index ? 'dead' : i === r.index ? 'now' : ''}"></i>`).join('') + `<span>${r.list.length - r.index} STILL RUNNING</span>`; set('run', h, v => E.run.innerHTML = v); }

export default {
  id: 'hud', order: 80,
  init(g) {
    G = g; v3 = new THREE.Vector3(); build(); warmIcons(); G.hud = HUD;
    if (G.q?.hud === '0') shown = false;
    const on = (n, f) => G.bus.on(n, f);
    on('say', onSay); on('captionsReady', () => S.captions = true); on('hit', onHit);
    on('state', d => { if (d.to === 'fight' || d.to === 'scene') HUD.show(true); });      // the title switches the display off: whoever leaves it gets it back
    on('fight', () => { S.boot = 0; S.ghost = S.hp = num(G.boss?.hp) / num(G.boss?.maxHp, 1000); S.blocks.length = 0; }); on('half', hang); on('sceneEnd', () => { if (S.casc) { S.casc.cv.remove(); S.casc = null; } S.hang = 0; R.classList.remove('hung'); }); on('phase', () => { S.boot = 0; S.ghost = 0; });
    on('bossHurt', d => { S.vign = Math.min(1, .35 + (d.dmg || 10) / 60); S.dmgSum = (S.dmgT > 0 ? S.dmgSum : 0) + (d.dmg || 0); S.dmgT = 1.4; E.bdm.textContent = Math.round(S.dmgSum); E.bdm.classList.add('on'); E.bar.classList.remove('hit'); void E.bar.offsetWidth; E.bar.classList.add('hit'); });
    on('empEnter', d => { const e = d.emp?.def || d.emp; if (!e) return; S.key = {}; E.enm.innerHTML = '<span></span><small></small>'; E.enm.firstChild.textContent = String(e.name).toUpperCase(); E.enm.lastChild.textContent = `${e.title || ''}${e.tenure ? ', ' + e.tenure : e.years != null && e.years * 12 >= 1.5 ? ', ' + yrs(e.years) : ''}`; E.rk.textContent = (d.index ?? G.run?.index ?? 0) + 1; face(e); runStrip(); E.say.classList.remove('on'); });
    on('sceneEnd', d => { if (d.id !== 'intro') return; });
  },
  late(g, dt, raw) {
    raw = Math.min(raw ?? dt, .1); const b = G.boss, e = G.emp, st = G.state, fight = st === 'fight', vis = shown && !G.hideHud && fight && !G.menuOpen;
    if (S.casc) S.casc.step(raw);
    if (S.hang > 0) { if ((S.hang -= raw) > 0) return; R.classList.remove('hung'); S.key.bn = null; try { cascade(); } catch (err) { G.err?.('hud cascade', err); } }
    set('vis', vis + st, () => { R.classList.toggle('off', !(vis || st === 'scene' || st === 'over' || st === 'ending')); E.to.style.opacity = st === 'scene' ? '0' : ''; R.classList.toggle('sc', st === 'scene'); });
    set('parts', vis ? 1 : 0, v => { const o = v ? '1' : '0'; for (const x of [E.bar, E.hs, E.run]) x.style.opacity = o; for (const id of ['hf', 'ht', 'hm']) R.querySelector('#' + id).style.opacity = o; E.ult.style.opacity = v ? '' : '0'; E.he.classList.toggle('gone', !v); E.bar.style.transform = v ? '' : 'translateY(40px)'; });
    // timers that also run in scenes
    if (S.subT > 0 && (S.subT -= raw) <= 0) E.sub.classList.remove('on');
    if (S.promptT > 0 && (S.promptT -= raw) <= 0) E.pr.classList.remove('on');
    if (S.sayT > 0 && (S.sayT -= raw) <= 0) E.say.classList.remove('on');
    if (S.dmgT > 0 && (S.dmgT -= raw) <= 0) E.bdm.classList.remove('on');
    S.vign = Math.max(0, S.vign - raw * 2.2); set('vg', S.vign.toFixed(2), v => E.vg.style.opacity = v);
    if (!b) return;
    const mx = num(b.maxHp, b.hpMax, 1000), hp = clamp(num(b.hp) / mx, 0, 1);
    if (hp < S.hp - 1e-4) { const n = Math.min(14, Math.ceil((S.hp - hp) * NB)); for (let i = 0; i < n; i++) S.blocks.push({ x: X0 + (hp * NB + i) * BW + 8, y: Y0 + 9, vx: (Math.random() - .5) * 150, vy: -60 - Math.random() * 190, r: 0, vr: (Math.random() - .5) * 16, t: 0 }); S.ghostT = .5; if (S.ghost < S.hp) S.ghost = S.hp; }
    if (S.boot < 1) { S.boot = Math.min(1, S.boot + raw / .95); S.ghost = Math.max(S.ghost, 0); }
    S.hp = hp; if (hp > S.ghost) S.ghost = hp; if (S.ghostT > 0) S.ghostT -= raw; else S.ghost += (hp - S.ghost) * Math.min(1, raw * 7);
    set('low', fight && hp < .22 ? (.35 + .3 * Math.sin(G.rt * 7)).toFixed(2) : '0', v => E.low.style.opacity = v);
    if (!vis) { for (const f of S.floats) f.el.remove(); S.floats.length = 0; return; }
    set('bn', b.phase + (b.name || ''), () => { E.bar.classList.toggle('p2', b.phase === 2); E.bnm.innerHTML = YOU + (b.phase === 2 ? 'PAPERCLYPSE<small>the Helpful</small>' : 'WILL PORTCULLIS<small>Lord of Panes</small>') + '<b></b>'; S.key.bt = ''; });
    set('bt', b.state === 'winded' ? 'OUT OF BREATH' : b.state === 'stagger' ? (b.phase === 2 ? 'OFF BALANCE' : 'TIPPED OVER') : '', v => { const t = E.bnm.lastElementChild; if (t?.localName !== 'b') return; if (v) t.textContent = v; t.classList.toggle('on', !!v); });      // no key does anything now: say why
    set('swap', !!G.swap, v => { E.bar.classList.toggle('sw', v); E.he.classList.toggle('sw', v); E.hs.style.display = v ? 'none' : ''; R.querySelector('#hf').style.visibility = E.ult.style.visibility = v ? 'hidden' : ''; });
    drawBar(raw);
    const fo = num(b.focus, b.pips, 0), hasF = b.focus !== undefined || b.pips !== undefined; set('fo', fo + ',' + hasF, () => { E.foc.forEach((x, i) => { x.style.display = hasF ? '' : 'none'; x.classList.toggle('on', i < Math.floor(fo + .001)); }); });
    const ul = b.synergy; if (typeof ul === 'number') { const k = clamp(ul, 0, 1); set('ul', k.toFixed(2) + G.input.device, () => { E.ult.classList.add('has'); E.ultb.style.transform = `scaleX(${k})`; E.ult.classList.toggle('full', k >= 1); E.ults.innerHTML = 'SYNERGY' + (k >= 1 && G.input.glyphHTML ? ' ' + G.input.glyphHTML('ult', 26) : ''); }); }
    if (typeof b.poise === 'number') S.po = 1 - clamp(b.poise / (b.maxPoise || 100), 0, 1);
    slots(raw);
    if (e) {
      if (E.say.classList.contains('on')) { const p = E.pill || (E.pill = document.querySelector('.lrn')); set('pill', !!p?.classList.contains('on'), v => E.say.classList.toggle('up', v)); }      // a colleague's warning hangs there too: one above the other
      const eh = clamp(num(e.hp) / num(e.maxHp, e.def?.hp, 100), 0, 1), sm = num(e.maxSt, e.def?.stamina, 100), es = clamp(num(e.st) / sm, 0, 1), f = flagsOf(e);
      set('eh', eh.toFixed(3), v => { const t = `scaleX(${v})`; E.ehp.style.transform = E.ehu.style.transform = E.mh.style.transform = E.mu.style.transform = t; });
      set('es', es.toFixed(2), v => { E.esb.style.transform = E.msb.style.transform = `scaleX(${v})`; });
      set('eo', f.out, v => { E.est.classList.toggle('out', v); E.ms.classList.toggle('out', v); });
      const hl = num(e.heals, e.flasks), hm = Math.max(hl, num(e.maxHeals, e.def?.heals)); set('fl', hl + '/' + hm, () => { const u = `url(${iconURL('coffee', 1)})`; E.fl.innerHTML = Array.from({ length: Math.min(8, hm) }, (_, i) => `<i class="${i < hl ? '' : 'no'}" style='background-image:${u}'></i>`).join(''); });
      const tag = f.heal ? (e.def?.healTag || 'COFFEE BREAK') : f.out ? 'OUT OF BREATH' : ''; set('tg', tag, v => { E.tg.textContent = E.mt.textContent = v || E.mt.textContent; E.mt.className = 't' + (v ? ' on ' + (f.heal ? 'heal' : 'out') : ''); });
      set('op', f.heal || f.out || f.down || f.rec, v => E.ht.classList.toggle('open', !!v));
      if (S.prevT === undefined || G.t - S.prevT > .05) { S.prev = S.next; S.next = { ...f, atk: /attack|swing|move|poke|combo/.test(empState(e)) }; S.prevT = G.t; }
      const p = e.pos, a = p && project(p.x, (p.y || 0) + 1.15, p.z), h = p && project(p.x, (p.y || 0) + num(e.height, 1.8) + .32, p.z);
      set('tgp', !!tag && !(h && h[0] > 0 && h[0] < VW && h[1] > 0 && h[1] < VH), v => E.tg.classList.toggle('on', v));      // said once: over their head, on the plate only while the head is out of the picture
      if (a) E.ht.style.transform = `translate3d(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px,0)`; if (h) E.hm.style.transform = `translate3d(${clamp(h[0], 70, VW - 70).toFixed(1)}px,${clamp(h[1], 60, VH - 200).toFixed(1)}px,0)`;
      E.ht.style.display = a ? '' : 'none'; E.hm.style.display = h ? '' : 'none';
    }
    if (e && (S.faceT = (S.faceT || 0) - raw) <= 0) { S.faceT = .4; face(e.def); }
    set('runi', (G.run?.index ?? 0) + '/' + (G.run?.list?.length || 0), runStrip);
    for (let i = S.floats.length; i--;) { const f = S.floats[i]; f.t += raw; if (f.t > f.d) { f.el.remove(); S.pool.push(f.el); S.floats.splice(i, 1); continue; } const p = project(f.x, f.y, f.z), k = f.t / f.d; if (!p) { f.el.style.opacity = 0; continue; } const pop = f.t < .1 ? 1.5 - 5 * f.t : 1; f.el.style.transform = `translate3d(${(p[0] + f.dx * (1 - (1 - k) ** 3)).toFixed(1)}px,${(p[1] - f.vy * (1 - (1 - k) ** 2)).toFixed(1)}px,0) translate(-50%,-50%) scale(${pop.toFixed(2)})`; f.el.style.opacity = k > .65 ? ((1 - k) / .35).toFixed(2) : 1; }
  },
};
function yrs(y) { return y < 1 ? (y * 12 < 1.5 ? 'first month' : Math.round(y * 12) + ' months here') : `${y} year${y === 1 ? '' : 's'} here`; }
