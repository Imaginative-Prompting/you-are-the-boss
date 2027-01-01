// The adapter: PAPERCLYPSE (../clip.js) with the same outside as the CEO, plus what he does by himself:
// light climbs the wire on every windup, the tail turns into an hourglass while he is open, he rears back when hit.
import * as THREE from 'three';
import { createClip, POSES } from '../clip.js';

const PLAY = { slam: ['raise', 'slam'], sweepL: ['whipR', 'sweepL'], sweepR: ['whipL', 'sweepR'], lance: ['drawn', 'spear'], stab: ['drawn', 'bite'], grab: ['grab', 'clasp'], spin: ['coil', 'whirl'], cast: ['raise', 'spread'], throw: ['whipR', 'sweepL'], tower: ['tower', 'spear'], laugh: ['proud', 'proud'], roar: ['raise', 'roar'], taunt: ['loom', 'loom'], point: ['rear', 'point'], shrug: ['question', 'question'] };

export function createPaperclypse(G = {}) {
  const c = createClip(G), root = c.root, j = {}, S = {};
  const obj = n => { const o = new THREE.Object3D(); o.name = n; c.world.add(o); return o; };
  for (const n of ['head', 'neck', 'chest', 'spine', 'hips', 'handL', 'handR', 'gripL', 'gripR']) j[n] = obj(n);
  for (const n of ['mouth', 'eyes', 'chest', 'back', 'overhead', 'floor', 'tail', 'tip']) S[n] = obj('s_' + n);
  S.handL = j.handL; S.handR = j.handR;
  const seq = [], ctx = { pos: new THREE.Vector3(), yaw: 0, target: null, anchored: true }, V = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'); let own = 0, state = '', glow = 0, auto = true, t = 0, gest = 0, bored = 0, tick = 0, wound = false, lastUp = 0, sparkT = 0;
  const free = () => { const B = G.boss; return B && B.root === root && !B.atk && B.state === 'idle' && G.state !== 'scene'; };
  const gesture = (n, sec, tilt = 0) => { if (!free()) return; c.pose(n, .32, { ease: 'back' }); c.ring(.4); c.tilt(tilt); gest = sec; bored = 0; };
  if (G.bus) { G.bus.on('heal', () => gesture('question', 1.05, .24)); G.bus.on('empDead', () => { const B = G.boss; if (B && B.root === root) tick = .7; }); }      // task complete: he bends into a check mark behind the fallen
  const b = {
    root, j, sockets: S, clip: c, tip: S.tip, head: null, view: { tip: S.tip, head: j.head }, ownBase: true, parts: {},
    pose(p, sec = .3, o) {
      seq.length = 0; gest = 0; if (p && typeof p === 'object' && !p.seg) return; own = G.t || 0;
      if (p === 'freeze') { c.freeze(true); c.glitch(.5); return; } c.freeze(false); c.glitch(0);
      if (typeof p === 'string' && !POSES[p]) { if (!b['_' + p]) { b['_' + p] = 1; console.warn('[clip] unknown pose', p); } p = 'idle'; }
      c.pose(p, sec, typeof o === 'string' ? { ease: o } : o || {}); if (p === 'spear' || p === 'lance' || p === 'slam' || p === 'strike' || p === 'lash') c.ring(.35);
    },
    play(n, d = {}) { const [w, a] = PLAY[n] || [n, n]; const W = d.windup ?? .5, A = d.active ?? .14, R = d.recover ?? .7; b.pose(w, W * .85); c.tilt(n === 'taunt' ? .26 : 0); seq.push([W, a, Math.max(.07, A)], [W + A + R * .55, 'idle', Math.max(.25, R * .45)]); t = 0; },
    flinch(dir, k = 1) { c.hurt(Math.min(1.3, k)); if (free() && gest <= 0) { c.pose('hurt', .07); gest = .16; } }, flash() {}, expression(n) { c.mood({ angry: 1.2, roar: 1.3, hurt: -.4, shock: -.6, smug: .7, happy: 0, sad: -.5 }[n] ?? .4); c.tilt(n === 'smug' ? .22 : 0); },
    talk(k) { if (k > .05) c.say(.12); }, setDamage(k) { c.glitch(k > .75 ? (k - .75) * .5 : 0); }, setGlow(k, col) { glow = k; c.charge(k, k > 0 ? col : '#35c8ff'); }, look() {},
    setPath: (curve, sec) => c.follow(curve ? (typeof curve === 'function' ? curve : (u, out) => curve.getPointAt(u, out)) : null, sec), coilAt: c.coilAt, form: c.form, eyes: c.eyesOpen, defeat: c.defeat, tail: c.tail, auto(on) { auto = on; }, reset() { seq.length = 0; c.reset(); },
    update(dt) {
      const B = G.boss, mine = B && B.root === root; t += dt; if (seq.length && t >= seq[0][0]) { const q = seq.shift(); c.pose(q[1], q[2]); if (q[1] !== 'idle') c.ring(.35); }
      const rt = performance.now(); if (rt - lastUp > 900) { c.defeat(0); c.freeze(false); c.follow(null, .01); c.busy(false); c.glitch(0); gest = 0; state = ''; } lastUp = rt;      // back after a loss or a menu: straighten up first
      E.setFromQuaternion(root.quaternion); ctx.pos.copy(root.position); ctx.yaw = E.y; ctx.target = (G.emp && G.emp.pos) || null; ctx.seeThrough = G.state === 'fight' ? .72 : 0;
      if (auto && mine && G.state !== 'scene') {
        const st = B.state || '', wind = !!(B.winding && B.winding()), open = !!(B.open && B.open());
        if (wind && !wound) { c.glint(); if (!(glow > 0)) c.charge(0, '#35c8ff'); } wound = wind; c.charge(Math.max(glow, wind ? .35 + Math.min(.65, (B.A && B.A.held ? B.A.held * .5 : .35)) : 0)); c.busy(open); c.mood(wind ? 1.1 : open ? -.45 : .4); c.tail(B.tailHidden || c.poseName === 'whip' || c.poseName === 'pivot' ? 0 : 1);
        if (st !== state) { if (st === 'stagger') { c.pose('stun', .22); c.ring(1.2); } else if (st === 'winded') c.pose('slump', .4); else if (st === 'dead') c.pose('dead', 1.1); else if (st === 'idle' && state !== '') c.pose('idle', .4); state = st; }
        if (gest > 0) gest -= dt; bored = B.atk || st !== 'idle' ? 0 : bored + dt; if (bored > 5.5 && G.state === 'fight') gesture(['question', 'heart', 'check', 'proud'][(Math.random() * 4) | 0], 1.5, .15);
        if (!B.atk && st === 'idle' && c.poseName !== 'idle' && c.done && !seq.length && gest <= 0) { c.pose('idle', .4); c.tilt(0); }     // tidies up after every attack
        sparkT -= dt; if (c.tipSpeed > .25 && sparkT < 0 && G.fx && G.fx.spawn) { c.tip(V); if (V.y < .5) { sparkT = .035; V.y = .06; try { G.fx.spawn('sparks', V, { n: 6, color: 0x9fd8ff }); } catch { sparkT = 9; } } }
      }
      if (tick > 0 && (tick -= dt) <= 0) { seq.length = 0; c.pose('check', .4, { ease: 'back' }); c.ring(.5); c.charge(.6, '#3dff7a'); c.mood(.2); c.glint(); gest = 3; }
      c.update(dt, ctx);
      c.eyes(j.head.position); j.head.quaternion.copy(c.face.quaternion); S.eyes.position.copy(j.head.position); S.mouth.position.copy(j.head.position); S.mouth.position.y -= .5; c.at(.28, j.neck.position); c.at(.16, j.chest.position); S.chest.position.copy(j.chest.position); S.back.position.copy(j.chest.position); c.at(.08, j.spine.position); c.at(0, j.hips.position);
      c.tip(S.tip.position); c.tailTip(S.tail.position); j.handR.position.copy(S.tip.position); j.gripR.position.copy(S.tip.position); j.handL.position.copy(S.tail.position); j.gripL.position.copy(S.tail.position); S.overhead.position.copy(j.head.position); S.overhead.position.y += 1.6; S.floor.position.set(root.position.x, .02, root.position.z);
    },
  };
  j.tip = S.tip; j.tail = S.tail; return b;
}
export default createPaperclypse;
