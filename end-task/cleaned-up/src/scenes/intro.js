// OPENING. Will Portcullis lays off the whole company on a call, says his door is always open, and somebody takes him at his word.
// 21 s the first time. The words are the ones everybody knows from work, so it reads without subtitles.
import * as THREE from 'three';

const DESK = { x: 0, z: -9.25, yaw: Math.PI };

export default {
  id: 'intro',
  *run(G, S) {
    const b = G.boss, body = () => (b && (b.body || b.rig)) || {};
    const call = (f, ...a) => { try { const B = body(); return B[f] && B[f](...a); } catch (e) { return null; } };
    const head = () => body().head || {};
    const beat = n => G.bus.emit('intro', { beat: n });
    const lens = k => { try { mirror(G, head(), k); } catch (e) { console.warn('[intro] lens', e); } };
    const glare = k => { try { head().glow && head().glow(k, '#dfeaff'); } catch (e) {} };
    const M = G.meeting || {}, view = v => { try { M.setView && M.setView(v); } catch (e) {} };
    const faces = () => { const l = (M.people || []).filter(p => p.id !== 'boss'); return l.length ? l : []; };
    const tileAt = (i, x, y) => { try { const p = faces()[i % Math.max(1, faces().length)], r = p && M.tileWorld && M.tileWorld(p.id); if (r) return r; } catch (e) {} return { x, y, w: 3, h: 1.7 }; };
    let talking = 0; S.par((function* () { while (true) { call('talk', talking > 0 ? talking * (.35 + .65 * Math.abs(Math.sin(S.t * 13.1) * Math.sin(S.t * 7.3 + 1))) : 0); yield; } })());
    const say = (text, voice, dur) => { G.boss && S.say('boss', text, { voice, dur: dur + .25 }); talking = 1; S.at(dur, () => { talking = 0; }); };

    // ---- the set
    if (b) { b.pos.x = DESK.x; b.pos.z = DESK.z; b.vel.x = b.vel.z = 0; b.yaw = b.seatYaw = DESK.yaw; b.baseYaw = DESK.yaw + .3; }
    if (G.lift) { G.lift.snap(0); G.lift.power(1); G.lift.ride(1, 9, 1); }
    G.room && G.room.lights && G.room.lights.intro && G.room.lights.intro(true);
    view('gallery'); S.end(() => { view('side'); lens(0); glare(0); call('talk', 0); call('look', null); });
    S.music('intro'); S.bars(true); S.fade(1, 0, '#000');
    S.sfx('ui_join', { vol: .9 }); beat('mute');

    // 1 -- the glasses. Everybody he employs is in them.
    const eye = (x = 0, y = 0, z = 0) => () => { const o = head().glasses || (body().sockets && body().sockets.eyes); const v = o ? o.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(b.pos.x, 2.92, b.pos.z - .26); return v.add(_o.set(x, y, z)); };
    lens(1); S.par((function* () { while (S.t < 4) { mirrorFrame(G); yield; } })()); call('expression', 'neutral'); call('pose', 'read', .01);
    S.shot({ p: eye(.17, .01, -.50), l: eye(.045, .03, 0), fov: 25, to: { p: eye(-.07, .05, -.98), l: eye(0, .015, 0), fov: 29 }, dur: 3.4, ease: 'soft', hand: .35, near: .03, dof: .6 });
    S.fade(0, .7);
    talking = .9;                                     // he is already talking. Nobody hears a thing.
    yield 1.0;
    S.say('hr', 'Will… you’re on mute.', { voice: 'intro_mute', dur: 1.7, name: 'HR' });
    yield .95; talking = 0; call('expression', 'smug');
    yield .75; S.sfx('ui_click', { vol: 1 });
    yield .12;

    // 2 -- what they see: the boss in his webcam. The lift is right behind him, far away.
    beat('hear'); call('expression', 'smile');
    S.shot({ p: [0, 2.52, -12.3], l: [0, 2.78, -9.25], fov: 37, to: { p: [0, 2.56, -11.95], fov: 34 }, dur: 5, hand: .12, dof: .55 });
    say('Can everyone hear me?', 'intro_hear', 2.0);
    yield 2.15;

    // 3 -- what he sees: everybody with a hand up. High enough that no head is cut off and none of his hair stands in front of them
    S.shot({ p: [.9, 5.15, -7.1], l: [-.65, 5.4, -13.8], fov: 59, to: { p: [.3, 5.2, -7.45] }, dur: 2.2, hand: .3, dof: 0 });
    beat('good'); yield .25;
    say('Good.', 'intro_good', .7);
    yield 1.05;

    // 4 -- THE line. Low, wide, straight from behind: one small chair in front of everybody.
    beat('laid');
    S.shot({ p: [0, .45, -1.4], l: [0, 3.5, -13.8], fov: 50, to: { p: [0, .6, -2.6], l: [0, 3.4, -13.8], fov: 47 }, dur: 3.4, ease: 'lin', hand: .15, dof: 0 });
    call('expression', 'smile'); say('You’re all laid off.', 'intro_laidoff', 2.3);
    yield 1.75; beat('laidoff'); S.sfx('ui_leave', { vol: .7 }); S.shake(.16, .3);
    yield .75;

    // 5 -- two faces, two cuts, and what it does to the headcount
    for (const [i, x0, y0] of [[0, -5.2, 6.4], [6, 4.9, 6.3]]) {
      const { x, y, h } = tileAt(i, x0, y0), low = y < 4.4, d = low ? 2.15 : h * 2.6, fov = low ? 2 * Math.atan(h * 2.6 * .3057 / d) * 180 / Math.PI : 34;   // the lower ones from beyond the desk, with a wider lens: the same picture of a flat wall, without his arm and the lamp in it
      S.shot({ p: [x + d * .1, y - .1, -13.7 + d], l: [x, y, -13.75], fov, to: { p: [x + d * .05, y - .06, -13.7 + d * .86] }, dur: .7, ease: 'out', hand: low ? .15 : .4, dof: 0 });
      yield .5;
    }
    if (G.room && G.room.empties && G.room.empties.layoff) {      // the split-flap board on the west wall: PEOPLE STILL WORKING HERE
      try { G.room.empties.layoff(1.6); } catch (e) {}
      S.shot({ p: [-9.2, 5.7, .9], l: [-19, 6.3, 0], fov: 46, to: { p: [-10.4, 5.9, .4], l: [-19, 6.3, 0], fov: 42 }, dur: 1.9, ease: 'out', hand: .25, dof: 0 });
      yield 1.85;
    }

    // 6 -- the webcam again. He means well.
    S.shot({ p: [.32, 2.5, -12.2], l: [.05, 2.76, -9.25], fov: 34, to: { p: [.2, 2.6, -11.5], l: [0, 2.8, -9.25], fov: 31 }, dur: 4.4, hand: .14, dof: .8 });
    beat('door'); call('pose', 'open', .5); call('expression', 'smile');
    say('My door is always open.', 'intro_door', 2.3);
    if (G.lift) G.lift.ride(9, 44, 2.6);
    yield 2.75;
    beat('ding'); view('side'); S.sfx('lift_ding', { vol: 1, pos: { x: 0, y: 3, z: 13 } }); if (G.lift) { G.lift.flash(1); G.lift.open(2.2); }
    talking = 0; call('expression', 'shock'); call('pose', 'read', .3);
    // rack focus: from his face to the light behind him
    // (kept in `sh`: a tween that is still running when the next shot starts must not write its focus into that one)
    const sh = S._shot;
    if (sh) { S.tween(.8, k => { sh.dof = { amount: .8, dist: 2.3 + k * 21 }; sh.range = 1 + k * 8; }); }
    yield 1.15;
    if (sh) S.tween(.35, k => { sh.dof = { amount: .8, dist: 23.3 - k * 21 }; });
    yield .3;

    // 7 -- he does not turn round yet
    S.shot({ p: eye(-.55, -.02, -.95), l: eye(0, -.06, .05), fov: 27, to: { p: eye(-.42, -.01, -.8) }, dur: 2.4, hand: .25, near: .03, dof: .75 });
    beat('expr'); call('expression', 'smug'); yield .15;
    say('…It’s an expression.', 'intro_expr', 1.9);
    yield 2.05;

    // 8 -- the chair turns. This is the last time today that anything here is quiet.
    S.sfx('chair_turn', { vol: 1 }); S.music('boss_sting');
    lens(0);
    const y0 = DESK.yaw;
    S.tween(1.75, k => { if (b) { b.yaw = b.seatYaw = y0 + Math.PI * k; b.baseYaw = y0 + .3 + Math.PI * .8 * k; } }, k => { k = k * k * (3 - 2 * k); return k + Math.sin(k * Math.PI) * .03; });
    S.shot({ p: [1.9, .28, -6.6], l: [0, 1.3, -9.25], fov: 40, to: { p: [-.55, .62, -5.0], l: [0, 2.35, -9.25], fov: 33, roll: -2 }, dur: 2.5, ease: 'soft', hand: .2, dof: .45 });
    yield 1.35; call('expression', 'angry'); call('pose', 'steeple', .5);
    S.tween(.5, k => glare(k), 'expoIn'); yield .45;
    S.shake(.3, .5); S.sfx('braam', { vol: 1 }); glare(1);
    try { G.post && G.post.fx && G.post.fx.punch(.5); } catch (e) {}
    S.title('WILL PORTCULLIS', { sub: 'LORD OF PANES', dur: 3.1, low: true, in: .1 });
    S.tween(1.2, k => glare(1 - k), 'out');
    yield 2.0;

    S.blend = 0;
  },
  skip(G, S) {
    const b = G.boss; if (b) { b.yaw = b.seatYaw = 0; b.pos.x = 0; b.pos.z = -7; }
  },
};
const _o = new THREE.Vector3();

// what he sees is in his glasses: the real call wall, rendered small and mirrored onto both lenses
const mir = { rt: null, cam: null, m: null, on: null, t: 0 };
function mirror(G, head, k) {
  const gl = head && head.glasses; if (!gl) return;
  if (!k) { if (mir.on) { for (const m of mir.on) m.visible = false; } mir.live = false; return; }
  if (!mir.rt) {
    mir.rt = new THREE.WebGLRenderTarget(768, 384, { samples: 0 }); mir.rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    mir.cam = new THREE.OrthographicCamera(-8.7, 8.7, 4, -4, .05, 1.6); mir.cam.position.set(-1.53, 4.6, -12.6); mir.cam.lookAt(-1.53, 4.6, -14);
    mir.m = new THREE.ShaderMaterial({ uniforms: { map: { value: mir.rt.texture }, k: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vV=-p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform sampler2D map;uniform float k;varying vec2 vUv;varying vec3 vN,vV;void main(){vec2 u=vUv*2.-1.;float r=dot(u,u);u*=1.02+.2*r;vec3 v=normalize(vV),n=normalize(vN);u+=(v.xy-n.xy)*.5;u.x=-u.x;vec2 q=u*vec2(.5,.62)+.5;float e=smoothstep(0.,.03,q.x)*smoothstep(1.,.97,q.x)*smoothstep(0.,.05,q.y)*smoothstep(1.,.95,q.y);vec3 c=texture2D(map,q).rgb;gl_FragColor=vec4(c*e*k*1.5,1.);}' });
  }
  if (!mir.on) { mir.on = []; gl.traverse(o => { if (/^lens[LR]$/.test(o.name)) mir.on.push(o); }); mir.on = mir.on.map(o => { const m = new THREE.Mesh(o.geometry, mir.m); m.userData.keep = true; m.renderOrder = 8; o.parent.add(m); return m; }); }
  for (const m of mir.on) m.visible = true;
  mir.m.uniforms.k.value = k; mir.live = true; mir.tick = 0;
}
export function mirrorFrame(G) {
  if (!mir.live || !mir.rt || (mir.tick++ % 3)) return; const r = G.renderer; if (!r) return;
  const old = r.getRenderTarget(), sh = r.shadowMap.autoUpdate, bg = G.scene.background, env = G.scene.fog; r.shadowMap.autoUpdate = false; G.scene.background = null;
  for (const m of mir.on) m.visible = false;
  r.setRenderTarget(mir.rt); r.clear(); r.render(G.scene, mir.cam); r.setRenderTarget(old);
  for (const m of mir.on) m.visible = true;
  r.shadowMap.autoUpdate = sh; G.scene.background = bg; G.scene.fog = env;
}
