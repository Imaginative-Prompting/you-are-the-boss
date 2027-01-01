import { Vector3, MathUtils } from 'three';

const { sin, cos, hypot, atan2 } = Math;
const { lerp, smoothstep } = MathUtils;

// All shots are functions of the ceremony clock. The .5 cut coincides with
// the change in the actor's facing, the phase event and the flash of light.
export function init(ctx) {
  const { camera, state } = ctx;
  const target = new Vector3();
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  function frame(yaw, radius, height, fov, roll, aperture, focusOffset = 0) {
    camera.position.set(target.x - radius * sin(yaw), height, target.z - radius * cos(yaw));
    camera.lookAt(target);
    if (roll) camera.rotateZ(roll);
    camera.fov = fov;
    ctx.focusDistance = camera.position.distanceTo(target) + focusOffset;
    ctx.aperture = aperture;
  }

  function update() {
    const { boss: b, enemy: e, modeTime: time, modeDuration: duration } = state;
    const t = time / duration;
    const repeat = duration < 3;
    const calm = state.reducedMotion || (state.reduceFX ?? reduced?.matches);

    if (t < .28 && !repeat) {
      // Keep the visor on the focal plane as Voss bows, then follow his
      // gaze up. Approach his open shoulder if a challenger is close.
      // The employee's long weapon can otherwise cut across the portrait.
      // Staff restores visibility before each frame, including on skip.
      if (ctx.staffRoot) ctx.staffRoot.visible = false;
      const a = atan2(b.x - e.x, b.z - e.z);
      const side = sin(a - b.yaw) > .02 ? -1 : 1;
      const push = smoothstep(t, -.04, .30);
      const rise = smoothstep(t, .12, .29);
      const visor = ctx.bossRig?.head;
      if (visor) visor.localToWorld(target.set(0, .096, -.115));
      else target.set(b.x, 2.15, b.z);
      const height = target.y - .44 + .26 * push + .32 * rise;
      target.y -= .158 * (1 - push) + .025;
      const orbit = calm ? .52 : .82 - .69 * push;
      frame(b.yaw + side * orbit, 1.95 - .94 * push, height,
        31 - 3 * push, calm ? 0 : -.047 * side * (1 - push), 1.12);
    } else if (t < .50 && repeat && !calm && state.index === 7 &&
      state.roster?.[7]?.variant?.id !== 'overtime' && camera.aspect >= 1.6 &&
      hypot(e.x - b.x, e.z - b.z) < 2.5) {
      // Close quarters with the co-founder. Put the two executives face
      // to face before the flash, shooting from the open side of the room.
      const u = smoothstep(t, -.12, .51);
      const aim = atan2(b.x - e.x, b.z - e.z);
      const side = b.x * cos(aim) - b.z * sin(aim) < 0 ? -1 : 1;
      const center = .5 - u * .26;
      target.set(lerp(b.x, e.x, center), 1.34 + .26 * u, lerp(b.z, e.z, center));
      frame(aim + side * (1.34 - .24 * u), 3.28 + u * .63, .66 + u * .45,
        45 + u * 3, -.037 * side * (1 - u), .62);
    } else if (t < .50) {
      // Ascend into the machinery. The final ring of light reads as a
      // clock from above. Sweep over the stage, clear of perimeter props.
      const u = repeat ? t * 2 : (t - .28) / .22;
      const arc = .43 * u + .57 * u * u;
      const edge = hypot(b.x, b.z) > 10;
      const angle = edge ? atan2(b.x, b.z) : b.yaw + 1.07;
      const yaw = angle + (arc - .5) * (calm ? .25 : 1.94);
      target.set(b.x, 1.27 + arc * .32, b.z);
      frame(yaw, 3.85 - 2.72 * arc, 4.65 + 3.52 * arc,
        46 + 9 * arc, calm ? 0 : .09 * sin(Math.PI * u), .63);
    } else if (t < .90) {
      // Match the visor in the first portrait. Drop under the open arms
      // as the wings lock, then drift forward as the title appears.
      const draw = smoothstep(t, .505, .697);
      const settle = smoothstep(t, .69, .925);
      const wide = calm ? .5 + .5 * draw : draw;
      // At the glass, a deflected employee may cross one side of the
      // frame. Pull back on the opposite side and stop inside their skid.
      const oldAim = atan2(b.x - (e.phaseFromX ?? e.x), b.z - (e.phaseFromZ ?? e.z));
      const side = sin(oldAim - b.yaw) > .02 ? -1 : 1;
      const yaw = b.yaw + side * (lerp(.45, .03, wide) - .055 * settle);
      const radius = 1.39 + 3.03 * wide - .17 * settle;
      const fov = 32 + 20.5 * wide - 1.3 * settle;
      const fit = Math.max(1, 1.58 / camera.aspect);
      const height = 2.49 - 2.04 * wide - .10 * settle;
      const push = .27 * (1 - wide);
      target.set(b.x - sin(b.yaw) * push, 2.77 - 1.04 * wide, b.z - cos(b.yaw) * push);
      const lens = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(fov * .5)) * fit));
      frame(yaw, radius, height, lens, calm ? 0 : -.088 * side * (1 - draw),
        1.12 - .5 * wide, -.16 + .04 * wide);
      // The shock of the upload and a second, shorter impact on wing lock.
      if (!calm) {
        const age = time - duration * (t < .68 ? .50 : .68);
        const kick = Math.exp(-age * 11) * (t < .68 ? 1 : .59);
        camera.rotateX(.009 * kick * cos(63 * age));
        camera.rotateY(.006 * kick * sin(81 * age));
        camera.translateZ(.088 * kick * cos(42 * age));
      }
    } else {
      // Match the exact gameplay lens before the player regains control.
      ctx.systems.cinema.fight.snap();
      if (!calm) camera.translateZ(.38 * (1 - smoothstep(t, .875, 1)));
    }
  }

  return { update };
}
