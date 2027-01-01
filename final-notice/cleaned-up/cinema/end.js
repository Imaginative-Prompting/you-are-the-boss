// Final Notice · the last strike, the empty desk and the next announcement.
import { Vector3, Quaternion, MathUtils } from 'three';
import { ANGLES } from '../arena/desks.js';

const rad = Math.PI / 180;
const {sin, cos, hypot} = Math;
const {smoothstep, clamp} = MathUtils;

// Pick a side for the cut once. Keep the camera inside the room, the winner
// out of the sight line, and the sunset in the background where possible.
function vantage(actor, other, distance, angle, bias=0) {
  let best = -Infinity, chosen = angle*rad;
  for (const sign of [-1,1]) {
    for (const extra of [0, 17, -16, 32]) {
      const orbit = sign*(angle + extra)*rad, yaw = actor.yaw - orbit;
      const x = -sin(yaw), z = -cos(yaw);
      const radius = hypot(actor.x + x*distance, actor.z + z*distance);
      const dx = other.x - actor.x, dz = other.z - actor.z;
      const near = clamp(dx*x + dz*z,0,distance);
      const clear = hypot(dx - x*near, dz - z*near);
      const score = .4*x + z - .02*Math.abs(extra) + bias*sign
        - 12*Math.max(0,radius - 14.95)
        - 8*Math.max(0,1.5 - clear);
      if (score > best) {
        best = score;
        chosen = orbit;
      }
    }
  }
  return chosen;
}

// Degrees from the performer's front, orbit through the disarm, camera rise,
// and lens at contact with the floor. Negative marks favor the unarmed side.
const disarms = [
  [ 34, 35, 1.62, 43], // Pip · clipboard
  [-28, 31, 1.31, 45], // Dex · club
  [ 46, 23, 1.66, 46], // Iris · stylus
  [-26, 15, 2.12, 42], // Omar · keyboard
  [-32, 23, 1.52, 46], // Vera · gavel
  [ 42, 49, 1.59, 45], // Cal · briefcase
  [-30, 36, 2.02, 44], // Mae · shears
  [ 26, 50, 2.25, 46], // Noel · sword
];

export function init(ctx) {
  const {camera, state} = ctx;
  const media = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const at = new Vector3(), head = new Vector3(), chest = new Vector3();
  const position = new Vector3(), rotation = new Quaternion();
  let fov, side, combatCut, reduced;
  const off = ctx.on('mode', ({previousMode}) => {
    side = undefined;
    // Preserve contact in the composition where the blow actually landed.
    combatCut = previousMode === 'fight' && ctx.stats?.frame > 1;
    if (combatCut) {
      position.copy(camera.position);
      rotation.copy(camera.quaternion);
      fov = camera.fov;
    }
  });

  function shoot(lens, aperture, roll=0, focus=at) {
    camera.fov = lens;
    camera.lookAt(at);
    if (roll && !reduced) camera.rotateZ(roll);
    ctx.focusDistance = camera.position.distanceTo(focus);
    ctx.aperture = aperture;
  }

  function fall(t) {
    const e = state.enemy, r = ctx.staffRig;
    const [bearing,arc,lift,lens] = disarms[r?.profile?.id ?? state.index] || disarms[0];
    const bias = Math.sign(bearing);
    side ??= vantage(e, state.boss, 2.7, Math.abs(bearing), bias*1.6);
    const drift = smoothstep(t,.04,1.45);
    const release = smoothstep(t,.30,.93);
    const fall = smoothstep(t,.55,1.35);
    const orbit = arc*rad*(reduced ? .36 : drift);
    const yaw = e.yaw - side - Math.sign(side)*orbit;
    if (r?.head && r.body) {
      r.head.localToWorld(head.set(0,.1,-.04));
      r.body.getWorldPosition(chest);
    } else {
      head.set(e.x,1.75-1.53*fall,e.z);
      chest.set(e.x,1.1-.98*fall,e.z);
    }
    at.copy(head).lerp(chest, .19+.44*fall);
    // Catch the hand letting go, then settle with the weapon and ID badge.
    at.y -= .22*release*(1-.66*fall);
    at.x += cos(e.yaw)*.15*release;
    at.z -= sin(e.yaw)*.15*release;
    // Rise above the trailing shoulder to follow the spine as it flattens.
    const distance = 1.88 + .40*drift;
    camera.position.set(at.x - sin(yaw)*distance,
      at.y + (side < 0 ? .61 : .26) + lift*drift,
      at.z - cos(yaw)*distance);
    shoot(36+(lens-36)*release,.92,Math.sign(side)*(.095-.15*drift),head);
  }

  function terminal(t) {
    const a = (ANGLES[state.index] || 0) * rad;
    const x = sin(a), z = cos(a);
    const pull = smoothstep(t,1.43,2.77);
    // Keep screen lettering readable through the CRT collapse, then reveal
    // the hatch in the floor. The lens tracks the monitor only partway down.
    const sink = smoothstep(t,1.95,2.59);
    const radius = 14.49 - 2.28*pull;
    const track = Math.sign(x)*(.29+.48*pull);
    camera.position.set(x*radius+z*track,1.56+1.19*pull,z*radius-x*track);
    at.set(17.54*x + .087*z, 1.19 - .76*sink, 17.54*z - .087*x);
    shoot(27.5+6*pull,.92-.48*pull);
  }

  function dethroned(t) {
    const b = state.boss, rig = ctx.bossRig;
    const cloud = state.phase === 2;
    const e = state.enemy;
    const close = 1-smoothstep(hypot(b.x-e.x,b.z-e.z),1.9,3.35);
    side ??= vantage(b,e,cloud ? 4.1 : 2.65,35,cloud ? 0 : 1);
    const pan = smoothstep(t,-.22,1.67);
    const arc = (.18-.39*close)*(reduced ? .5 : pan);
    const yaw = b.yaw - side + Math.sign(side)*arc;
    const distance = cloud ? 4.22-1.18*pan : 2.97-.87*pan;
    if (cloud && rig?.torso) {
      rig.torso.localToWorld(head.set(0,.61,-.38));
    } else if (!cloud && rig?.head) {
      rig.head.localToWorld(head.set(0,.085,-.07));
    } else {
      head.set(b.x,2,b.z);
    }
    at.copy(head);
    at.y -= cloud ? .16 : .19;
    // Sterling pitches forward and rolls to his left as he slumps.
    // Track his head, so the visor stays sharp and his hair stays in frame.
    const pivot = cloud ? b : head;
    camera.position.set(pivot.x - distance*sin(yaw),
      Math.max(.72,head.y - (cloud ? 1.32:.9) + 1.13*pan),
      pivot.z - distance*cos(yaw));
    shoot(cloud ? 46 : 34, .94, -.11*pan*Math.sign(side),head);
  }

  function emptyRoom(t) {
    // The elevator waits for a challenger who will never arrive.
    const u = smoothstep(t,-1,3.05);
    const b = state.boss;
    const angle = Math.atan2(-b.x, -b.z) + (reduced ? .16 : .55 - .68*u);
    const r = 10.7 + 4*u;
    camera.position.set(r*sin(angle),5.2+4.58*u,r*cos(angle));
    at.set(b.x*.35,1.7,b.z*.35);
    shoot(47+6*u,.16);
  }

  function meeting(t, alone) {
    // The full-screen call crops to its 1110 × 618 feed on every monitor.
    const fit = Math.max(1,1110/618/camera.aspect);
    // Echo the close-up on "as a PDF". The job comes with a uniform.
    if (!alone && !reduced && t>=1.84 && t<2.9 && ctx.staffRig?.head) {
      const push = smoothstep(t,1.74,2.67);
      ctx.staffRig.head.localToWorld(head.set(0,.133,-.115));
      camera.position.set(head.x+.056*(1-push),head.y-.06,head.z-1.38+.115*push);
      at.copy(head);
      at.y -= .031;
      shoot(2*Math.atan(Math.tan(12.75*rad)*fit)/rad,1,0,head);
      return;
    }
    // The successor leans into the same lens. For Voss, leave the camera
    // behind as the call falls silent.
    const u = smoothstep(t,-.9,alone ? 4.85:3.06);
    const y = alone ? 2.12 : 1.67;
    const dolly = alone ? 2.72 + 1.45*u : 3.20 - .66*u;
    const offset = (alone ? -.19 : .27)*(1-u);
    camera.position.set(offset,y - .22-.12*u, -dolly);
    at.set(0,alone ? y-.175-.07*u : 1.381+.029*u,alone ? .08:-.15);
    head.set(0,y,alone ? -.08:-.23);
    const lens = Math.tan(rad*(alone ? 31 : 29)/2);
    shoot(2*Math.atan(lens*fit)/rad,1.06,0,head);
  }

  function update() {
    const t = state.modeTime;
    reduced = state.reduceFX ?? media?.matches;
    if (state.mode === 'win') {
      if (t < 2.6) emptyRoom(t);
      else meeting(t-2.6,true);
    } else if (t < .14 && combatCut) {
      camera.position.copy(position);
      camera.quaternion.copy(rotation);
      camera.fov = fov - (reduced ? 0 : 3*smoothstep(t,0,.14));
    } else if (state.mode === 'victory') {
      if (t < 1.4) fall(t);
      else terminal(t);
    } else if (state.mode === 'defeat') {
      if (t < 1.4) dethroned(t);
      else meeting(t-1.4,false);
    }
  }

  return {update, dispose: off};
}
