// How each of them walks into the boss room (s84). Real players do this at a fog gate: one rolls at nothing, one is on the phone,
// one goes straight back out, one shows off, one just walks. 4-6 s each, and every one says how that person is going to fight.
// H = {G,S,e,a (actor),b (boss),lift,line(i),title(),ding(),gate(),over(),step()}  world: lift door z=13.9, room towards -Z, boss at H.b.pos
import * as THREE from 'three';
const PI = Math.PI;
const TRAY = { shL: [-.5, 0, .16], elL: [-1.15, 0, 0], shR: [-.5, 0, -.16], elR: [-1.15, 0, 0] };
const PHONE = { shL: [-.55, .3, .5], elL: [-2.35, 0, 0], handL: [0, 0, .2] };
const SHOULDER = { shR: [-.35, 0, -.35], elR: [-2.1, 0, 0], handR: [-.5, 0, 0] };
const LOW = { shR: [.18, 0, -.28], elR: [-.25, 0, 0], handR: [.35, 0, 0] };
const BROLLY = { handR: [0, 0, -1.2] };      /* the umbrella leans upright at his shoulder, the handle in his hand, beside his face */
const FOLD = { shL: [-.55, -.35, -.05], elL: [-1.75, 0, 0], shR: [-.6, .35, .05], elR: [-1.65, 0, 0] };

export const CAST = {
  // KEVIN: stands in the lift facing the wrong wall. Then rolls. At nothing. Twice.
  * intern(H) {
    const { S, a, lift } = H; a.put(0, 15, 0).mood('happy').carry({ ...TRAY, ...BROLLY }, 10);
    H.gate({ p: [1.6, .8, 7.3], l: () => { const h = a.head(-.42); return [h.x + .12, h.y, h.z]; }, fov: 30, dur: 3.4, damp: 7, to: { p: [1.15, 1.15, 8.2] } });
    yield .1; H.ding(.4); lift.part(.95, a.e.pos); yield .6;
    a.carry({ head: [0, .75, .06] }); yield .28; a.carry({ head: [0, -.75, -.06] }); yield .3; a.carry({ head: [0, 0, 0] }); yield .06;
    yield* a.turn(PI, .34); H.title(); H.line(0); yield* a.go(0, 12.0, 3.0); yield .3;
    H.over({ dur: 2.6 }); a.carry({ head: [-.3, 0, 0] }).mood('scared'); yield .35;
    yield* a.dodge(PI + 1.25, 2.3, .5); H.step(1.4); yield .07; yield* a.dodge(PI - 1.35, 2.7, .5); H.step(1.4);
    yield* a.turn(PI, .16); a.carry({ ...TRAY, shR: [-2.7, 0, -.3], elR: [-.25, 0, 0], handR: [0, 0, 0] }, 16).mood('happy'); yield .5;
  },
  // BRADLEY: is on a call. One finger. Then a golf ball goes past your ear.
  * sales(H) {
    const { S, a, lift, b, G } = H; a.put(0, 15.1, PI).mood('smug').carry({ ...PHONE, ...SHOULDER });
    H.gate({ p: () => [.55 + .25 * Math.sin(S.t), 1.42, a.z - 2.7], l: () => { const h = a.head(-.12); return [h.x + .3, h.y, h.z]; }, fov: 30, dur: 3 });
    yield .15; H.sfx('phone'); H.ding(.45); lift.part(1, a.e.pos); a.speed = 1.5; H.title();
    S.par(function* () { yield* a.go(0, 11.2, 1.75); }); yield .75; a.carry({ shR: [-1.75, 0, -.25], elR: [-.95, 0, 0], handR: [-.3, 0, 0], head: [0, .35, 0] }); H.line(0); yield 1.25;
    // address the ball
    S.shot({ p: () => [-1.35, .16, a.z - 3.5], l: () => [.55, .98, a.z], fov: 42, roll: -3, dur: 1.6 });       /* the ball big in front, him whole above it, face and all */ const ball = H.ball(-.32, .05, a.z - .42);
    a.carry({ chest: [.25, .2, 0], spine: [.35, .1, 0], head: [.35, .1, 0], shL: [-.75, 0, -.2], elL: [-.25, 0, 0], shR: [-.75, 0, .2], elR: [-.25, 0, 0], handR: [0, 0, 0] }, 12); yield .5;
    a.carry({ chest: [.05, -1.15, 0], shL: [-1.5, -.8, -.3], shR: [-2.3, -.6, .2], elR: [-1.3, 0, 0] }, 14); yield .42;
    a.carry({ chest: [.05, 1.25, 0], head: [-.1, -.3, 0], shL: [-2.1, .8, .5], elL: [-1.1, 0, 0], shR: [-2.0, .9, .5], elR: [-.6, 0, 0] }, 42); yield .05; H.sfx('swing'); H.sfx('ping');
    const z0 = ball.position.z, bx = b.pos.x + .75, bz = b.pos.z - 2.5; S.tween(.36, k => { ball.position.set(-.32 + (bx + .32) * k, .05 + 2.7 * k + Math.sin(k * PI) * .8, z0 + (bz - z0) * k); }, 'lin'); yield .1;
    H.over({ dur: 1.5, p: [1.7, 3.3, -3.8], fov: 31 }); yield .2; S.shake(.5, .35); H.sfx('ricochet'); yield .7;
  },
  // RHONDA: through before the doors are open, once all the way round you, back where she was.
  * rhonda(H) {
    const { S, a, lift, b } = H; a.put(0, 16, PI).mood('smug'); a.glide = 1; a.glideRate = 1.4; let sp = 0; const R = 5.4, C = b.pos;
    S.shot({ p: [2.3, .22, 11.2], l: [0, 1.1, 14.2], fov: 48, roll: 5, dur: .9 }); yield .15; H.ding(.28); yield .2;
    lift.part(1, a.e.pos); S.par(a.go(R, C.z + 4, 13, { from: 12, brake: false, keep: true })); H.sfx('skate'); yield .34; H.title();
    // the camera swings round on the far side of the boss: his head in front, her going past behind it, the city as a blur
    S.shot({ p: () => { const q = Math.atan2(a.x - C.x, a.z - C.z) - .34; return [C.x - Math.sin(q) * 5.0, 3.35, C.z - Math.cos(q) * 5.0]; }, l: () => { const h = a.head(0); return [C.x + (h.x - C.x) * .62, 1.95, C.z + (h.z - C.z) * .62]; }, fov: 40, dur: 2.6, roll: -4, to: { roll: 5 }, hand: .5, dof: .1 });
    while (a.z > C.z + 4.4) yield; H.line(0);
    let th = Math.atan2(a.x - C.x, a.z - C.z); const th0 = th; const w = 3.55;
    while (th < th0 + PI * 1.93) { th += w * S.dt; a.put(C.x + Math.sin(th) * R, C.z + Math.cos(th) * R, th + PI / 2); a.leanTo = .2; a.carry({ hips: [0, 0, -.34] }); if (Math.random() < S.dt * 9) H.sfx('skate', .35); yield; }
    a.carry({ hips: [0, 0, 0] }); H.over({ dur: 1.5 }); yield* a.go(0, 8.6, 12, { from: 12, until: .9, keep: true }); a.e.yaw = PI / 2; a.carry({ hips: [0, 0, .4], shL: [-.4, 0, 1.2], shR: [-.4, 0, -1.2] }, 20); H.sfx('skatestop'); H.dust(a.e.pos, 1.2);
    yield* a.go(0, 8, 3, { from: 5, face: PI / 2 }); a.glide = 0; a.set({}); yield* a.turn(PI, .25); yield .2;
  },
  // DALE: looks out. Goes back in. The lift won't have it.
  * helpdesk(H) {
    const { S, a, lift } = H; a.put(.9, 14.5, PI).mood('scared');
    H.gate({ p: [-1.5, 1.35, 9.4], l: [.5, 1.45, 14], fov: 24, dur: 5, to: { p: [-1.1, 1.4, 10] } }); yield .15; H.ding(.5); yield .5;
    lift.part(1.2, a.e.pos); a.carry({ shL: [-1.2, 0, .3], elL: [-.8, 0, 0], spine: [.28, 0, 0], head: [-.2, .1, 0] }); yield* a.go(.55, 13.55, 1.9); a.carry({ head: [-.25, .65, 0] }); yield .22; a.carry({ head: [-.3, -.35, 0] }); yield .3;
    a.carry({ head: [0, 0, 0] }); lift.part(1.2, a.e.pos); yield* a.go(.4, 14.9, 3.4, { face: PI }); lift.part(0).close(.38); H.sfx('doorclose'); lift.ride(44, 41, .4); yield .5; lift.ride(41, 44, .35); yield .36; H.ding(.3);
    a.put(0, 14.8, PI); lift.part(1, a.e.pos); yield .15; H.title(); S.par(a.go(0, 10.9, 3.2)); a.leanTo = -.3; a.carry({ shL: [-.9, 0, .6], shR: [-.9, 0, -.6], elL: [-.9, 0, 0], elR: [-.9, 0, 0] }, 18); lift.flash(1.2); yield .55;
    H.over({ dur: 1.5 }); a.leanTo = 0; a.set({}); H.line(0); yield 1.1;
  },
  // PAM: at first it is only a very large book.
  * hr(H) {
    const { S, a, lift } = H; a.put(0, 15.3, PI).mood('happy'); a.stride = .7; const G2 = { shL: [-1.15, .1, .1], elL: [-1.05, 0, 0] }; a.carry(G2); a.crouchTo = .75;
    H.gate({ p: [.2, .3, 8.8], l: [0, 1.5, 14], fov: 34, dur: 3.6, to: { p: [.1, .42, 9.6] } }); yield .2; H.ding(.8); lift.part(1.15, a.e.pos); yield .75;
    a.onStep = null; for (let i = 0; i < 3; i++) { S.par(a.go(0, 14.3 - i * 1.15, 3.2)); yield .26; S.shake(.32 + i * .12, .28); H.sfx('book', .8 + i * .12); H.dust(a.e.pos, .9); lift.part(1, a.e.pos); yield .3; if (i === 1) H.title(); }
    S.shot({ p: [.5, 1.6, a.z - 1.9], l: () => { const h = a.head(.02); return [h.x + .15, h.y, h.z]; }, fov: 27, dur: 1.6, to: { p: [.36, 1.6, a.z - 1.72] } }); yield .3; a.crouchTo = 0; a.carry({ shL: [-.75, .2, .35], elL: [-.9, 0, 0], head: [0, 0, .16] }, 9); H.line(0); yield 1.25; H.over({ dur: .8 }); yield .65;
  },
  // SKIP ADD, Marketing. This entrance cannot be skipped. There is a button. It lies.
  * marketing(H) {
    const { S, a, lift } = H; a.put(0, 15, PI).mood('smug');
    // (his own "Skip Ad" button comes with him, s59.) Up here: the bar that says how long you still have to.
    const bar = S.dom(`<div style="position:absolute;left:2.4vw;top:14.2vh;color:#fff;font:600 1.8vh Selawik,'Segoe UI',system-ui,sans-serif;text-shadow:0 1px 4px #000"><span style="background:#f2c230;color:#111;padding:.25vh .9vh;border-radius:.4vh;margin-right:1vh">Ad</span>1 of 2</div><div style="position:absolute;left:0;bottom:11.6vh;height:.55vh;width:0;background:#f2c230"></div>`);
    S.tween(4.4, k => { if (bar) bar.children[1].style.width = (k * 100) + '%'; }, 'lin');
    H.gate({ p: [0, .5, 9.6], l: [0, 1.4, 14], fov: 36, dur: 1.2, to: { fov: 27 }, ease: 'out' }); yield .1; H.ding(.3); lift.flash(1.6); lift.part(1.1, a.e.pos); a.carry({ shL: [-.2, 0, 1.5], shR: [-.2, 0, -1.5], elL: [-.2, 0, 0], elR: [-.2, 0, 0], head: [-.25, 0, 0] }, 22); yield .75;
    a.put(0, 13.1, PI); H.hit(); S.shot({ p: [-1.1, .5, 10.9], l: () => a.head(-.25), fov: 36, roll: -8, dur: .7, to: { fov: 30 }, ease: 'out' }); a.carry({ shR: [-2.75, 0, -.2], elR: [-.1, 0, 0], shL: [-.1, 0, .5], elL: [-1.7, 0, 0], chest: [0, .35, 0], head: [-.35, .4, 0], hips: [0, 0, .12] }, 40); yield .62; H.title();
    a.put(0, 11.6, PI); H.hit(); S.shot({ p: [1.3, 1.9, 9.7], l: () => a.head(-.15), fov: 30, roll: 7, dur: .7, to: { fov: 24 }, ease: 'out' }); a.carry({ shL: [-1.5, 0, .2], elL: [-.05, 0, 0], shR: [-.7, 0, -.9], elR: [-2.0, 0, 0], chest: [0, -.45, 0], head: [0, -.2, .15], hips: [0, 0, -.12] }, 40); H.line(0); yield .72;
    H.hit(); S.shot({ p: [0, .35, 9.2], l: () => a.head(-.1), fov: 40, dur: .9, to: { p: [0, .3, 9.7], fov: 34 }, ease: 'out' }); a.carry({ shL: [-.9, 0, 1.0], elL: [-.9, 0, 0], shR: [-.9, 0, -1.0], elR: [-.9, 0, 0], chest: [-.18, 0, 0], head: [-.2, 0, 0] }, 40); lift.flash(1.3); yield .85; H.over({ dur: 1.1 }); a.set({}); yield 1.0;
  },
  // TALLY: counts her steps. It is always the same number.
  * accountant(H) {
    const { S, a, lift } = H; a.put(0, 14.6, PI).mood('focus'); let n = 0; a.sway = .25;
    const t0 = S.t, up = () => S.EASE.soft(S.clamp((S.t - t0 - .8) / .8, 0, 1));      /* first the shoes that count, and with the second step the eyes go up to whose they are */
    S.shot({ p: [.75, .16, 11.6], l: () => [0, .32 + .84 * up(), a.z - .2], fov: 32, dur: 2.1, damp: 12, to: { p: [.85, .6, 8.2], fov: 38 } }); yield .1; H.ding(.5); lift.part(1, a.e.pos);
    const num = S.dom(`<div style="position:absolute;right:9vw;top:36vh;color:#fff3cf;font:400 15vh VT323,'Courier New',monospace;text-shadow:0 0 28px rgba(255,190,80,.65)"></div>`); H.count = () => { H.count = null; if (num) num.firstChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); }; const tick = () => { n++; if (num) num.firstChild.textContent = n; H.sfx('tick', .7, 1 + n * .03); H.step(.8); }; a.onStep = tick;
    yield* a.go(0, 11.4, 1.75); a.onStep = null; if (num) num.firstChild.textContent = '= ' + n; H.sfx('total'); yield .3;
    S.shot({ p: [-.46, 1.5, a.z - 1.62], l: () => { const h = a.head(.0); return [h.x + .06, h.y, h.z]; }, fov: 26, dur: 1.7, to: { p: [-.34, 1.55, a.z - 1.46] } }); H.title(); a.carry({ shR: [-.9, 0, -.1], elR: [-1.6, 0, 0], head: [.35, 0, 0] }); yield .42; a.carry({ head: [-.1, 0, 0] }, 20); H.line(0); yield 1.15; H.over({ dur: .9 }); a.set({}); yield .75;
  },
  // COLLETTE: the lift doors open from the inside. By hand. By stapler.
  * copyroom(H) {
    const { S, a, lift } = H; a.hidden = true; a.put(0, 14.6, PI).mood('angry'); a.stride = .85;
    H.gate({ p: [-1.2, .5, 9.6], l: [0, 1.7, 14], fov: 34, dur: 3, hand: .7 }); yield .25; H.sfx('dingbroken'); lift.label('--', '#ff5030'); yield .25;
    for (let i = 0; i < 3; i++) { H.sfx('bang', 1, 1 - i * .08); S.shake(.45 + i * .25, .3); lift.dent(1); lift.st.open = Math.max(lift.st.open, .04 + i * .07); lift.st.openTo = lift.st.open; lift.flash(.6 + i * .3); H.dust({ x: 0, z: 13.4 }, .7); yield .42 - i * .06; }
    a.hidden = false; lift.open(.07); lift.flash(2.2); lift.part(1.2, a.e.pos); S.shake(1, .5); H.sfx('burst'); H.debris(); H.title(); yield .12;
    a.carry({ ...LOW, spine: [.18, -.12, 0], head: [-.05, 0, 0] }); H.sfx('drag'); S.par(a.go(0, 10.4, 1.35)); yield .55;
    S.shot({ p: () => [1.3, .45, a.z - 2.95], l: () => [.3, 1.1, a.z], fov: 38, dur: 1.7, roll: 2 }); H.sparks(a, 1.6); H.line(0); yield 1.6; H.over({ dur: .9 }); a.set({}); yield .8;
  },
  // LEGAL: it is raining in there. One cut, and the fog itself falls apart in two halves.
  * legal(H) {
    const { S, a, lift } = H; a.put(0, 14.8, PI).mood('calm'); a.sway = .3; a.stride = .8; a.carry({ shR: [-.45, 0, -.1], elR: [-1.7, 0, 0] });
    H.gate({ p: [1.1, .55, 8.7], l: [0, 1.5, 14], fov: 26, dur: 3.2, to: { p: [.5, .62, 9.0] } }); yield .1; H.ding(.7); yield .75;
    a.carry({ shR: [-.75, .5, .5], elR: [-1.5, 0, 0], shL: [-.5, -.3, 0], elL: [-1.3, 0, 0], spine: [.25, .55, 0], head: [0, -.5, 0] }, 14); yield .42;
    a.carry({ shR: [-1.6, -.4, -1.0], elR: [-.1, 0, 0], spine: [.1, -.75, 0], head: [0, .6, 0] }, 46); H.sfx('cut'); lift.cut(1); H.blink(); yield .5; H.title();
    a.carry({ ...LOW, spine: [0, 0, 0], head: [0, 0, 0] }, 8); lift.part(1.2, a.e.pos); yield* a.go(0, 12.8, 1.8, { keep: true });
    S.shot({ p: () => [-.55, 1.5, a.z - 1.9], l: () => a.head(-.02), fov: 26, dur: 1.8 }); S.par(a.go(0, 10.4, 1.5)); H.line(0); yield 1.2; H.over({ dur: .9 }); a.set({}); yield .7;
  },
  // CORA: the lift is empty. Error 404. She has been standing in the room for a while.
  * sysadmin(H) {
    const { S, a, lift } = H; a.hidden = true; a.put(0, 40, PI);
    H.gate({ p: [-1.5, 1.1, 6.2], l: [0, 2.46, 14], fov: 40, dur: 2, to: { p: [-1.3, 1.15, 6.7] } }); lift.ride(44, 99, .4); yield .35; H.ding(.35); lift.label('404', '#43ff88'); lift.color([.05, .22, .12], [.35, 1.25, .62]); lift.part(1.1, S.V(0, 0, 14)); yield .8;      /* the whole door with its display: 404, and nobody in it */
    H.sfx('glitch'); for (let i = 0; i < 3; i++) { lift.power(.1); yield .05; lift.power(1.1); yield .07; } lift.power(0); yield .16;
    a.hidden = false; a.put(3.2, 7.4, PI + .45); a.mood('calm'); a.carry({ ...FOLD, head: [.1, .35, .05] }, 60); a.tick(.2); H.sfx('hum'); 
    S.shot({ p: [1.02, 1.42, 6.42], l: () => { const h = a.head(-.12); return [h.x + .08, h.y, h.z - .18]; }, fov: 28, dur: 2.2, to: { p: [1.16, 1.45, 6.28] } });      /* from her free side: the staff stands beside her face */ S.light({ p: [2.5, 1.2, 6.4], color: 0x43ff88, int: 9, dist: 5 }); H.title(); yield .35; H.line(0); yield 1.7; lift.power(1); H.over({ dur: 1 }); a.set({}); S.par(a.go(0, 8.6, 3)); yield .9;
  },
  // REMOTE: joins over a bad line. The door frame wins twice. Then it is suddenly here.
  * remote(H) {
    const { S, a, lift } = H; a.stride = 0; a.sway = 0; a.put(.9, 15, PI); H.gate({ p: [-1.6, .7, 9.2], l: [.2, 1.2, 14], fov: 32, dur: 3, to: { p: [-1.25, .9, 9.1], l: [.15, 1.32, 14] } }); yield .15; H.ding(.45); lift.part(1, a.e.pos); yield .4;
    for (let i = 0; i < 2; i++) { yield* a.go(1.32, 14.1, 3.4, { face: PI, brake: false, from: 2 }); H.sfx('bump'); S.shake(.22, .2); H.dust({ x: 1.5, z: 13.8 }, .4); yield .1; yield* a.go(i ? .1 : .95, 14.7, 2.8, { face: PI + (i ? 0 : .25), brake: false }); yield .04; }
    H.title(); yield* a.go(0, 13.0, 2.6, { face: PI, brake: false }); H.sfx('lag'); H.line(0); yield .5;            // frozen. of course.
    S.shot({ p: [-1.5, 1.45, 4.9], l: [-.16, 1.5, 7.9], fov: 34, dur: 2.2, dof: { amount: .7, get dist() { return S.cam.position.distanceTo(a.head(0)); } } });      /* not from where the ring lamp points; the camera stands still, he does the jumping, and he stays the sharp one */ yield .28; a.put(-1.6, 11.0, PI); H.sfx('glitch'); yield .22; a.put(1.3, 9.6, PI); H.sfx('glitch'); yield .2; a.put(0, 7.9, PI); H.sfx('lagend'); S.shake(.3, .2); yield .75; H.over({ dur: .8 }); yield .7;
  },
  // CONSTANCE: ran your day for decades. Your coffee first. Then you.
  * assistant(H) {
    const { S, a, lift, b } = H; a.put(0, 14.6, PI).mood('calm'); a.sway = .2; a.stride = .85; const M = { shR: [-.55, 0, -.05], elR: [-1.2, 0, 0], handR: [.1, 0, 0] }; a.carry(M); const mug = H.mug(a);
    lift.st.partTo = 0; H.gate({ p: [0, .42, 6.6], l: [0, 1.5, 14], fov: 22, dur: 2.4, to: { p: [0, .5, 7.4] } }); yield .1; H.ding(.45); yield .15; lift.part(2.2, a.e.pos);          // the fog makes room for her by itself
    a.onStep = () => H.step(1.1); S.par(a.go(.7, b.pos.z + 3.4, 3.6)); yield 1.15; H.title(); a.put(a.x, Math.min(a.z, 9.5));
    S.shot({ rel: b, p: [3.0, 2.5, -1.6], l: () => [a.x, 1.35, a.z], lrel: null, fov: 32, dur: 3.2, damp: 9 }); const zEnd = b.pos.z + 3.5; let g = 0; while (a.z > zEnd + .1 && (g += S.dt) < 5) { if (a.z < 4 && !H.said) H.line(0); yield; }
    a.onStep = null; a.carry({ ...M, spine: [.75, 0, 0], shR: [-.9, 0, -.1], elR: [-.35, 0, 0] }, 7); yield .42; mug.drop(); H.sfx('mug'); yield .18; a.carry({ spine: [0, 0, 0], ...FOLD }, 9); yield .75;
    H.over({ dur: 1.5 }); a.set({}); S.par(a.go(0, b.pos.z + 11, 7, { face: PI })); yield 1.2;
  },
  // THE NIGHT GUARD. Everybody is gone. It looked like you had won.
  * nightguard(H) {
    const { S, a, lift, b, G, e } = H; S.bars(true); const R = G.room || {}; const rows = R.lightRows || 5; const row = (i, on) => { try { R.lightRow && R.lightRow(i, on); } catch (x) {} };
    a.put(0, 15.2, PI).mood('tired'); a.sway = .35; a.stride = .72; a.carry({ shL: [-1.35, 0, .16], elL: [-.35, 0, 0] }); lift.power(0).label(' '); try { e.lights && e.lights(false); } catch (x) {}
    S.shot({ rel: b, p: [2.3, 1.15, -4.7], l: [-.5, 2.75, 8], fov: 46, dur: 6, to: { p: [2.0, 1.25, -4.4], fov: 43 } }); H.silence(); yield 1.0;
    for (let i = 0; i < rows; i++) { row(i, false); H.sfx('clack', 1, 1 - i * .05); S.shake(.1, .12); yield .34; } yield .4;
    H.sfx('keys'); yield .45; S.shot({ p: [.5, 1.0, 7.0], l: [0, 1.4, 14], fov: 27, dur: 3.4, to: { p: [.2, 1.1, 8.0] } }); H.sfx('keys', .8, .92); yield .5; lift.open(1.5); H.sfx('doorcreak'); lift.st.powerTo = .0; yield .35;
    const beam = H.torch(a); try { e.lights && e.lights(true); } catch (x) {} H.sfx('torch'); beam.aim(2.6, 1.0, 6, 0); yield .1; beam.aim(-3.5, .6, 6, .9); yield .85; beam.aim(0, 1.05, 7.2, .35); lift.part(1.2, a.e.pos); a.onStep = () => H.step(.9, .8); S.par(a.go(0, 11.0, 1.0)); yield 1.0;
    S.shot({ rel: b, p: [-1.5, 2.6, 4.2], l: [0, 2.62, 0], fov: 25, dur: 2.0, to: { p: [-1.1, 2.66, 3.7] } }); beam.aim(b.pos.x, 2.8, b.pos.z, .3); yield 1.3;         // right in the glasses
    S.shot({ p: () => [.8, .9, a.z - 3.0], l: () => a.head(-.25), fov: 28, dur: 4 }); H.title(); H.line(0); yield 2.35; a.onStep = null;
    H.over({ dur: 2.6 }); yield .1; H.line(1); yield 1.0; H.sfx('clack'); row(1, true); row(2, true); yield .22; row(0, true); row(3, true); row(4, true); lift.power(.35); beam.off(); a.set({}); yield 1.0;
  },
  // ---- guests
  * speedrun(H) { const { S, a, lift } = H; a.put(0, 15, PI); H.gate({ p: [1.4, .35, 9.5], l: [0, 1.2, 14], fov: 44, dur: 1 }); lift.open(.16); yield .1; H.title(); lift.part(1, a.e.pos); H.sfx('whoosh'); S.par(a.go(0, 7.5, 13, { from: 12, brake: false })); yield .42; H.line(0); H.over({ dur: .7 }); yield .5; },
  * invader(H) { const { S, a, lift } = H; lift.color([.16, .0, .01], [1.35, .12, .08]); lift.label('??', '#ff3020'); a.put(0, 14.7, PI).mood('calm'); a.stride = .8; H.gate({ p: [-.8, .45, 8.2], l: () => a.head(-.35), damp: 8, fov: 27, dur: 2.6, to: { p: [-.55, .6, 8.0] } }); yield .2; H.ding(.9); lift.part(1.1, a.e.pos); yield .8; H.title(); yield* a.go(0, 11.2, 1.5);
    S.shot({ p: [.7, 1.1, 8.1], l: () => a.head(-.22), fov: 28, dur: 2.2 }); yield .25; a.carry({ spine: [.75, 0, 0], head: [.3, 0, 0], shR: [-.9, .7, .3], elR: [-1.9, 0, 0], shL: [.35, 0, .5] }, 7); H.line(0); yield 1.0; a.set({}); yield .3; H.over({ dur: .8 }); yield .6; },
  * nohit(H) { const { S, a, lift } = H; a.put(0, 14.7, PI).mood('tired'); H.gate({ p: [.9, .5, 8.8], l: [0, 1.5, 14], fov: 26, dur: 3 }); yield .1; H.ding(.6); lift.part(1, a.e.pos); yield .4; H.title(); yield* a.go(0, 11.3, 1.5); a.carry({ head: [0, 0, .5] }); yield .28; a.carry({ head: [0, 0, -.5] }); yield .3; a.carry({ head: [0, 0, 0] }); H.line(0); yield .8; H.over({ dur: .8 }); yield .6; },
  * replacement(H) { const { S, a, lift } = H; lift.color([.12, .05, .3], [.85, .55, 1.5]); lift.label('v44.0', '#b08cff'); a.put(0, 14.6, PI); a.sway = 0; H.gate({ p: [0, .8, 8.2], l: () => a.head(-.22), fov: 26, dur: 3, to: { p: [0, 1.2, 7.7] }, ease: 'lin', hand: 0 }); yield .15; H.ding(.6); lift.part(1, a.e.pos); yield .7; H.title(); yield* a.go(0, 10.8, 2, { acc: 90 }); H.line(0); yield 1.3; H.over({ dur: .8 }); yield .6; },
  // whoever is new and has no scene yet: how they walk comes from how long they've been here
  * generic(H) {
    const { S, a, lift, e } = H; const vet = Math.min(1, (e.def.years || 1) / 20), fast = (e.def.skill && e.def.skill.aggression > .7); a.put(0, 14.9, PI).mood(vet > .5 ? 'calm' : 'focus'); a.sway = 1 - vet * .6;
    H.gate({ p: [1.2 - vet * .6, .5, 8.6], l: [0, 1.45, 14], fov: 30 - vet * 5, dur: 3, to: { p: [.5, .7, 9.2], l: [0, 1.64, 14] } }); yield .2; H.ding(.6); lift.part(1.05, a.e.pos); yield .55; H.title(); yield* a.go(0, 12.1, fast ? 3.4 : 1.7 - vet * .3, { keep: true });
    S.shot({ p: () => [-.6, 1.35, a.z - 2.1], l: () => a.head(-.05), fov: 27, dur: 1.8 }); S.par(a.go(0, 10, fast ? 2.6 : 1.4)); H.line(0); yield 1.35; H.over({ dur: .9 }); yield .75;
  },
};
// the second time and ever after: 1.5 s, but still unmistakably them. Runs beside the camera; whatever isn't finished when you press a button is cut off.
export const SHORT = {
  * intern({ a }) { a.carry({ ...TRAY, ...BROLLY }, 60); yield* a.go(0, 11.0, 6.5, { from: 6, brake: false }); a.speed = 0; yield* a.dodge(PI, 1.4, .4); yield* a.dodge(PI, 1.2, .4); },
  * sales({ a, H }) { a.carry({ ...PHONE, ...SHOULDER }); yield* a.go(0, 8.8, 4.9, { from: 4.5 }); a.carry({ shR: [-1.75, 0, -.25], elR: [-.95, 0, 0] }, 20); yield .3; a.set({}); },
  * rhonda({ a, H }) { a.glide = 1; H.sfx('skate'); yield* a.go(2.6, 10.2, 11, { from: 11, brake: false, keep: true }); yield* a.go(0, 8.4, 9, { from: 9 }); H.sfx('skatestop', .7); a.glide = 0; },
  * hr({ a, H }) { a.carry({ shL: [-1.15, .1, .1], elL: [-1.05, 0, 0] }); a.crouchTo = .4; a.onStep = () => H.sfx('book', .4); yield* a.go(0, 9.2, 4.4, { from: 4 }); a.onStep = null; a.crouchTo = 0; },
  * helpdesk({ a }) { a.leanTo = -.25; yield* a.go(0, 12.2, 6, { from: 7 }); a.leanTo = .1; yield* a.go(0, 8.6, 5); a.leanTo = 0; },
  * marketing({ a, H }) { yield* a.go(0, 10, 7, { from: 6 }); H.lift.flash(1.2); a.carry({ shL: [-.2, 0, 1.5], shR: [-2.75, 0, -.2], head: [-.3, 0, 0] }, 40); yield .45; a.set({}); },
  * copyroom({ a, H }) { a.carry(LOW); H.sfx('drag', .7); H.sparks(a, .9); yield* a.go(0, 9.6, 4.2, { from: 3.6 }); a.set({}); },
  * legal({ a, H }) { H.sfx('cut'); H.lift.cut(1); a.sway = .3; yield* a.go(0, 10, 3.6, { from: 3.2 }); },
  * sysadmin({ a, H }) { H.lift.label('404', '#43ff88'); a.hidden = true; a.put(0, 8.8, PI); yield .42; a.hidden = false; H.sfx('glitch'); H.dust(a.e.pos, .6); a.carry(FOLD, 60); yield .5; a.set({}); },
  * remote({ a, H }) { yield* a.go(0, 12.8, 5, { from: 5, face: PI, brake: false }); H.sfx('lag', .6); yield .22; a.put(-1.2, 10.6, PI); H.sfx('glitch', .7); yield .2; a.put(0, 8.6, PI); H.sfx('lagend', .7); yield .2; },
  * assistant({ a }) { a.sway = .2; yield* a.go(0, 9.6, 4, { from: 4 }); },
  * nightguard({ a, H }) { a.sway = .35; H.sfx('keys', .7); a.carry({ shL: [-1.35, 0, .16], elL: [-.35, 0, 0] }); yield* a.go(0, 10.4, 3, { from: 2.8 }); a.set({}); },
};
CAST.circlingback = CAST.rhonda; CAST.copy = CAST.copyroom; CAST.counsel = CAST.legal;
