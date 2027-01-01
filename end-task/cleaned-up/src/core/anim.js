// the rig's animator = the human animation of the employees (src/emp/anim.js, s53). One instance per rig, shared with the brain.
// rig.play(name, seconds, {dir, loop, hold, mirror, windup, active, recover}) · rig.pose({joint:[x,y,z]}, seconds) · rig.anim.setStance(name) · rig.anim.stop()
import { HumanAnim, CLIPS } from '../emp/anim.js';
export const POSES = {};
export { CLIPS };
export function createAnimator(rig) { return new HumanAnim(rig); }
