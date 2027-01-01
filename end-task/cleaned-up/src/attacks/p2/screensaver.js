// SCREENSAVER (s39). "You seem idle." The company logo comes loose and bounces through the hall for 12 s while you go on fighting.
// HOLD and steer = aim: the floor shows its next bounces. Every wall: next colour, next note, a bit faster, dangerous again.
// Hit it with any swing while it passes you and it flies straight at them. And if it hits the CORNER, exactly: jackpot, the whole call stands up.
// Beat it: it never lies. Look at its line, roll THROUGH it, and don't stand where it comes off the wall.
import fxs from '../../systems/screensaver_fx.js';
const BX = 16.3, BZ = 11.6, TOL = .16, LIFE = 12, SPEED = 8.4;
const SAY = ['You seem idle. Let me start something.', 'Nobody touched anything for ten seconds. Policy.', 'Do not mind this. It only comes on when nobody is working.'];
const CORNER = ['It hit the corner. IT HIT THE CORNER.', 'Thirty years. Thirty years I have waited for this.'];
const CALL = ['IT HIT THE CORNER', 'did everybody see that', 'THE CORNER!!!', 'ok that was worth getting fired for', 'please tell me somebody is recording', 'I have been watching that thing since 1996', 'putting this on my CV'];
const WAIT = ['wait', 'wait wait wait', 'is it going to', 'nobody move', 'oh my god look at the angle'];
const CLOSE = ['SO CLOSE', 'nooo', 'every time', 'I cannot do this for another thirty years', 'almost. story of this company'];
const pick = (G, a) => a[Math.floor((G.rng ? G.rng() : Math.random()) * a.length)];

// where it goes from here: the bounces, and whether one of them is a corner
export function trace(x, z, yaw, n) {
  const pts = [{ x, z }]; let vx = Math.sin(yaw), vz = Math.cos(yaw), corner = -1;
  for (let i = 0; i < n; i++) {
    const tx = Math.abs(vx) < 1e-5 ? 1e9 : ((vx > 0 ? BX : -BX) - x) / vx, tz = Math.abs(vz) < 1e-5 ? 1e9 : ((vz > 0 ? BZ : -BZ) - z) / vz, t = Math.max(0, Math.min(tx, tz));
    x += vx * t; z += vz * t; pts.push({ x, z });
    if (Math.abs(x) > BX - TOL && Math.abs(z) > BZ - TOL) { corner = i + 1; break; }
    if (tx < tz) vx = -vx; else vz = -vz;
  }
  return { pts, corner };
}
// Trick shot. Mirror the hall and every corner lies on a grid: the exact angles that end in one after 3 to 5 walls. Only a hair of help:
// you have to find it (the line on the floor turns white), and only when you really steer.
export function aimed(x, z, yaw, steer) {
  let hit = null, off = .016;
  if (steer) for (let i = -4; i < 4; i++) for (let j = -4; j < 4; j++) {
    const y = Math.atan2((2 * i + 1) * BX - x, (2 * j + 1) * BZ - z), d = Math.abs(Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw))); if (d >= off) continue;
    const t = trace(x, z, y, 6); if (t.corner >= 4 && t.corner <= 6) { off = d; hit = t; hit.yaw = y; }
  }
  if (hit) return hit;
  const t = trace(x, z, yaw, 4); t.yaw = yaw; t.corner = -1; return t;
}

export default {
  id: 'screensaver', name: 'SCREENSAVER', phase: 2, btn: 'range', dir: 'b', cd: 17, move: .1,
  desc: 'The logo bounces through the hall while you fight. Hold and steer to aim. Swing at it to send it at them. Find the corner.',
  tip: 'takes space and stamina for 12 s: start it, then use something else',
  when: G => !G.restorePoint?.active && !G.screensaver?.p,      // never steals the second press of SYSTEM RESTORE
  *run(G, b, A) {
    if (!G.screensaver) fxs.init(G);
    const S = G.screensaver, C = G.combat, from = () => ({ x: Math.max(-BX + .6, Math.min(BX - .6, b.pos.x)), z: Math.max(-BZ + .6, Math.min(BZ - .6, b.pos.z)) });
    let yaw = A.angleTo(), path = null; const T0 = G.t;
    A.track(1.5); A.pose('crown', .4); A.sfx('os-window'); A.say(pick(G, SAY));
    const cam = G.cam?.frame?.({ dist: 4.5, height: 4.5, fov: 7 }, 3.2, { in: .35, out: .5 });    // see where the line goes
    const aim = () => { const w = b.wish?.(); const f = from(); if (w && w.l > .25) yaw = Math.atan2(w.x, w.z); else if (!A.steered) yaw = A.angleTo(); if (w && w.l > .25) A.steered = true; path = aimed(f.x, f.z, yaw, A.steered); S.aim(path, b.pos, G.t - T0); };
    const w = A.windup(.6, { max: 2, keepTrack: true }); let s = w.next(0);
    try { while (!s.done) { aim(); s = w.next(yield); } if (!path) aim(); } finally { S.aim(null); }     // knocked out of it: the line goes too
    if (cam) G.cam?.unframe?.(cam);
    const f = from(); let v = SPEED, n = 0, whack = -9, whacked = false, near = false;
    const crowd = (lines, k) => { if (!G.chat) return; const who = (G.employees || []).filter(x => x && x.id !== G.emp?.id && !x.secret).slice(-7).sort(() => Math.random() - .5), l = lines.slice().sort(() => Math.random() - .5); for (let i = 0; i < k && who[i]; i++) try { G.chat(who[i].id, l[i % l.length], { delay: .15 + i * .5 }); } catch (e) { } };
    A.pose('strike', .12); A.sfx('os-bigclick'); A.shake(.35, .2);
    const note = () => G.sfx?.('os-note' + (n % 8), { pos: p.pos, vol: .9 });
    const go = y => { p.vel.x = Math.sin(y) * v; p.vel.z = Math.cos(y) * v; };
    const p = A.shoot({
      from: { x: f.x, y: 1.55, z: f.z }, vel: { x: Math.sin(path.yaw) * v, y: 0, z: Math.cos(path.yaw) * v }, r: 1.35, dmg: 16, kb: 6, life: LIFE, pierce: true, align: false, mark: false, mesh: S.mesh || undefined, dispose: false,
      onStep(q) {
        const ox = Math.abs(q.pos.x) > BX, oz = Math.abs(q.pos.z) > BZ;
        if (ox || oz) {
          const tol = path.corner > 0 && !whacked && n + 1 === path.corner ? .6 : TOL;
          if (Math.abs(q.pos.x) > BX - tol && Math.abs(q.pos.z) > BZ - tol) return jackpot(q);
          if (ox) { q.pos.x = Math.sign(q.pos.x) * (2 * BX - Math.abs(q.pos.x)); q.vel.x *= -1; } if (oz) { q.pos.z = Math.sign(q.pos.z) * (2 * BZ - Math.abs(q.pos.z)); q.vel.z *= -1; }   // folded back exactly: the line on the floor never lies
          if (path.corner > 0 && !whacked && n === path.corner - 2) crowd(WAIT, 3);
          else if (!near && (ox ? BZ - Math.abs(q.pos.z) : BX - Math.abs(q.pos.x)) < 1.3) { near = true; crowd(CLOSE, 2); }
          v = Math.min(12.5, v * 1.045); go(Math.atan2(q.vel.x, q.vel.z)); q.hit = false; n++; note(); S.bounce(q.pos, n); G.shake?.(.12, .12);
        }
        // your own swing sends it straight at them
        const dx = q.pos.x - b.pos.x, dz = q.pos.z - b.pos.z, e = G.emp;
        if (e && b.atk && b.atk.id !== 'screensaver' && G.t - whack > 1.1 && G.t - T0 > 1.4 && dx * dx + dz * dz < 9.5 && !b.recovering?.()) {
          whack = G.t; whacked = true; v = Math.min(14, v * 1.25); const t = Math.hypot(e.pos.x - q.pos.x, e.pos.z - q.pos.z) / v, ev = e.vel || { x: 0, z: 0 };
          go(Math.atan2(e.pos.x + ev.x * t * .6 - q.pos.x, e.pos.z + ev.z * t * .6 - q.pos.z)); q.hit = false; n++; note(); S.bounce(q.pos, n, true); G.hitstop?.(.07); G.shake?.(.4, .2); G.sfx?.('clip-clink', { pos: q.pos, vol: 1 }); G.bus?.emit('whack', { pos: q.pos });
        }
      },
      onHit(e, q) { q.dmg = Math.max(6, Math.round(q.dmg * .72)); },   // the fifth time it's just embarrassing
      onEnd() { S.end(); },
    });
    p.kind = 'proj'; S.start(p);
    function jackpot(q) {
      const at = { x: Math.sign(q.pos.x) * BX, z: Math.sign(q.pos.z) * BZ }; q.kill(); S.corner(at);
      G.hitstop?.(.22); G.slow?.(.3, .7); G.shake?.(1, 1); G.flash?.(0xffffff, .45); G.sfx?.('os-resolve', { vol: 1 }); G.sfx?.('shutdown-blast', { pos: at, vol: 1 }); G.say?.('boss', pick(G, CORNER));
      C.wave({ at, speed: 15, width: 1.5, maxR: 42, dmg: 28, kb: 9, color: 0xffffff, atk: A.def }); C.wave({ at, speed: 15, width: 1.2, maxR: 42, dmg: 16, kb: 6, delay: .75, color: 0x7fe3ff, atk: A.def });
      G.bus?.emit('cornerHit', { at, bounces: n }); G.bus?.emit('secret', { id: 'corner' });
      crowd(CALL, 5);
    }
    yield .2; A.track(0); A.recover(); A.pose('slump', .35);
    yield .7; A.pose('idle', .3);
  },
};
