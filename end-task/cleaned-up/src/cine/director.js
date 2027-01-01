// The scene player. Plays src/scenes/*.js: camera shots, letterbox, subtitles, titles, fades, hold-to-skip.
// G.director.play('intro', data) -> Promise. While D.active the director owns G.camera.
import * as THREE from 'three';

export const EASE = {
  lin: k => k, linear: k => k,
  in: k => k * k * k, out: k => 1 - Math.pow(1 - k, 3),
  in2: k => k * k, out2: k => 1 - (1 - k) * (1 - k),
  inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  soft: k => k * k * (3 - 2 * k),
  expo: k => k >= 1 ? 1 : 1 - Math.pow(2, -10 * k),
  expoIn: k => k <= 0 ? 0 : Math.pow(2, 10 * k - 10),
  back: k => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2),
  bounce: k => { const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; },
};
const ez = e => typeof e === 'function' ? e : (EASE[e] || EASE.soft);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const noise = (t, s) => Math.sin(t * 1.13 + s) * .5 + Math.sin(t * 2.71 + s * 2.3) * .28 + Math.sin(t * 5.3 + s * 4.1) * .12 + Math.sin(t * 0.47 + s * 7.7) * .4;

const CSS = `
#cine{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden;font-family:"Segoe UI","Selawik","Inter",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif}
#cine .bar{position:absolute;left:0;right:0;height:11.6vh;background:#000;transition:transform .55s cubic-bezier(.6,0,.15,1)}
#cine .bar.t{top:0;transform:translateY(-101%)}#cine .bar.b{bottom:0;transform:translateY(101%)}
#cine.bars .bar{transform:none}
#cine .fade{position:absolute;inset:0;background:#000;opacity:0}
#cine .sub{position:absolute;left:50%;bottom:3.1vh;transform:translateX(-50%);max-width:74vw;text-align:center;color:#f4f2ec;font-size:clamp(17px,2.55vh,34px);line-height:1.28;font-weight:500;text-shadow:0 1px 2px #000,0 0 14px rgba(0,0,0,.9);opacity:0;transition:opacity .16s}
#cine .sub.on{opacity:1}
#cine .sub b{display:inline-block;margin-right:.6em;font-weight:600;color:#a9b0ff;font-size:.78em;letter-spacing:.02em}
#cine .skip{position:absolute;right:2.2vw;bottom:3.1vh;display:flex;align-items:center;gap:10px;color:#eee;font-size:clamp(15px,2vh,26px);text-shadow:0 1px 3px #000,0 0 8px #000;opacity:0;transition:opacity .3s}
#cine .skip.on{opacity:.92}
#cine .skip svg{width:3vh;height:3vh;transform:rotate(-90deg)}
#cine .skip kbd{font:inherit;font-weight:600;border:1px solid #888;border-radius:4px;padding:.1em .5em;background:rgba(20,20,26,.7)}
#cine .mcap{bottom:2vh;z-index:5}#cine .mcap>div{background:none;justify-content:center}#cine .mcap b{color:#a9b0ff}
#cine .title{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;color:#f6f1e4;opacity:0}
#cine .title .bg{position:absolute;left:0;right:0;top:50%;height:26vh;transform:translateY(-50%);background:linear-gradient(90deg,transparent,rgba(0,0,0,.78) 22%,rgba(0,0,0,.78) 78%,transparent);-webkit-mask-image:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent);mask-image:linear-gradient(180deg,transparent,#000 30%,#000 70%,transparent)}
#cine .title h1{position:relative;margin:0;font-weight:400;font-family:"Cormorant Garamond","Cinzel",Georgia,"Times New Roman",serif;font-size:11.5vh;letter-spacing:.14em;text-indent:.14em;line-height:1.05;text-shadow:0 0 34px rgba(255,214,140,.35),0 2px 10px #000}
#cine .title p{position:relative;margin:.8vh 0 0;font-size:2.5vh;letter-spacing:.36em;text-indent:.36em;font-weight:400;color:#cfc6b2;text-shadow:0 1px 6px #000}
#cine .title.win h1{color:#ffe7a8}#cine .title.lose h1{color:#c33a32}
#cine .title.bsod h1,#cine .title.bsod p{font-family:"Cascadia Mono","Lucida Console","Menlo",Consolas,monospace;letter-spacing:0;text-indent:0;color:#fff;text-shadow:none}#cine .title.bsod .bg{display:none}
#cine .title.low{top:77%}#cine .title.low h1{font-size:7.4vh}#cine .title.low .bg{height:19vh}
`;

export function makeDirector(G) {
  const hasDom = typeof document !== 'undefined';
  let root, fadeEl, subEl, skipEl, skipArc;
  if (hasDom) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'cine';
    root.innerHTML = `<div class="fade"></div><div class="layer"></div><div class="bar t"></div><div class="bar b"></div><div class="titles"></div><div class="sub"></div>
      <div class="skip"><span></span><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" fill="none" stroke="#666" stroke-width="4"/><circle class="arc" cx="18" cy="18" r="14" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="0 100"/></svg></div>`;
    document.body.appendChild(root);
    fadeEl = root.querySelector('.fade'); subEl = root.querySelector('.sub'); skipEl = root.querySelector('.skip'); skipArc = root.querySelector('.arc');
    // a key that was already down when the scene began (a held swing) repeats by itself: it doesn't count until it's pressed again
    addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) D._kb = true; D._any = 2.2; D._padUsed = false; });
    addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') D._kb = false; });
    addEventListener('mousedown', () => { D._any = 2.2; D._padUsed = false; });
    document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && !(performance.now() - (G.input?.letAt || -1e9) < 300)) D._any = 2.2; });   // ESC with the mouse held: the page only ever sees this
    // the window isn't in front when a scene ends: the fight waits in the pause window instead of starting without you
    let away = false; addEventListener('blur', () => { away = true; D._kb = false; }); addEventListener('focus', () => { away = false; });
    for (const n of ['keydown', 'pointerdown']) addEventListener(n, () => { away = false; }, true);
    G.bus && G.bus.on('state', d => { if (d.to === 'fight' && away && !(G.q && (G.q.bot || G.q.fight))) setTimeout(() => { if (away && G.state === 'fight' && !G.paused && !(G.practice && G.practice.demo)) G.pause && G.pause(true); }, 0); });
  }

  const D = {
    active: false, id: null, S: null, _kb: false, _any: 0, _hold: 0, _padFree: false, _hint: false, _from: .15, fadeA: 0,
    fadeTo: 0, fadeSp: 0,

    has(id) { return !!find(id); },
    seen(id) { return !!(G.save && G.save.seen && G.save.seen[id]); },

    play(id, data) {
      const sc = typeof id === 'string' ? find(id) : id;
      if (!sc) return Promise.resolve(false);
      if (D.active) D._finish(false);
      return new Promise(res => {
        D.active = true; D.id = sc.id; D.sc = sc; D.res = res; D._hold = 0; D._any = 0; D._kb = false; D._padFree = false;
        const known = typeof sc.canSkip === 'function' ? !!sc.canSkip(G, data || {}) : sc.canSkip !== undefined ? sc.canSkip : D.seen(sc.id);
        // holding skips every scene, also one that's new (not the fake win: it's a trick, and has its own buttons). A new one says so when a key is
        // pressed, the opening right away. The first change at half health lets its frozen screen and the cards play before it listens.
        D.canSkip = known || (sc.id !== 'fakewin' && sc.id !== 'prejoin'); D._hint = known || sc.id === 'intro'; D._from = known || sc.id !== 'transform' ? .15 : 3.2;
        if (navigator.webdriver && G.q && (G.q.fight || G.q.bot || G.q.atk || G.q.p2) && !G.q.enter) D.canSkip = true; // TESTSKIP: test browsers go straight to the fight
        const S = D.S = makeS(G, D, data || {});
        const gr = grade(G);
        D.S0 = { fov: G.camera && G.camera.fov, near: G.camera && G.camera.near, dof: gr && { dofAmount: gr.dofAmount || 0, dofFocus: gr.dofFocus || 6, dofRange: gr.dofRange || 6 } };
        try { G.cam && G.cam.take && G.cam.take(); } catch (e) {}
        if (hasDom) document.body.classList.add('cine');
        const cap = hasDom && G.captions && G.captions.el; if (cap && cap.parentNode !== root) { D._capHome = cap.parentNode; root.appendChild(cap); }
        G.bus && G.bus.emit('cine', { on: true, id: sc.id });
        S._procs.push(proc(sc.run.call(sc, G, S)));
        S._main = S._procs[0];
        D.update(0);
      });
    },

    skip() {
      if (!D.active) return;
      const sc = D.sc, S = D.S;
      try { sc.skip && sc.skip(G, S); } catch (e) { console.error('scene skip', sc.id, e); }
      D._finish(true);
    },

    _finish(skipped) {
      if (!D.active) return;
      const { S, sc, res } = D;
      D.active = false;
      for (const f of S._end.reverse()) { try { f(skipped); } catch (e) { console.error(e); } }
      for (const o of S._objs) { o.parent && o.parent.remove(o); o.traverse && o.traverse(m => { m.geometry && !m.userData.keep && m.geometry.dispose && m.geometry.dispose(); }); }
      if (hasDom) {
        const cap = G.captions && G.captions.el; if (cap && D._capHome) { D._capHome.appendChild(cap); D._capHome = null; }
        document.body.classList.remove('cine'); root.classList.remove('bars'); subEl.classList.remove('on');
        for (const e of S._dom) e.remove();
        root.querySelectorAll('.titles .title').forEach(e => { if (skipped) e.remove(); });
        skipEl.classList.remove('on');
      }
      if (!S.keepFade) { D.fadeTo = 0; D.fadeSp = 1 / (skipped ? .35 : .45); }
      if (G.camera && D.S0.fov) { G.camera.near = D.S0.near; }
      const gr = grade(G); if (gr && D.S0.dof) Object.assign(gr, D.S0.dof);
      if (G.save) { G.save.seen = G.save.seen || {}; if (!G.save.seen[sc.id]) { G.save.seen[sc.id] = 1; try { G.saveNow && G.saveNow(); } catch (e) {} } }
      try { G.cam && G.cam.release && G.cam.release(S.blend === undefined ? (skipped ? .25 : .9) : S.blend); } catch (e) {}
      G.bus && G.bus.emit('cine', { on: false, id: sc.id, skipped });
      D.S = null; D.id = null; D.sc = null;
      const oe = D.onEnd; D.onEnd = null; res(!skipped); oe && oe(skipped);
    },

    update(raw) {
      raw = G.paused ? 0 : Math.min(raw || 0, .1);
      if (raw > 0) { if (D._rt === G.rt && G.rt !== undefined) return; D._rt = G.rt; }   // once per frame, however many callers there are
      if (hasDom && D.fadeSp && D.fadeA !== D.fadeTo) {
        const s = D.fadeSp * raw; D.fadeA = D.fadeA < D.fadeTo ? Math.min(D.fadeTo, D.fadeA + s) : Math.max(D.fadeTo, D.fadeA - s);
        fadeEl.style.opacity = D.fadeA;
      }
      if (!D.active) return;
      const S = D.S;
      // hold to skip
      if (D.canSkip && hasDom) {
        let pad = false, any = false; try { for (const p of navigator.getGamepads()) if (p && p.buttons) { if (p.buttons[0]?.pressed || p.buttons[1]?.pressed || p.buttons[9]?.pressed) pad = true; if (p.buttons.some(b => b && b.pressed)) any = true; } } catch (e) {}
        if (any) { D._any = 2.2; D._padUsed = true; } if (!pad) D._padFree = true;
        const down = (pad && D._padFree || D._kb) && S.t > D._from;
        D._any = down ? 2.2 : Math.max(0, D._any - raw);
        D._hold = clamp(D._hold + (down ? raw : -raw * 3), 0, .5);
        skipEl.classList.toggle('on', S.t > D._from && (D._any > 0 || D._hint && S.t < 2.2 && S.t > .3));
        skipEl.firstElementChild.innerHTML = D._padUsed || G.input?.device === 'pad' ? 'Hold <kbd>A</kbd> to skip' : 'Hold <kbd>Space</kbd> to skip';
        skipArc.setAttribute('stroke-dasharray', (D._hold / .5 * 88) + ' 100');
        if (D._hold >= .5) { D._hold = 0; D.skip(); return; }
      }
      const dt = raw * (S.rate || 1);
      S.dt = dt; S.t += dt;
      for (let i = 0; i < S._tw.length; i++) {
        const w = S._tw[i]; w.t += dt; const k = clamp(w.t / w.d, 0, 1);
        try { w.f(w.e(k), k); } catch (e) { console.error('scene tween', e); w.t = w.d; }
        if (k >= 1) S._tw.splice(i--, 1);
      }
      for (let i = 0; i < S._procs.length; i++) {
        const p = S._procs[i];
        try { step(p, dt); } catch (e) { console.error('scene', D.id, e); p.done = true; }
        if (!D.active || D.S !== S) return;
        if (p.done && p !== S._main) S._procs.splice(i--, 1);
      }
      if (S._subT > 0 && (S._subT -= raw) <= 0) subEl && subEl.classList.remove('on');
      S._cam(dt);
      if (S._main.done) D._finish(false);
    },
  };

  function find(id) {
    const r = G.scenes || (G.registry && G.registry.scenes) || (G.reg && G.reg.scenes);
    if (!r) return D.scenes && D.scenes[id];
    if (r.get) return r.get(id);
    if (Array.isArray(r)) return r.find(s => s.id === id);
    return r[id];
  }
  D.root = root; D.fadeEl = fadeEl; D.subEl = subEl;
  return D;
}

const grade = G => { const p = G.post || (G.gfx && (G.gfx.post || G.gfx.pipe)); return p && p.grade; };
function proc(gen) { return { g: gen, w: 0, done: false, frame: true }; }
function step(p, dt) {
  if (p.done) return;
  if (!p.g || !p.g.next) { p.done = true; return; }
  if (p.frame) p.w = 0; else p.w -= dt;
  p.frame = false;
  let guard = 0;
  while (p.w <= 1e-6 && guard++ < 200) {
    const r = p.g.next(dt);
    if (r.done) { p.done = true; return; }
    if (typeof r.value === 'number') p.w += r.value; else { p.frame = true; return; }
  }
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
export function objOf(x) {
  if (!x) return null; if (x.isObject3D) return x;
  for (const k of ['obj', 'root', 'group', 'mesh', 'model', 'object']) if (x[k] && x[k].isObject3D) return x[k];
  if (x.rig) return objOf(x.rig); if (x.body) return objOf(x.body); return null;
}
function resolve(x, out, rel, up) {
  if (typeof x === 'function') x = x();
  if (!x) return out.set(0, 0, 0);
  if (Array.isArray(x)) out.set(x[0], x[1], x[2]);
  else if (x.isVector3) out.copy(x);
  else { const o = objOf(x); if (o) { o.updateWorldMatrix(true, false); out.setFromMatrixPosition(o.matrixWorld); if (up) out.y += up; return out; } if (x.pos) { out.set(x.pos.x, (x.pos.y || 0), x.pos.z); } else if (x.x !== undefined) out.set(x.x, x.y || 0, x.z || 0); return out; }
  if (rel) {
    let px, pz, py = 0, yaw;
    if (rel.pos && rel.yaw !== undefined) { px = rel.pos.x; pz = rel.pos.z; py = rel.pos.y || 0; yaw = rel.yaw; }
    else { const o = objOf(rel); o.updateWorldMatrix(true, false); _m.copy(o.matrixWorld); return out.applyMatrix4(_m); }
    const s = Math.sin(yaw), c = Math.cos(yaw), x0 = out.x, z0 = out.z;
    out.set(px + c * x0 + s * z0, out.y + py, pz - s * x0 + c * z0);
  }
  return out;
}

function makeS(G, D, data) {
  const hasDom = typeof document !== 'undefined';
  const S = {
    data, t: 0, dt: 0, rate: 1, _procs: [], _tw: [], _end: [], _objs: [], _dom: [], _subT: 0, _shot: null, _shk: 0, _shkT: 0, _shkD: 1,
    G, THREE, EASE, first: !D.seen(D.id), get cam() { return G.camera; },
    V: (x, y, z) => new THREE.Vector3(x, y, z),
    lerp, clamp,
    /** a new shot = a cut; it moves by itself for `dur` seconds */
    shot(o) {
      const s = Object.assign({ fov: 40, roll: 0, dur: 3, ease: 'soft', hand: .25 }, o);
      if (o.from) s.p = o.from; if (o.look) s.l = o.look; if (o.time) s.dur = o.time;
      s.t = 0; s.seed = Math.random() * 100; s.e = ez(s.ease);
      if (s.blend && S._shot) { s.bp = G.camera.position.clone(); s.bq = G.camera.quaternion.clone(); s.bf = G.camera.fov; }
      S._shot = s; S._shk *= .3;
      if (!s.quiet) G.bus && G.bus.emit('cut', { id: D.id });
      S._cam(0);
      return s;
    },
    _cam(dt) {
      const s = S._shot; if (!s || !G.camera) return;
      s.t += dt; const k0 = clamp(s.t / s.dur, 0, 1), k = s.e(k0), c = G.camera, T = s.to || {};
      resolve(s.p, _v, s.rel);
      if (T.p) { resolve(T.p, _w, s.rel); _v.lerp(_w, k); }
      const px = _v.x, py = _v.y, pz = _v.z;
      resolve(s.l, _v, s.lrel === undefined ? s.rel : s.lrel, s.lup);
      if (T.l) { resolve(T.l, _w, s.lrel === undefined ? s.rel : s.lrel, s.lup); _v.lerp(_w, k); }
      if (s.damp && s._l) { s._l.lerp(_v, 1 - Math.exp(-s.damp * dt)); _v.copy(s._l); } else if (s.damp) s._l = _v.clone();
      const h = s.hand || 0, tt = s.t * 1.4 + s.seed;
      c.position.set(px + noise(tt, 1) * .03 * h, py + noise(tt, 2) * .03 * h, pz + noise(tt, 3) * .03 * h);
      c.up.set(0, 1, 0); c.lookAt(_v);
      let roll = lerp(s.roll, T.roll === undefined ? s.roll : T.roll, k);
      let rx = noise(tt, 11) * .006 * h, ry = noise(tt, 12) * .006 * h, rz = roll * Math.PI / 180 + noise(tt, 13) * .004 * h;
      if (S._shkT > 0) { S._shkT -= dt; const a = S._shk * Math.max(0, S._shkT / S._shkD), f = s.t * 38; rx += Math.sin(f * 1.1 + 1) * .03 * a; ry += Math.sin(f * 1.37 + 3) * .03 * a; rz += Math.sin(f * .93 + 5) * .035 * a; c.position.y += Math.sin(f * 1.7) * .05 * a; }
      _e.set(rx, ry, rz); _q.setFromEuler(_e); c.quaternion.multiply(_q);
      let fov = lerp(s.fov, T.fov === undefined ? s.fov : T.fov, k);
      if (s.blend && s.bp && s.t < s.blend) { const b = 1 - EASE.inOut(clamp(s.t / s.blend, 0, 1)); c.position.lerp(s.bp, b); c.quaternion.slerp(s.bq, b); fov = lerp(fov, s.bf, b); }
      if (s.near) c.near = s.near; else c.near = Math.min(D.S0 ? D.S0.near || .1 : .1, .1);
      c.fov = fov; c.updateProjectionMatrix(); c.updateMatrixWorld();
      const gr = grade(G);
      if (gr && gr.dofAmount !== undefined) {
        const d = typeof s.dof === 'object' ? s.dof.amount || s.dof.blur || .8 : s.dof, foc = typeof s.dof === 'object' && s.dof.dist;
        gr.dofAmount = d === undefined ? (fov < 40 ? .7 : .12) : +d; gr.dofFocus = foc || c.position.distanceTo(_v); gr.dofRange = s.range || Math.max(.5, gr.dofFocus * .55);
      }
      s.each && s.each(k, k0);
    },
    tween(d, f, e) { S._tw.push({ t: 0, d: Math.max(d, 1e-4), f, e: ez(e) }); },
    * tw(d, f, e) { let t = 0; const q = ez(e); while (t < d) { t += S.dt; const k = clamp(t / d, 0, 1); f(q(k), k); if (k >= 1) break; yield; } },
    par(gen) { const p = proc(typeof gen === 'function' ? gen() : gen); S._procs.push(p); return p; },
    * wait(p) { while (p && !p.done) yield; },
    at(sec, f) { S.par((function* () { yield sec; f(); })()); },
    end(f) { S._end.push(f); },
    add(o, parent) { (parent || G.scene).add(o); S._objs.push(o); return o; },
    light({ p = [0, 3, 0], color = 0xffffff, int = 30, dist = 14, spot, to, angle = .5, pen = .6, shadow } = {}) {
      const L = spot ? new THREE.SpotLight(color, int, dist, angle, pen, 1.6) : new THREE.PointLight(color, int, dist, 1.8);
      resolve(p, L.position); if (spot) { resolve(to || [0, 0, 0], L.target.position); S.add(L.target); if (shadow) L.castShadow = true; }
      return S.add(L);
    },
    sub(who, text, dur) {
      if (!hasDom) return; const el = D.subEl;
      el.innerHTML = (who ? `<b>${who}</b>` : '') + text; el.classList.add('on'); S._subT = dur || Math.max(1.4, .55 + text.length * .062);
    },
    say(who, text, o = {}) {
      const name = o.name === undefined ? (who === 'boss' ? 'Will Portcullis' : (typeof who === 'string' ? who : who && (who.name || (who.def && who.def.name)) || '')) : o.name;
      if (!o.nosub && !G.captions) S.sub(name, text, o.dur);   // the live captions of the call do it when they are there
      try { G.say && G.say(who, text, Object.assign({ cine: true }, o)); } catch (e) { console.warn('say', e); }
    },
    title(text, o = {}) {
      if (!hasDom) return; const e = document.createElement('div'); e.className = 'title ' + (o.style || 'souls') + (o.low ? ' low' : '');
      e.innerHTML = `<div class="bg"></div><h1>${text}</h1>` + (o.sub ? `<p>${o.sub}</p>` : ''); D.root.querySelector('.titles').appendChild(e);
      const dur = (o.dur || 3) * 1000, h = e.querySelector('h1'), i = o.in === undefined ? .18 : o.in;
      e.animate([{ opacity: 0 }, { opacity: 1, offset: i }, { opacity: 1, offset: .78 }, { opacity: 0 }], { duration: dur, easing: 'linear', fill: 'both' });
      if (o.style !== 'bsod') h.animate([{ letterSpacing: '.10em', filter: 'blur(6px)' }, { letterSpacing: '.14em', filter: 'blur(0)', offset: i }, { letterSpacing: '.19em' }], { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
      setTimeout(() => e.remove(), dur + 60); return e;
    },
    fade(a, sec = .5, color) { if (!hasDom) return; if (color) D.fadeEl.style.background = color; D.fadeTo = a; if (!sec) { D.fadeA = a; D.fadeEl.style.opacity = a; } else D.fadeSp = Math.max(.01, Math.abs(a - D.fadeA)) / sec; },
    black(sec = .3) { S.fade(1, 0, '#000'); S.at(sec, () => S.fade(0, .5)); },
    white(sec = .5) { S.fade(1, 0, '#fff'); S.fade(0, sec); },
    bars(on = true) { hasDom && D.root.classList.toggle('bars', !!on); },
    slow(k, sec) { try { G.slow && G.slow(k, sec); } catch (e) {} },
    shake(a = .5, t = .5) { a *= G.save?.settings?.shake ?? 1; S._shk = Math.max(a, S._shkT > 0 ? S._shk : 0); S._shkT = S._shkD = t; },
    sfx(n, o) { try { return G.sfx && G.sfx(n, o); } catch (e) {} },
    music(n, o) { try { G.music && (G.music.play ? G.music.play(n, o) : G.music(n, o)); } catch (e) {} G.bus && G.bus.emit('music', { name: n, ...(o || {}) }); },
    dom(html, css) { if (!hasDom) return null; const e = document.createElement('div'); e.style.cssText = 'position:absolute;inset:0;' + (css || ''); e.innerHTML = html; D.root.querySelector('.layer').appendChild(e); S._dom.push(e); return e; },
    objOf, resolve: (x, rel) => resolve(x, new THREE.Vector3(), rel),
  };
  return S;
}
