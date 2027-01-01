import { Vector3, MathUtils } from 'three';

const CUT = 1.63;
const { lerp, smoothstep, degToRad, radToDeg } = MathUtils;

// The dolly moves through three marks, cut to each employee's performance.
// Start bearing, end bearing (degrees), low lens height, and last pullback.
// All the runs end in the same shoulder camera for the final half-second.
const marks = [
  [-6,  11, 1.59, .62],   // Pip reads the termination memo
  [ 5, -18,  .85, .80],   // Dex flips his driver into a trophy
  [-8,  25, 1.19, .49],   // Iris takes a sight line
  [ 7, -17, 1.79, .72],   // Omar slams Return
  [-4, -14,  .85, .55],   // Vera passes judgment
  [-8,  17, 1.08, .56],   // Cal checks his watch
  [ 4, -16, 1.29, .54],   // Mae makes the cut
  [ 0,   0,  .67, .70],   // Noel salutes
];

export function makeEntrance(ctx, fight) {
  const { state, camera } = ctx;
  const feet = new Vector3();
  const focus = new Vector3();
  const os = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  return () => {
    const t = state.modeTime;
    const calm = state.reduceFX ?? os?.matches;
    if (t >= CUT) {
      // Match the run across the edit. Settle at exactly the combat lens as
      // their feet stop. Never carry the intro's shallow focus into gameplay.
      fight.snap();
      if (!calm) {
        const w = 1 - smoothstep(t, CUT - .20, state.modeDuration);
        camera.translateY(-.42*w);
        camera.translateZ(-.52*w);
        camera.fov -= 2.8*w;
      }
      return;
    }

    const root = ctx.staffRig?.root ?? ctx.staffRoot;
    const person = state.roster?.[state.index];
    const id = person?.id ?? state.index;
    const [start, end, low, release] = marks[id] ?? marks[0];
    const height = root?.scale.y || 1;
    if (root) root.getWorldPosition(feet);
    else feet.set(0, 0, -17.45 + 12.45*smoothstep(t,.25,2.2));

    // Focus on the brass door latch, then rack to the challenger. Track the
    // root, not individual bones, so running footfalls cannot shake the lens.
    const reveal = smoothstep(t,-.08,.37);
    const close = smoothstep(t,.14,1.14);
    const travel = smoothstep(t,.08,1.84);
    const final = smoothstep(t,1.10,1.90);
    const arc = degToRad(lerp(start,end,travel));
    let yaw = arc;
    let distance = 3.88 - close*1.13 + final*release;
    let altitude = lerp(1.46, low, close) + .18*final;
    let aim = 1.23 + .11*close - .15*final;
    let pan = 0, roll = 0;
    const gesture = smoothstep(t,.72,1.18);
    switch (id) {
      case 0: // Keep both the topknot and clipboard in frame as Pip flinches.
        distance += .18*close;
        aim -= .02*close;
        pan = -.15*final;
        break;
      case 1:
        // Catch the top of the club on its way up.
        distance += .75*gesture;
        pan = -.10*gesture;
        aim += .145*gesture;
        roll = .022*(close - 1.8*gesture);
        break;
      case 2:
        yaw += .054*gesture;
        pan = -.092*close;
        roll = -.047*close + .075*gesture;
        break;
      case 3: {
        const press = smoothstep(t,.98,1.07) - smoothstep(t,1.07,1.31);
        altitude -= .17*press;
        distance += .082*press;
        aim -= .085*close;
        pan = -.13*final;
        break;
      }
      case 4:
        // The head of the gavel is a silhouette against the bright cabin.
        distance += .99*close;
        pan = -.19*close;
        aim += .145*close;
        break;
      case 5:
        distance += -.19*close + .48*gesture;
        pan = -.16*gesture;
        yaw -= .08*close;
        break;
      case 6: {
        const snip = smoothstep(t,.99,1.08);
        roll = -.042*close + .075*snip;
        distance += .37*close;
        pan = -.13*close;
        break;
      }
      case 7:
        // Keep the final challenger precisely on the office's central axis.
        aim += .046*close;
        distance -= .13*close;
        break;
    }

    // The shift changes how the challenger opens the duel. Let the cut
    // hint at the rush, feint or circling movement before control returns.
    if (calm) {
      yaw = 0;
      altitude = 1.25;
      distance = 3.95;
      pan = roll = 0;
      aim = 1.30;
    } else {
      const variant = person?.variant;
      if (variant?.id === 'rush') distance -= .19*close;
      if (variant?.id === 'bait') distance += .41*final;
      if (variant?.id === 'flank') yaw += variant.side*.092*travel;
      if (variant?.id === 'overtime') {
        altitude -= .30*close;
        roll -= .054*close;
      }
      aim += .55*(1-reveal);
    }
    camera.position.set(feet.x + Math.sin(yaw)*distance,
      feet.y + altitude*height, feet.z + Math.cos(yaw)*distance);
    camera.lookAt(feet.x + pan, feet.y + aim*height, feet.z);
    if (roll) camera.rotateZ(roll);
    const fov = calm ? 34 : 34 - 2.4*close + .8*final - 5*(1-reveal);
    // Guard both hands on narrower desktop displays.
    const fit = Math.max(1, 1.58 / camera.aspect);
    camera.fov = radToDeg(2*Math.atan(Math.tan(degToRad(fov)*.5)*fit));

    focus.set(feet.x, feet.y+1.60*height, feet.z+.15);
    ctx.focusDistance = camera.position.distanceTo(focus)
      - .72*(1-smoothstep(t,.05,.28));
    ctx.aperture = 1.10;
  };
}
