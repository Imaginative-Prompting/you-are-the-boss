// PRINT SCREEN: the photo mode (s100). F2 or both sticks clicked, or G.photo.open() from the pause menu.
// The fight freezes, you fly the camera, pick a filter and a frame (motivational poster, annual report, employee of the month) and save a PNG.
// SPACE / A lets time crawl forward while you hold it, so you can wait for the exact moment the desk leaves the ground.
import * as THREE from 'three';

const POSTERS = [
  ['TEAMWORK', 'There is no I in team. There is now also no team.'],
  ['LEADERSHIP', 'Somebody has to stay seated.'],
  ['LOYALTY', 'It was a two-way street. Then we sold the street.'],
  ['TRANSPARENCY', 'You can see right through all of us.'],
  ['GROWTH', 'Fewer people, more office.'],
  ['FEEDBACK', 'Received, crushed, and archived.'],
  ['RETENTION', 'We tried nothing, and it did not work.'],
  ['WORK-LIFE BALANCE', 'You have recovered one of the two.'],
  ['OPEN-DOOR POLICY', 'The door was open. That was the mistake.'],
  ['SYNERGY', 'One and one is a restructuring.'],
  ['AMBITION', 'Everybody wants the chair. Nobody checks the casters.'],
  ['PATIENCE', '99% complete.'],
  ['AGILITY', 'He has none. He has never needed any.'],
  ['VISION', 'A window on every desk. A desk through every window.'],
  ['COMMUNICATION', 'This could have been an email.'],
  ['PERSEVERANCE', 'Have you tried turning yourself off and on again?'],
];
const POSTERS2 = [
  ['HELPFULNESS', 'It looks like you are trying to survive. Would you like help?'],
  ['FLEXIBILITY', 'Bend. Do not break. Come back as something worse.'],
  ['ATTACHMENT', 'He holds everything together. Mostly you.'],
  ['CHANGE', 'It is coming, it is chrome, and it wears a tie.'],
];
const PAL16 = [[0, 0, 0], [128, 0, 0], [0, 128, 0], [128, 128, 0], [0, 0, 128], [128, 0, 128], [0, 128, 128], [192, 192, 192], [128, 128, 128], [255, 0, 0], [0, 255, 0], [255, 255, 0], [0, 0, 255], [255, 0, 255], [0, 255, 255], [255, 255, 255]];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16 - .5);
// filter: css = cheap live css filter, px = pixel pass at low resolution (live and in the saved picture)
const FILTERS = [
  { n: 'True colour', css: '' },
  { n: '16 colours', px: 'pal' },
  { n: 'Fax', px: 'fax' },
  { n: 'Fatal error', px: 'blue' },
  { n: 'Overtime', css: 'contrast(1.25) saturate(.35) brightness(.9)' },
  { n: 'Golden handshake', css: 'sepia(.55) saturate(1.7) contrast(1.08) hue-rotate(-12deg)' },
  { n: 'Legal hold', css: 'grayscale(1) contrast(1.35)' },
];
const FRAMES = ['None', 'Motivational poster', 'Annual report', 'Employee of the month', 'Wanted (internally)'];
const CSS = `
#photo{position:absolute;inset:0;pointer-events:none;z-index:60;display:none;font-family:Tahoma,Geneva,"Segoe UI",Verdana,sans-serif}
#photo.on{display:block}
#photo canvas.px{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;display:none}
#photo .flash{position:absolute;inset:0;background:#fff;opacity:0}
#photo .win{position:absolute;left:28px;bottom:28px;width:380px;background:#c3c3c3;color:#000;font-size:13px;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:0 12px 40px #000a;padding:3px}
#photo .win h4{margin:0;padding:4px 7px;font-size:13px;font-weight:700;color:#fff;background:linear-gradient(90deg,#0a1f7a,#3f8fd6);display:flex;justify-content:space-between}
#photo .win .r{display:flex;justify-content:space-between;gap:10px;padding:3px 9px}
#photo .win .r b{font-weight:400;color:#333;white-space:nowrap}
#photo .win .r span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px;text-align:right}
#photo .win .k{margin-top:5px;padding:6px 9px 5px;border-top:1px solid #808080;box-shadow:inset 0 1px #fff;color:#222;font-size:12px;line-height:1.5}
#photo .win{pointer-events:auto}#photo .win h4 b{cursor:pointer;width:17px;height:15px;font:700 12px/13px Tahoma,sans-serif;text-align:center;color:#000;background:#c3c3c3;border:1px solid;border-color:#fff #404040 #404040 #fff}
#photo .win .bt{display:flex;gap:6px;padding:7px 7px 6px}#photo .win .bt button{flex:1;font:inherit;font-size:13px;color:#000;background:#c3c3c3;border:2px solid;border-color:#fff #404040 #404040 #fff;padding:5px 4px;cursor:pointer;white-space:nowrap}#photo .win .bt button:active{border-color:#404040 #fff #fff #404040}#photo .win .bt i{font-style:normal;color:#444;font-size:11px;margin-left:6px}
#photo .win kbd{font:inherit;font-weight:700;border:1px solid;border-color:#fff #404040 #404040 #fff;padding:0 4px;background:#d6d6d6}
#photo .toast{position:absolute;right:28px;bottom:28px;background:#c3c3c3;color:#000;border:2px solid;border-color:#fff #404040 #404040 #fff;padding:10px 16px;font-size:13px;opacity:0;transition:opacity .25s}
#photo .fr{position:absolute;inset:0;display:none}
`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const sys = {
  id: 'photomode', order: 990,
  init(G) {
    this.G = G; this.keys = {}; this.on = false; this.fi = 0; this.fr = 0; this.ci = 0;
    this.pos = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.fov = 45; this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ');
    if (typeof document === 'undefined') return;
    const ui = document.getElementById('ui') || document.body;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const el = this.el = document.createElement('div'); el.id = 'photo';
    el.innerHTML = `<canvas class="px" width="480" height="270"></canvas><canvas class="fr"></canvas><div class="flash"></div>
      <div class="win"><h4><span>Print Screen</span><b data-x>×</b></h4><div class="r" style="padding-top:7px"><b>Filter</b><span data-f></span></div><div class="r"><b>Frame</b><span data-r></span></div><div class="r"><b>Caption</b><span data-c></span></div><div class="r"><b>Lens</b><span data-l></span></div><div class="k" data-k></div><div class="bt"><button tabindex="-1" data-go></button><button tabindex="-1" data-x data-b></button></div></div>
      <div class="toast"></div>`;
    ui.appendChild(el);
    this.px = el.querySelector('canvas.px'); this.pctx = this.px.getContext('2d', { willReadFrequently: true });
    this.frc = el.querySelector('canvas.fr'); this.toastEl = el.querySelector('.toast'); this.flashEl = el.querySelector('.flash');
    for (const x of el.querySelectorAll('[data-x]')) x.onclick = () => this.close(); el.querySelector('[data-go]').onclick = () => { this.want = true; };
    G.photo = { get active() { return sys.on; }, open: o => this.open(o), close: () => this.close() };
    // last hand on the camera (after scenes and the fight camera), and first hand on the finished picture
    if (G.gfx && G.gfx.render) { const gfx = G.gfx, r = gfx.render; gfx.render = function (...a) { if (sys.on) sys.apply(); const v = r.apply(gfx, a); if (sys.on) sys.after(); return v; }; }
    const cap = { capture: true };
    addEventListener('keydown', e => {
      if ((e.code === 'F2' || e.code === 'PrintScreen') && !e.repeat) { e.preventDefault(); this.on ? this.close() : this.open(); return; }
      if (!this.on) return;
      e.preventDefault(); e.stopImmediatePropagation(); this.keys[e.code] = 1; if (e.repeat) return;
      if (e.code === 'Escape' || e.code === 'Backspace' || e.code === 'KeyP') this.close();
      else if (e.code === 'KeyF') this.next('fi', FILTERS.length);
      else if (e.code === 'KeyC') this.next('fr', FRAMES.length);
      else if (e.code === 'KeyV') this.next('ci', 9999);
      else if (e.code === 'KeyH') el.querySelector('.win').style.visibility = el.querySelector('.win').style.visibility ? '' : 'hidden';
      else if (e.code === 'Enter') this.want = true;
    }, cap);
    addEventListener('keyup', e => { if (e.code === 'PrintScreen' && !this.on) this.open(); if (this.on) { this.keys[e.code] = 0; e.stopImmediatePropagation(); } }, cap);
    addEventListener('mousemove', e => { if (!this.on) return; e.stopImmediatePropagation(); if (document.pointerLockElement || e.buttons && !e.target?.closest?.('.win')) this.look(e.movementX * .0022, e.movementY * .0022); }, cap);
    addEventListener('mousedown', e => { if (!this.on) return; e.stopImmediatePropagation(); if (e.button === 0 && document.pointerLockElement) this.want = true; }, cap);
    addEventListener('mouseup', e => { if (this.on) e.stopImmediatePropagation(); }, cap);
    addEventListener('wheel', e => { if (!this.on) return; e.stopImmediatePropagation(); if (e.shiftKey || this.keys.KeyR) this.roll += Math.sign(e.deltaY || e.deltaX) * .03; else this.fov = clamp(this.fov + Math.sign(e.deltaY) * 2, 12, 100); this.label(); }, { capture: true, passive: true });
    addEventListener('resize', () => this.on && this.drawFrame());
  },
  look(dx, dy) { const k = this.fov / 55; this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1.45, 1.45); },
  next(k, n) { this[k] = (this[k] + 1) % n; this.label(); this.drawFrame(); this.G.sfx && this.G.sfx('ui_tick', { vol: .5 }); },
  posters() { const b = this.G.boss; return b && b.phase === 2 ? POSTERS2.concat(POSTERS) : POSTERS; },
  caption() { const p = this.posters(); return p[(this.ci + this.seed) % p.length]; },
  open(o) { // o.back: the pause window opened it and wants to come back
    const G = this.G; if (this.on || !this.el || !G.camera || G.state !== 'fight' || !o && (G.paused || G.menu?.isOpen?.())) return; this.on = true; this.pp = Array(17).fill(true); /* what is held down now has to be let go first */ this.padUsed = G.input?.device === 'pad'; /* names the buttons of whatever opened it */ this.back = o?.back || null; try { G.input?.unlock?.(); } catch {} G.photoActive = true; this.was = { p: !!G.paused, ts: G.timeScale, b: G.input && G.input.blocked }; G.paused = true; if (G.input) G.input.blocked = true; this.keys = {}; this.pressed = {};
    this.seed = Math.floor(Math.random() * 97); const c = G.camera; this.pos.copy(c.position); this.e.setFromQuaternion(c.quaternion, 'YXZ'); this.yaw = this.e.y; this.pitch = this.e.x; this.roll = 0; this.fov = this.fov0 = c.fov || 45;
    // everything else on the screen gets out of the picture
    this.hid = []; const ui = this.el.parentElement; for (const ch of ui.children) if (ch !== this.el) { this.hid.push([ch, ch.style.visibility]); ch.style.visibility = 'hidden'; }
    const tc = document.querySelector('#menu .tcall'); if (tc) { this.hid.push([tc, tc.style.visibility]); tc.style.visibility = 'hidden'; } // the yellow strip of the practice call
    this.el.classList.add('on'); this.label(); this.drawFrame(); G.bus && G.bus.emit('photo', { on: true }); G.audio && G.audio.duck && G.audio.duck(.35);
  },
  close() {
    const G = this.G; if (!this.on) return; this.on = false; G.photoActive = false; G.paused = this.was.p; G.timeScale = this.was.ts; if (G.input) { G.input.blocked = this.was.b; G.input.clear && G.input.clear(); } for (const [c, v] of this.hid) c.style.visibility = v; this.hid = [];
    this.el.classList.remove('on'); if (G.camera) { G.camera.fov = this.fov0; G.camera.updateProjectionMatrix(); } G.renderer && (G.renderer.domElement.style.filter = ''); G.bus && G.bus.emit('photo', { on: false });
    const f = this.back; this.back = null; if (f) f(); else if (!G.paused && G.state === 'fight') try { G.input?.lock?.(); } catch {}
  },
  label() {
    const q = s => this.el.querySelector(s), pad = this.padUsed; q('[data-f]').textContent = FILTERS[this.fi].n; q('[data-r]').textContent = FRAMES[this.fr];
    q('[data-c]').textContent = this.fr ? this.caption()[0] : '(needs a frame)'; q('[data-l]').textContent = Math.round(18 / Math.tan(this.fov * Math.PI / 360)) + ' mm' + (Math.abs(this.roll) > .01 ? ', tilted' : '');
    q('[data-k]').innerHTML = pad ? '<kbd>L</kbd> fly <kbd>R</kbd> look <kbd>LT</kbd> <kbd>RT</kbd> down, up <kbd>LB</kbd> <kbd>RB</kbd> zoom<br><kbd>X</kbd> filter <kbd>Y</kbd> frame <kbd>↑</kbd> caption <kbd>→</kbd> let time crawl'
      : '<kbd>W A S D</kbd> fly <kbd>Q</kbd> <kbd>E</kbd> down, up <kbd>drag</kbd> look<br><kbd>wheel</kbd> zoom <kbd>R</kbd>+<kbd>wheel</kbd> tilt <kbd>F</kbd> filter <kbd>C</kbd> frame <kbd>V</kbd> caption<br><kbd>space</kbd> let time crawl <kbd>H</kbd> hide this';
    q('[data-go]').innerHTML = `Take it<i>${pad ? 'A' : 'Enter'}</i>`; q('[data-b]').innerHTML = `Back to work<i>${pad ? 'B' : 'Backspace'}</i>`;
    const gl = this.G.renderer && this.G.renderer.domElement; if (gl) gl.style.filter = this.on ? FILTERS[this.fi].css || '' : ''; this.px.style.display = this.on && FILTERS[this.fi].px ? 'block' : 'none';
  },
  pad(rd) {
    let gp = null; try { gp = [...navigator.getGamepads()].find(p => p && p.connected); } catch {} if (!gp) return; const B = i => !!(gp.buttons[i] && gp.buttons[i].pressed), was = this.pp || {}, now = {}; for (let i = 0; i < 17; i++) now[i] = B(i); this.pp = now; const hit = i => now[i] && !was[i];
    if (now[10] && now[11] && !(was[10] && was[11])) { this.on ? this.close() : (this.padUsed = true, this.open()); return; } if (!this.on) return;
    const ax = i => Math.abs(gp.axes[i] || 0) > .16 ? gp.axes[i] : 0; const any = ax(0) || ax(1) || ax(2) || ax(3); if (any && !this.padUsed) { this.padUsed = true; this.label(); }
    this.px_ = ax(0); this.pz_ = ax(1); this.look(ax(2) * rd * 2.2, ax(3) * rd * 2.2); this.py_ = (gp.buttons[7] ? gp.buttons[7].value : 0) - (gp.buttons[6] ? gp.buttons[6].value : 0);
    if (now[4] || now[5]) { this.fov = clamp(this.fov + (now[4] ? 1 : -1) * 40 * rd, 12, 100); this.label(); }
    if (hit(0)) this.want = true; if (hit(1)) { this.close(); return; } if (hit(2)) this.next('fi', FILTERS.length); if (hit(3)) this.next('fr', FRAMES.length); if (hit(12)) this.next('ci', 9999); this.crawl = now[15];
  },
  update(G, dt, rawDt) { },
  late(G, dt, rawDt) {
    const rd = clamp(rawDt || G.rawDt || 1 / 60, 0, .05); this.pad(rd); if (!this.on || !G.camera) return;
    const K = this.keys, sp = (K.ShiftLeft ? 9 : 3.4) * rd, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); const mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + (this.px_ || 0), mz = (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0) + (this.pz_ || 0), my = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0) + (this.py_ || 0);
    const cp = Math.cos(this.pitch), sp2 = Math.sin(this.pitch); this.pos.x += (mx * cy + mz * sy * cp) * sp; this.pos.z += (-mx * sy + mz * cy * cp) * sp; this.pos.y = clamp(this.pos.y + (my - mz * sp2) * sp, .12, 14);
    this.pos.x = clamp(this.pos.x, -40, 40); this.pos.z = clamp(this.pos.z, -40, 40); const crawl = !!(K.Space || this.crawl); G.paused = !crawl; G.timeScale = crawl ? .14 : this.was.ts;
  },
  apply() {
    const c = this.G.camera; c.position.copy(this.pos); this.e.set(this.pitch, this.yaw, this.roll, 'YXZ'); c.quaternion.setFromEuler(this.e); if (c.fov !== this.fov) { c.fov = this.fov; c.updateProjectionMatrix(); } c.updateMatrixWorld(true);
  },
  after() { // right after the render, before the browser clears the canvas
    try { if (FILTERS[this.fi].px) this.pixels(this.pctx, 480, 270); if (this.want) { this.want = false; this.shoot(); } } catch (e) { this.want = false; console.warn('photo', e); }
  },
  pixels(ctx, w, h) {
    const gl = this.G.renderer.domElement; ctx.drawImage(gl, 0, 0, w, h); const im = ctx.getImageData(0, 0, w, h), d = im.data, mode = FILTERS[this.fi].px;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const t = BAYER[(y & 3) * 4 + (x & 3)]; let r = d[i], g = d[i + 1], b = d[i + 2]; const l = r * .3 + g * .59 + b * .11;
      if (mode === 'pal') { r = r * 1.15 + t * 90; g = g * 1.15 + t * 90; b = b * 1.15 + t * 90; let bi = 0, bd = 1e9; for (let k = 0; k < 16; k++) { const p = PAL16[k], dr = r - p[0], dg = g - p[1], db = b - p[2], q = dr * dr * .9 + dg * dg * 1.2 + db * db * .7; if (q < bd) { bd = q; bi = k; } } const p = PAL16[bi]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; }
      else if (mode === 'fax') { const v = l * 1.5 + t * 150 + ((y * 7 + x) % 97 === 0 ? 60 : 0) > 118 ? 238 : 34; d[i] = v; d[i + 1] = v; d[i + 2] = v - 6; }
      else { const v = l * 1.45 + t * 110; if (v > 165) { d[i] = d[i + 1] = d[i + 2] = 245; } else if (v > 78) { d[i] = 70; d[i + 1] = 110; d[i + 2] = 230; } else { d[i] = 8; d[i + 1] = 20; d[i + 2] = 140; } }
    } ctx.putImageData(im, 0, 0);
  },
  // draws the frame (and nothing else) at any size, live and for the saved file
  paintFrame(x, W, H) {
    const s = H / 1080, [t, sub] = this.caption(), serif = 'Georgia,"Times New Roman",serif', emp = this.G.emp, name = (emp && (emp.name || (emp.def && emp.def.name))) || 'NOBODY', job = (emp && (emp.title || (emp.def && emp.def.title))) || 'Position closed';
    x.clearRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    const hole = (l, tp, r, b, col) => { x.fillStyle = col; x.fillRect(0, 0, W, tp); x.fillRect(0, tp, l, H - tp); x.fillRect(W - r, tp, r, H - tp); x.fillRect(l, H - b, W - l - r, b); };
    if (this.fr === 1) { hole(210 * s, 70 * s, 210 * s, 270 * s, '#050505'); x.strokeStyle = '#e9e5da'; x.lineWidth = 2.5 * s; x.strokeRect(198 * s, 58 * s, W - 396 * s, H - 316 * s); x.fillStyle = '#f3efe4'; x.font = `${88 * s}px ${serif}`; try { x.letterSpacing = 18 * s + 'px'; } catch {} x.fillText(t, W / 2, H - 138 * s, W * .8); try { x.letterSpacing = '0px'; } catch {} x.font = `italic ${31 * s}px ${serif}`; x.fillStyle = '#bdb7a8'; x.fillText(sub, W / 2, H - 76 * s, W * .8); }
    else if (this.fr === 2) { hole(0, 0, 0, 0, '#0000'); const g = x.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, '#0a174000'); g.addColorStop(1, '#0a1740f2'); x.fillStyle = g; x.fillRect(0, H * .55, W, H * .45); x.fillStyle = '#0a1740'; x.fillRect(0, 0, 26 * s, H); x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `700 ${92 * s}px "Segoe UI",Helvetica,Arial,sans-serif`; x.fillText('Annual Report', 90 * s, H - 150 * s); x.font = `300 ${36 * s}px "Segoe UI",Helvetica,Arial,sans-serif`; x.fillText(sub, 94 * s, H - 88 * s, W - 200 * s); x.textAlign = 'right'; x.font = `600 ${30 * s}px "Segoe UI",Helvetica,Arial,sans-serif`; x.fillText('PANEFUL', W - 70 * s, 84 * s); }
    else if (this.fr === 3) { hole(150 * s, 150 * s, 150 * s, 190 * s, '#5a3a1e'); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${i % 2 ? '30,14,4' : '150,100,55'},.10)`; const yy = (i * 97 % 1080) * s; if (yy < 140 * s || yy > H - 180 * s) x.fillRect(0, yy, W, 5 * s); } x.strokeStyle = '#d9b45a'; x.lineWidth = 10 * s; x.strokeRect(146 * s, 146 * s, W - 292 * s, H - 332 * s); x.fillStyle = '#e8c86c'; x.font = `700 ${62 * s}px ${serif}`; x.fillText('EMPLOYEE OF THE MONTH', W / 2, 100 * s); x.fillStyle = '#d9b45a'; x.fillRect(W / 2 - 420 * s, H - 150 * s, 840 * s, 108 * s); x.fillStyle = '#2c1a08'; x.font = `700 ${42 * s}px ${serif}`; x.fillText(String(name).toUpperCase(), W / 2, H - 98 * s, 800 * s); x.font = `italic ${26 * s}px ${serif}`; x.fillText(job + ' (until today)', W / 2, H - 60 * s, 800 * s); }
    else if (this.fr === 4) { hole(300 * s, 210 * s, 300 * s, 260 * s, '#d8c49a'); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(90,60,20,${.03 + (i * 37 % 10) / 200})`; const a = i * 2.399, px = (Math.sin(a * 13.1) * .5 + .5) * W, py = (Math.cos(a * 7.7) * .5 + .5) * H, ins = px > 300 * s && px < W - 300 * s && py > 210 * s && py < H - 260 * s; if (!ins) { x.beginPath(); x.arc(px, py, (3 + i % 17) * s, 0, 7); x.fill(); } } x.strokeStyle = '#3a2408'; x.lineWidth = 5 * s; x.strokeRect(296 * s, 206 * s, W - 592 * s, H - 462 * s); x.fillStyle = '#2b1a06'; x.font = `900 ${128 * s}px ${serif}`; try { x.letterSpacing = 22 * s + 'px'; } catch {} x.fillText('WANTED', W / 2, 160 * s); try { x.letterSpacing = '0px'; } catch {} x.font = `700 ${52 * s}px ${serif}`; x.fillText('FOR ONE LAST QUICK CALL', W / 2, H - 170 * s); x.font = `italic ${30 * s}px ${serif}`; x.fillText('Reward: a mug. ' + sub, W / 2, H - 104 * s, W * .7); }
  },
  drawFrame() { const c = this.frc; if (!c) return; c.style.display = this.on && this.fr ? 'block' : 'none'; if (!this.fr) return; c.width = innerWidth; c.height = innerHeight; c.style.width = '100%'; c.style.height = '100%'; this.paintFrame(c.getContext('2d'), c.width, c.height); },
  shoot() {
    const G = this.G, gl = G.renderer.domElement, W = 1920, H = Math.round(1920 * gl.height / gl.width), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), f = FILTERS[this.fi];
    if (f.px) { x.imageSmoothingEnabled = false; x.drawImage(this.px, 0, 0, W, H); } else { x.filter = f.css || 'none'; x.drawImage(gl, 0, 0, W, H); x.filter = 'none'; }
    if (this.fr) { const fc = document.createElement('canvas'); fc.width = W; fc.height = H; this.paintFrame(fc.getContext('2d'), W, H); x.drawImage(fc, 0, 0); }
    this.flashEl.style.transition = 'none'; this.flashEl.style.opacity = .9; requestAnimationFrame(() => { this.flashEl.style.transition = 'opacity .5s'; this.flashEl.style.opacity = 0; }); G.sfx && G.sfx('photo_shutter', { vol: .8 });
    this.lastShot = c; c.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'end-task-' + (this.fr ? this.caption()[0].toLowerCase().replace(/[^a-z]+/g, '-') : 'print-screen') + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
    G.save && (G.save.photos = (G.save.photos || 0) + 1, G.saveNow && G.saveNow()); G.bus && G.bus.emit('photoTaken', { frame: FRAMES[this.fr], filter: f.n });
    this.toastEl.textContent = 'Saved. It is company property now.'; this.toastEl.style.opacity = 1; clearTimeout(this.tt); this.tt = setTimeout(() => this.toastEl.style.opacity = 0, 1800);
  },
};
export default sys;
