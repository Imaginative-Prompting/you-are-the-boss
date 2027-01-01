// The CEO's skeleton: joints only. Meshes hang on them (head.js, body.js), poses move them (anim.js).
// Metres, Y up, faces +Z at yaw 0, his left = +X. Zero rotation = arms and legs hang straight down.
import * as THREE from 'three';

export const CEO_SCALE = 1.72;

export function createCEORig() {
  const j = {};
  const J = (name, parent, x = 0, y = 0, z = 0) => {
    const o = new THREE.Object3D();
    o.name = name; o.position.set(x, y, z);
    if (parent) parent.add(o);
    j[name] = o; return o;
  };
  const group = new THREE.Group(); group.name = 'ceo';
  const root = J('root', group);
  root.scale.setScalar(CEO_SCALE);

  // chair and man are siblings, so that he can leave it (move j.chair / j.man, both 0 when seated)
  const chair = J('chair', root), man = J('man', root);
  // chair foot
  const base = J('base', chair);
  const wheels = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + Math.PI / 2;
    const yoke = new THREE.Object3D();
    yoke.position.set(Math.cos(a) * .40, .075, Math.sin(a) * .40);
    const wheel = new THREE.Object3D(); wheel.name = 'wheel';
    wheel.position.set(0, -.03, -.022);
    yoke.add(wheel); yoke.wheel = wheel; base.add(yoke); wheels.push(yoke);
  }

  // chair top + body
  const seat = J('seat', chair, 0, .62, 0);
  const manSeat = J('manSeat', man, 0, .62, 0); // shares the seat's transform: spin, tilt or lift the seat and he goes with it
  Object.defineProperties(manSeat, { position: { value: seat.position }, rotation: { value: seat.rotation }, quaternion: { value: seat.quaternion } });
  J('back', seat, 0, .05, -.24);
  J('armrestL', seat, .345, .06, -.02);
  J('armrestR', seat, -.345, .06, -.02);
  const hips = J('hips', manSeat, 0, .12, -.04);
  const spine = J('spine', hips, 0, .16, 0);
  const chest = J('chest', spine, 0, .22, 0);
  const neck = J('neck', chest, 0, .30, 0);
  const head = J('head', neck, 0, .12, .012);
  J('tie0', chest, 0, .235, .118); J('tie1', j.tie0, 0, -.13, .012); J('tie2', j.tie1, 0, -.13, 0);

  for (const [S, s] of [['L', 1], ['R', -1]]) {
    const sh = J('shoulder' + S, chest, s * .07, .225, 0);
    const up = J('upper' + S, sh, s * .165, -.01, 0);
    const fo = J('fore' + S, up, 0, -.33, 0);
    const ha = J('hand' + S, fo, 0, -.30, 0);
    J('fingers' + S, ha, 0, -.095, 0);
    J('thumb' + S, ha, -s * .035, -.03, .03);
    J('grip' + S, ha, 0, -.09, .035);
    const th = J('thigh' + S, hips, s * .115, -.02, .03);
    const sn = J('shin' + S, th, 0, -.48, 0);
    const ft = J('foot' + S, sn, 0, -.50, 0);
    j['sh' + S] = up; j['el' + S] = fo; j['hip' + S] = th; j['kn' + S] = sn; j['ft' + S] = ft;
    void ft;
  }
  // seated rest so that a rig without an animator already sits
  for (const S of ['L', 'R']) {
    const s = S === 'L' ? 1 : -1;
    j['thigh' + S].rotation.set(-1.45, 0, s * .12);
    j['shin' + S].rotation.x = 1.35;
    j['foot' + S].rotation.x = .1;
    j['upper' + S].rotation.set(-.35, 0, s * .28);
    j['fore' + S].rotation.x = -1.15;
  }
  return { group, root, j, wheels, scale: CEO_SCALE };
}
