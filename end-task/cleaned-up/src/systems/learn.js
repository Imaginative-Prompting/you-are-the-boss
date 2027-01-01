// UI of "they learn" (s78): what the call shouts to the fighter hangs over the fighter as a small speech pill, like a live caption.
// Right -> green tick. Wrong -> struck through, BAITED. So you always see which habit they bank on - and that's your chance.
import { createLearn } from '../meeting/learn.js';
import { createNotes, avatar } from '../meeting/notes.js';
const CSS = `
.lrn{position:absolute;left:0;top:0;will-change:transform;font-family:'MeetUI','Segoe UI',system-ui,sans-serif;pointer-events:none;opacity:0;transition:opacity .14s}
.lrn.on{opacity:1}
.lrn .p{position:relative;display:flex;align-items:center;gap:8px;padding:5px 13px 5px 5px;border-radius:19px;background:rgba(24,24,27,.88);box-shadow:0 6px 22px rgba(0,0,0,.45),0 0 0 1.5px rgba(127,133,245,.95);color:#fff;font-size:16px;font-weight:600;white-space:nowrap;transform-origin:20px 50%;animation:lrnIn .2s cubic-bezier(.2,1.6,.4,1)}
.lrn .p:after{content:'';position:absolute;left:22px;bottom:-6px;border:6px solid transparent;border-top-color:rgba(127,133,245,.95);border-bottom:0}
.lrn canvas{width:28px;height:28px;border-radius:50%;flex:none}
.lrn small{font-size:12px;font-weight:400;color:#b9bbe8;display:block;line-height:13px}
.lrn b{font-weight:600;display:block;line-height:18px;position:relative}
.lrn .bar{position:absolute;left:44px;right:14px;bottom:2px;height:2px;border-radius:2px;background:rgba(127,133,245,.9);transform-origin:0 50%}
.lrn.ok .p{box-shadow:0 6px 22px rgba(0,0,0,.4),0 0 0 1.5px #92c353;opacity:.92}
.lrn.ok .p:after{border-top-color:#92c353}.lrn.ok b{color:#c8ecA0}
.lrn.off .p{opacity:.55;box-shadow:0 4px 14px rgba(0,0,0,.4),0 0 0 1px #777}.lrn.off b{text-decoration:line-through;color:#aaa}.lrn.off .p:after{border-top-color:#777}
.lrn.bad .p{box-shadow:0 6px 26px rgba(0,0,0,.5),0 0 0 2px #ff6a5e;animation:lrnBad .38s linear}
.lrn.bad .p:after{border-top-color:#ff6a5e}
.lrn.bad b{color:#ff9d94}.lrn.bad b:after{content:'';position:absolute;left:-3px;right:-3px;top:9px;height:2.5px;background:#ff5a4d;transform-origin:0 50%;animation:lrnStrike .16s ease-out}
.lrn .tip{display:none;position:absolute;left:8px;bottom:100%;margin-bottom:4px;font-size:16px;line-height:18px;color:#fff;text-shadow:0 1px 3px #000,0 0 3px #000,0 0 10px #000;white-space:nowrap}.lrn .tip.on{display:block}
.lrn,.lrnB{transform-origin:0 0}
.lrnB{position:absolute;left:0;top:0;text-align:right;font-family:'MeetUI','Segoe UI',system-ui,sans-serif;font-weight:700;font-size:30px;letter-spacing:.2em;color:#ffd27a;text-shadow:0 0 22px rgba(255,150,40,.85),0 2px 3px rgba(0,0,0,.8);opacity:0;white-space:nowrap;will-change:transform,opacity}
.lrnB small{display:block;font-size:14px;font-weight:400;letter-spacing:.03em;color:#fff;margin-top:1px;text-shadow:0 1px 4px #000,0 0 12px #000}
@keyframes lrnIn{from{transform:scale(.3)}to{transform:scale(1)}}
@keyframes lrnStrike{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes lrnBad{0%{transform:translateX(0)}20%{transform:translateX(-9px) rotate(-2deg)}40%{transform:translateX(8px) rotate(2deg)}60%{transform:translateX(-5px)}80%{transform:translateX(3px)}100%{transform:none}}
.nohud .lrn,.nohud .lrnB{display:none}`;

export default {
  id: 'learn', order: 58,
  init(G) {
    if (!G.learn) G.learn = createLearn(G);
    const L = G.learn, ui = G.ui || document.getElementById('ui') || document.body;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = document.createElement('div'); el.className = 'lrn';
    el.innerHTML = '<div class="p"><canvas width="56" height="56"></canvas><div><small></small><b></b></div><i class="bar"></i></div><div class="tip"></div>'; ui.appendChild(el); this.tip = el.lastChild;
    const big = document.createElement('div'); big.className = 'lrnB'; ui.appendChild(big);
    this.el = el; this.big = big; this.p = el.firstChild; this.cv = el.querySelector('canvas').getContext('2d'); this.nm = el.querySelector('small'); this.tx = el.querySelector('b'); this.bar = el.querySelector('.bar');
    this.show = 0; this.bigT = 0; this.v = new G.THREE.Vector3(); this.panelT = 0; this.life = 1;
    const M = () => G.meeting;
    try { L.panel = createNotes(G); } catch (e) { console.error('notes panel', e); }
    const pop = (by, text) => {
      const c = this.cv; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 56, 56); avatar(c, G, by, 0, 0, 56);
      this.nm.textContent = L.first(by); this.tx.textContent = text; el.className = 'lrn on'; this.p.style.animation = 'none'; void this.p.offsetWidth; this.p.style.animation = '';
    };
    G.bus.on('callout', d => { pop(d.by, d.text); this.show = this.life = Math.max(1.1, (L.expecting ? L.expecting.until - G.t : 1.6)); this.done = false; this.hint(G, 'callout', 'They learned what you always do next. Do something else.'); M()?.speak?.(d.by, 1.2); G.sfx('callout', { vol: .5 }); G.say(d.by, d.text, { call: true, src: 'learn', shout: true, caption: false }); });
    G.bus.on('called', d => { if (d.solo) return; this.tip.className = 'tip'; el.classList.add('ok'); this.bar.style.transform = 'scaleX(0)'; this.show = .55; this.done = true; });
    G.bus.on('calloff', () => { el.classList.add('off'); this.bar.style.transform = 'scaleX(0)'; this.show = .35; this.done = true; });
    G.bus.on('baited', d => {
      if (d.solo) pop(d.emp?.def?.id || '', d.name + '?'); el.classList.add('on', 'bad'); this.tip.className = 'tip'; this.bar.style.transform = 'scaleX(0)'; this.show = 1.1; this.done = true;
      big.innerHTML = ''; big.append(d.wasted ? 'ROLLED AT NOTHING' : d.streak > 1 ? 'BAITED x' + d.streak : 'BAITED'); const s = document.createElement('small'); s.textContent = d.wasted ? `They expected ${d.name}. You did nothing.` : `They expected ${d.name}.`; big.append(s); this.bigW = big.offsetWidth;
      this.bigT = 1.5; G.sfx('baited', { vol: .8 });
      if (!d.wasted) { G.slow(.45, .22); G.shake(.12, .15); G.bus.emit('fooled', { emp: d.emp, atk: d.atk }); }
    });
    // the wall shows the doc for a moment whenever something is written or struck through
    const flip = sec => { const m = M(); if (!m) return; m.notes = L.notes; if (m.panel === 'chat' || m.panel === 'notes') { m.panel = 'notes'; m.touch?.(); this.panelT = sec; } };
    G.bus.on('note', () => flip(5)); G.bus.on('noteStrike', () => flip(4)); G.bus.on('access', () => flip(7));
    G.bus.on('note', d => { if (d.note && d.note.seen <= 2) M()?.toast?.({ title: `${L.first(d.note.by)} edited "How to beat Will"`, text: d.note.text, icon: 'notes', sec: 4 }); });
    G.bus.on('access', d => M()?.toast?.(d.on ? { title: `${L.first(d.by)} approved your request`, text: 'You can view "How to beat Will" again.', icon: 'unlock', sec: 5 } : { title: 'Your access was removed', text: `${L.first(d.by)} no longer shares "How to beat Will" with you.`, icon: 'lock', sec: 5 }));
    G.bus.on('state', d => { if (d.to !== 'fight') { this.show = 0; } });
  },
  // told three times in a lifetime, then never again
  hint(G, k, text) { const s = G.save.seen || (G.save.seen = {}), n = s['learn_' + k] || 0; this.tip.className = n < 3 ? 'tip on' : 'tip'; this.tip.textContent = text; if (n < 3) s['learn_' + k] = n + 1; },
  update(G, dt, raw) {
    const L = G.learn; if (!L) return;
    if (dt > 0 && L.lastTick !== G.t) L.update(dt);     // when core does not drive it
    if (this.panelT > 0) { this.panelT -= raw; if (this.panelT <= 0 && G.meeting && G.meeting.panel === 'notes') { G.meeting.panel = 'chat'; G.meeting.touch?.(); } }
    L.panel?.update(raw);
  },
  late(G, dt, raw) {
    const e = G.emp, el = this.el, on = this.show > 0 && e && G.state === 'fight';
    if (this.show > 0) this.show -= this.done ? raw : dt;
    if (!on && !(this.bigT > 0)) { if (this.was || el.classList.contains('on')) { el.classList.remove('on'); this.was = false; }     // also one that came during a scene: it used to hang in the corner for a whole fight
      this.big.style.opacity = 0; return; }
    const W = innerWidth, H = innerHeight, v = this.v, sc = Math.min(W / 1920, H / 1080), z = Math.max(.8, Math.min(2, sc));     // sizes go with the window, like the rest of the display
    if (e && e.pos) { v.set(e.pos.x, (e.pos.y || 0) + 2.25, e.pos.z).project(G.camera); let x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * H; if (v.z > 1) { x = W / 2; y = H * .3; } x = Math.min(W - 430 * z, Math.max(120, x)); y = Math.min(H - 260, Math.max(110, y)); this.x = this.x == null ? x : this.x + (x - this.x) * Math.min(1, raw * 22); this.y = this.y == null ? y : this.y + (y - this.y) * Math.min(1, raw * 22); }
    if (on) { this.was = true; el.classList.add('on'); el.style.transform = `translate(${Math.round(this.x - 24 * z)}px,${Math.round(this.y - 20 * sc - (z < 1 ? 52 : 58) * z)}px) scale(${z})`; if (!this.done) this.bar.style.transform = `scaleX(${Math.max(0, this.show / this.life).toFixed(3)})`; }
    else if (this.was || el.classList.contains('on')) { el.classList.remove('on'); this.was = false; }
    if (this.bigT > 0) { this.bigT -= raw; const k = 1.5 - this.bigT, s = k < .12 ? 1.7 - k / .12 * .7 : 1; this.big.style.opacity = Math.min(1, this.bigT * 2.4); this.big.style.transform = `translate(${Math.round(Math.max(this.x - 88 * sc, (this.bigW || 330) * z + 12))}px,${Math.round(this.y - 100 * z - k * 16)}px) scale(${(s * z).toFixed(3)}) translate(-100%,0)`; }
    else this.big.style.opacity = 0;
  },
};
