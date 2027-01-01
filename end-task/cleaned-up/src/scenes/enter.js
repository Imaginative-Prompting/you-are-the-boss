// ENTER (s84): the next one comes up. First time: their own directed entrance (src/cine/entrances/cast.js). After that: under two seconds,
// and any button or the stick starts the fight at once.
import * as THREE from 'three';
import { makeActor } from '../cine/entrances/actor.js';
import { CAST, SHORT } from '../cine/entrances/cast.js';
import { LIFT } from '../props/foggate.js';
import { sweep } from './lose.js';
const PI = Math.PI;
const CSS = `
.ent-card{position:absolute;left:6.2vw;bottom:15.2vh;color:#f7f1e2;text-align:left;pointer-events:none}
.ent-card.r{left:auto;right:6.2vw;text-align:right}
.ent-card .nm{font-family:"Cinzel","Cormorant Garamond",Georgia,serif;font-weight:500;font-size:8.6vh;line-height:1;letter-spacing:.055em;white-space:nowrap;text-shadow:0 0 38px rgba(255,205,120,.38),0 3px 18px rgba(0,0,0,.9)}
.ent-card .nm i{display:inline-block;font-style:normal;opacity:0;transform:translateY(.22em) scale(1.12);filter:blur(9px);animation:entL .62s cubic-bezier(.2,.75,.25,1) forwards}
.ent-card .ln{height:.22vh;margin:1.5vh 0 1.25vh;background:linear-gradient(90deg,#e8c67c,rgba(232,198,124,0));transform:scaleX(0);transform-origin:0 50%;animation:entS .8s .18s cubic-bezier(.2,.8,.2,1) forwards}
.ent-card.r .ln{background:linear-gradient(270deg,#e8c67c,rgba(232,198,124,0));transform-origin:100% 50%}
.ent-card .ti{font:500 2.35vh "Selawik","Segoe UI",system-ui,sans-serif;letter-spacing:.04em;color:#e9e2d0;opacity:0;animation:entF .5s .34s forwards;text-shadow:0 1px 8px #000}
.ent-card .yr{display:flex;align-items:center;gap:.42vh;margin-top:1.5vh;height:2.6vh;font:400 2.9vh "VT323","Courier New",monospace;color:#e8c67c;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 12px rgba(232,180,90,.6)}
.ent-card.r .yr{justify-content:flex-end}
.ent-card .yr b{display:block;width:.42vh;height:2.1vh;background:#e8c67c;box-shadow:0 0 9px rgba(255,190,90,.75);transform:scaleY(0);animation:entT .2s forwards}
.ent-card .yr b.f{margin-right:.7vh}.ent-card .yr span{margin-left:.9vh;opacity:0;animation:entF .3s .5s forwards}
.ent-card.out{transition:opacity .45s,transform .45s;opacity:0;transform:translateX(-1.4vw)}
.ent-card.sm .nm{font-size:6vh}
@keyframes entL{to{opacity:1;transform:none;filter:blur(0)}}@keyframes entS{to{transform:scaleX(1)}}@keyframes entF{to{opacity:1}}@keyframes entT{to{transform:scaleY(1)}}`;
let styled = false;
// where the boss waits: at the far end, looking at the lift. Like every boss, at every new try.
const THRONE = { x: 0, z: -5.6 };

const cache = {};
function parts() {
  if (cache.ball) return cache;
  cache.ball = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, emissive: 0x99a0aa, emissiveIntensity: .5 }));
  const g = new THREE.Group(), cer = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: .25 }); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.048, .042, .105, 20, 1, true), cer)); const cf = new THREE.Mesh(new THREE.CircleGeometry(.045, 20), new THREE.MeshStandardMaterial({ color: 0x23120a, roughness: .15 })); cf.rotation.x = -PI / 2; cf.position.y = .035; g.add(cf);
  const h = new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 8, 16), cer); h.position.x = .058; g.add(h); cer.side = THREE.DoubleSide; g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.keep = true; } }); cache.mug = g; cache.ball.userData.keep = true;
  // the torch of the night guard: a cone of dusty light + a spot on what it hits
  const L = 15, cg = new THREE.ConeGeometry(1, 1, 40, 1, true); cg.translate(0, -.5, 0); cg.rotateX(-PI / 2);
  cache.cone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } },
    vertexShader: `varying float d;varying vec3 n,v;varying vec3 w;void main(){d=position.z;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying float d;varying vec3 n,v,w;uniform float k,t;float h(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}
void main(){float e=pow(abs(dot(n,v)),1.6);float f=pow(1.-clamp(abs(d),0.,1.),1.5);float s=.75+.25*sin(w.x*2.3+t*.7+sin(w.y*3.1-t*.4)*2.)*sin(w.z*1.7-t*.3);gl_FragColor=vec4(vec3(1.,.93,.78)*e*f*s*k*.55,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); cache.cone.scale.set(L * .13, L * .13, L); cache.cone.frustumCulled = false; cache.cone.userData.keep = true; cache.cone.renderOrder = 8;
  return cache;
}

function helpers(G, S, e, b) {
  const lift = G.lift || stubLift(), a = makeActor(G, S, e), def = e.def || {}, L = def.lines || {};
  const H = { G, S, e, a, b, lift, said: false,
    sfx(n, vol = 1, rate = 1) { return S.sfx('enter-' + n, { vol, rate, pos: n === 'ricochet' ? b.pos : { x: a.x, y: 1.2, z: a.z } }); },
    step(v = 1, r = 1) { H.sfx('step', .55 * v, r * (.94 + Math.random() * .12)); },
    line(i = 0) { H.said = true; const all = [].concat(L.enter || []).map(x => typeof x === 'string' ? x : x && x.text).filter(Boolean); const t = all[i === 0 ? (S.long ? 0 : Math.floor(Math.random() * all.length)) : i]; if (t) a.say(t, { kind: 'enter' }); },
    ding(sec = .6) { if (H.already) { H.already = false; lift.open(sec * .6); lift.flash(.7); return; } lift.ride(43, 44, .1); H.sfx('ding'); lift.flash(1); S.at(.16, () => { lift.open(sec); H.sfx('doors'); }); },
    gate(o) { return S.shot({ hand: .3, dof: .3, ...o }); },
    broom() { if (S._broom) return; S._broom = 1; const shot = S.shot, d = new THREE.Vector3(); S.shot = o => { const s = shot.call(S, o), c = G.camera; if (c && c.position.y < .75) { c.getWorldDirection(d).setY(0).normalize(); for (let i = -1; i < 5; i++) sweep(G, c.position.x + d.x * i * .7, c.position.z + d.z * i * .7, .55 + Math.max(0, i) * .12); } return s; }; },
    // what you see: over the shoulder of the chair, them small in the light
    over(o = {}) { if (def.id !== 'nightguard') lift.power(.5); H.count && H.count(); if (b.phase === 2) o = { ...o, p: [2.6, 4.6, -6.8], to: { p: [2.4, 4.5, -6.3] } }; return S.shot({ rel: b, p: S.long ? [1.6, 3.3, -3.9] : [1.75, 3.35, -3.9], l: () => a.head(-.35), lrel: null, fov: S.long ? 30 : 34, dur: 2, damp: 12, hand: .35, dof: .12, to: { p: S.long ? [1.46, 3.25, -3.5] : [1.6, 3.3, -3.5] }, ...o }); },
    // a soft lamp on the camera's side: whoever comes out of the bright lift has a face. It takes one of the lamps that are drawn anyway (lightpool), without a shadow.
    key(int = 20) {
      const Lp = S.light({ spot: true, p: [0, 2.3, 10], to: [0, 1.3, 13], color: 0xffead6, int: 0, dist: 9, angle: .5, pen: 1 }), d = new THREE.Vector3(), h = new THREE.Vector3(); let k = 0, shot = null;
      S.par(function* () { while (true) { yield; h.copy(a.head(0)); d.copy(G.camera.position).sub(h); d.y = 0; const far = d.length(); d.normalize(); const c = Math.cos(.5), q = Math.sin(.5), x = d.x * c + d.z * q, z = d.z * c - d.x * q, r = 2.3;
        Lp.position.set(h.x + x * r, h.y + .55, h.z + z * r); Lp.target.position.set(h.x, h.y - .4, h.z); Lp.target.updateMatrixWorld();
        const out = Math.max(.3, Math.min(1, (13.3 - h.z) / 1.1)), want = a.hidden || (lift.st.open < .3 && h.z > 13) ? 0 : int * out * (far > 8 ? 1.5 : 1);      // in the doorway the lift's own lamp does it
        if (shot !== S._shot) { shot = S._shot; k = want; } k += (want - k) * Math.min(1, S.dt * 7); Lp.intensity = k; } });
      S.end(() => { S._objs = S._objs.filter(o => o !== Lp && o !== Lp.target); const f = () => { Lp.intensity *= .82; if (Lp.intensity > .4) setTimeout(f, 16); else G.scene.remove(Lp, Lp.target); }; f(); });      // it doesn't go out with the cut, it fades while the camera swings round
    },
    hit() { S.shake(.35, .2); H.sfx('hit'); }, blink() { S.fade(.9, 0, '#fff'); S.fade(0, .1); },
    silence() { try { G.music && G.music.stop && G.music.stop(1.2); } catch (x) {} G.bus.emit('music', { name: 'silence' }); },
    fx(n, p, o) { try { G.fx && G.fx.spawn && G.fx.spawn(n, p, o); } catch (x) {} },
    dust(p, k = 1) { H.fx('dust', new THREE.Vector3(p.x, .1, p.z), { scale: k, n: 14 * k }); },
    debris() { for (let i = 0; i < 3; i++) H.fx('sparks', new THREE.Vector3((i - 1) * 1.1, .8 + i * .7, 13.4), { scale: 1.2, n: 26, dir: [0, .4, -1] }); H.fx('debris', new THREE.Vector3(0, 1.4, 13.3), { scale: 1, n: 18, dir: [0, .5, -1] }); },
    sparks(who, sec) { let t = 0; S.par(function* () { while (t < sec) { t += .07; const h = who.hand('R'); H.fx('sparks', new THREE.Vector3(h.x, .06, h.z + .9), { scale: .5, n: 7, dir: [0, .5, 1] }); yield .07; } }); },
    ball(x, y, z) { const m = parts().ball; m.position.set(x, y, z); return S.add(m); },
    mug(who) { const m = parts().mug; S.add(m); let held = true; const v = new THREE.Vector3(); S.par(function* () { while (held) { v.copy(who.hand('R')); m.position.set(v.x + Math.sin(who.yaw) * .1, v.y + .02, v.z + Math.cos(who.yaw) * .1); yield; } });
      return { m, drop() { held = false; const p = m.position.clone(); S.tween(.16, k => m.position.set(p.x, p.y + (.055 - p.y) * k, p.z), 'in2'); m.userData.keep = true; } }; },
    torch(who) {
      const own = who.e.torch; if (own && own.group && own.update) {           // his own lamp (s66): light, cone and glare are all in it. Only point it.
        const to = new THREE.Vector3(0, 1, 6), at = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), keepQ = own.group.quaternion.clone(); own.k = 0; own.on = 1;
        S.par(function* () { while (true) { yield; const g = own.group; if (!g.parent) continue; g.parent.updateWorldMatrix(true, false); g.getWorldPosition(at); d.copy(to).sub(at).normalize(); q.setFromUnitVectors(up, d); g.parent.getWorldQuaternion(pq); g.quaternion.copy(pq.invert().multiply(q)); g.updateMatrixWorld(true); own.update(S.dt, G, true); } });
        S.end(() => own.group.quaternion.copy(keepQ));
        return { aim(x, y, z, sec = .4) { const f = to.clone(), g = new THREE.Vector3(x, y, z); if (!sec) return void to.copy(g); S.tween(sec, k => to.lerpVectors(f, g, k), 'soft'); }, off() {} };
      }
const c = parts().cone; S.add(c); const to = new THREE.Vector3(0, 1, 6), v = new THREE.Vector3(); let on = 0, want = 1; c.material.uniforms.k.value = 0;
      S.par(function* () { while (true) { on += (want - on) * Math.min(1, S.dt * 14); c.material.uniforms.k.value = on; c.material.uniforms.t.value += S.dt; v.copy(who.hand('L')); v.z -= .1; c.position.copy(v); c.lookAt(to); try { who.e.beamAt && who.e.beamAt(to); } catch (x) {} yield; } });
      const lamp = S.light({ p: [0, 1.4, 12], color: 0xffeccb, int: 60, dist: 26, spot: true, to: [0, 1, 0], angle: .2, pen: .6 }); S.par(function* () { while (true) { lamp.position.copy(c.position); lamp.target.position.copy(to); lamp.target.updateMatrixWorld(); lamp.intensity = on * 160; yield; } });
      return { aim(x, y, z, sec = .4) { const f = to.clone(), g = new THREE.Vector3(x, y, z); if (!sec) return void to.copy(g); S.tween(sec, k => to.lerpVectors(f, g, k), 'soft'); }, off() { want = 0; } }; },
    title(o = {}) { if (H.card) return H.card; H.card = card(S, def, o); H.sfx('title', .8); return H.card; },
  };
  return H;
}
function card(S, def, o = {}) {
  if (typeof document === 'undefined') return null;
  if (!styled) { styled = true; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
  for (const t of document.querySelectorAll('#cine .titles .title')) t.animate([{ opacity: getComputedStyle(t).opacity }, { opacity: 0 }], { duration: 180, fill: 'forwards' }); // the last one's ACCESS REVOKED makes room for the next name
  const name = String(def.name || 'THE NEXT ONE').toUpperCase(), yrs = def.years || 0, n = Math.min(60, Math.floor(yrs)); let ticks = '';
  for (let i = 0; i < n; i++) ticks += `<b class="${i % 5 === 4 ? 'f' : ''}" style="animation-delay:${(.42 + i * Math.min(.045, 1 / n)).toFixed(3)}s"></b>`;
  const G = S.G, kt = G.keepsake && G.keepsake.on ? G.keepsake.title && G.keepsake.title() : null;
  const yt = kt ? 'was ' + kt : yrs >= 1 ? n + (n === 1 ? ' year' : ' years') + ' at Paneful' : (def.tenure || Math.max(1, Math.round(yrs * 250)) + (Math.round(yrs * 250) <= 1 ? ' day' : ' days') + ' at Paneful');
  let k = 0; const el = S.dom(`<div class="ent-card ${o.right ? 'r' : ''} ${name.length > 16 || o.small ? 'sm' : ''}"><div class="nm">${[...name].map(c => c === ' ' ? '&nbsp;' : `<i style="animation-delay:${(k++ * .024).toFixed(3)}s">${c}</i>`).join('')}</div><div class="ln"></div><div class="ti">${def.title || ''}</div><div class="yr">${ticks}<span>${yt}</span></div></div>`);
  return el;
}
const stubLift = () => { const f = () => L; const L = new Proxy({ st: {}, U: {} }, { get: (t, k) => k in t ? t[k] : f }); return L; };

export default {
  id: 'enter', max: 30,
  canSkip: (G, d) => !!(d && d.emp && G.save.seen && G.save.seen['enter:' + (d.emp.def && d.emp.def.id)]) || !!G.practice,
  * run(G, S) {
    const e = S.data.emp || G.emp, b = G.boss; if (!e || !b) return;
    const id = (e.def && e.def.id) || 'x', key = 'enter:' + id, seen = G.save.seen || (G.save.seen = {});
    const run = CAST[id] || (e.def && e.def.entrance) || CAST.generic; S.long = !seen[key] && !G.practice || !!G.q && G.q.scene === 'enter' && G.q.first !== '0';
    // the boss rolls back to his end of the room behind the cut
    b.pos.x = THRONE.x; b.pos.z = THRONE.z; if (b.vel) b.vel.x = b.vel.z = 0; b.yaw = 0; if ('seatYaw' in b) b.seatYaw = 0; if ('heading' in b) b.heading = 0;
    const H = helpers(G, S, e, b), a = H.a, lift = H.lift; S.H = H; H.broom(); S.blend = .55;
    const open = lift.st && lift.st.open > .2; if (lift.snap && !open) lift.snap(0); H.already = open;            // straight out of the opening: the doors are moving already
    lift.warm && lift.warm(); lift.cut && lift.cut(0, true); lift.label && lift.label(null); if (lift.st && id !== 'nightguard') lift.power(1);
    S.par(function* () { while (true) { a.tick(S.dt); yield; } }); a.put(0, 15, PI); H.key(id === 'nightguard' ? 8 : id === 'sysadmin' ? 6 : 20);
    S.end(() => { if (e.vel) e.vel.x = e.vel.z = 0; a.speed = 0; a.hidden = false; a.wTo = a.w = 0; lift.part && lift.part(0); lift.close && lift.close(.9); if (id !== 'nightguard') lift.power(1); a.sync(); });
    if (S.long) {
      S.bars(true); yield* run(H); seen[key] = 1; try { G.saveNow(); } catch (x) {}
      if (H.card) H.card.firstChild.classList.add('out');
      S.bars(false); this.place(G, e, b); return;
    }
    // you know them. They know you. One shot, they come out running, the camera falls back behind the chair.
    S.blend = .4; const sp = 6.5; lift.ride(43, 44, .1); H.sfx('ding'); lift.open(.22); lift.flash(1.2); a.put(0, 14.4, PI); lift.part(1.1, a.e.pos); H.title({ small: true }); H.sfx('doors', .7);
    S.shot({ p: [1.5, .7, 7.2], l: () => a.head(-.5), fov: 38, dur: .9, damp: 16, dof: .25, to: { p: [1.9, 1.5, 4.2] }, ease: 'in2' });
    H.H = H; S.par(SHORT[id] ? SHORT[id](H) : a.go(0, 8.4, sp, { from: 5 })); let t = 0, said = false;
    while (t < 1.5) {
      t += S.dt; const I = G.input; if (t > .55 && !said) { said = true; H.line(0); }
      if (t > .35 && I) { const m = I.move || {}; let any = Math.hypot(m.x || 0, m.y || 0) > .5; try { for (const k of ['light', 'heavy', 'range', 'room']) if (I.down ? I.down(k) : false) any = true; } catch (x) {} if (any) break; }
      if (t > .8 && !S._o) { S._o = 1; H.over({ dur: .8 }); }
      yield;
    }
    if (H.card) H.card.firstChild.classList.add('out'); this.place(G, e, b);
  },
  // everybody starts from the same marks, scene watched or not
  place(G, e, b) { if (Math.hypot(e.pos.x - b.pos.x, e.pos.z - b.pos.z) < 9 || e.pos.z > 12.6 || Math.abs(e.pos.x) > 15) { e.pos.x = 0; e.pos.z = 8.4; } e.yaw = Math.atan2(b.pos.x - e.pos.x, b.pos.z - e.pos.z); if (e.root) { e.root.visible = true; e.root.position.set(e.pos.x, 0, e.pos.z); e.root.rotation.set(0, e.yaw, 0); } },
  skip(G, S) {
    const e = S.data.emp || G.emp, b = G.boss; if (!e || !b) return; const id = e.def && e.def.id; G.save.seen['enter:' + id] = 1;
    if (G.room && G.room.lightRow) for (let i = 0; i < (G.room.lightRows || 5); i++) try { G.room.lightRow(i, true); } catch (x) {}
    if (G.lift) G.lift.power(1).label(null); e.pos.x = 0; e.pos.z = 8.4; this.place(G, e, b);
  },
};
