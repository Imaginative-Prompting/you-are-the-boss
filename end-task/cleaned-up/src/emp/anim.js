// Human animation for the employees. Every pose is authored as hand / foot / blade TARGETS and solved with IK, so feet stay on the floor,
// swings follow real arcs, and any clip can be stretched to the exact windup / active / recover seconds of a move.
//   const a = new HumanAnim(rig, {stance:'guard'})           rig: {root, j:{hips,spine,chest,neck,head,shoulderL,upperArmL,foreArmL,handL,...,thighL,shinL,footL,...}}
//   a.play('slashR', {windup:.25, active:.1, recover:.3})    attacks: stretched to these seconds
//   a.play('roll', {dur:.6, dir:worldAngle})                 dir = where it travels (yaw convention: 0 = +Z)
//   a.play('heal') a.play('hurt',{dir}) a.play('die')        a.loop('block')   a.stop()
//   a.update(dt, {vx, vz, look:{x,y,z}, tired:0..1})         world velocity; root.position + root.rotation.y are read, never written
// See CLIPS / STANCES for all names.  a.flinch(worldAngle, 0..1) = additive hit reaction on top of anything.
import * as THREE from 'three';

const D = Math.PI / 180, { sin, cos, abs, min, max, sqrt, atan2, acos, exp, hypot, PI } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), ss = (a, b, v) => smooth((v - a) / (b - a));
const wrap = a => { a = (a + 180) % 360; return a < 0 ? a + 180 : a - 180; };
const E = {
  lin: t => t, io: smooth, in: t => t * t, in3: t => t * t * t, out: t => 1 - (1 - t) * (1 - t), out3: t => 1 - (1 - t) ** 3, out5: t => 1 - (1 - t) ** 5,
  back: t => { t -= 1; return t * t * (2.7 * t + 1.7) + 1; }, hold: () => 0,
};
// ---- channels -------------------------------------------------------------------------------------------------------------------------
// hip: offset of the pelvis (m) · rot/spine/head: [pitch(+fwd), yaw(+left), roll] degrees · R/L: hand relative to its shoulder in arm lengths, chest space
// (x + = character's left, y up, z forward) · Rw/Lw: where the thing in the fist points · Re/Le: elbow points there · fL/fR: foot (m, root space) · fLr: [pitch, yaw]
// tuck: 1 = feet are relative to the pelvis (rolling, flying) · look: how much the head looks at the target · two: left hand on the weapon, at `off` metres along it
const MAP = { hip: [0, 3], rot: [3, 3], spine: [6, 3], head: [9, 3], R: [12, 3], Rw: [15, 3], Re: [18, 3], L: [21, 3], Lw: [24, 3], Le: [27, 3], fL: [30, 3], fLr: [33, 2], fR: [35, 3], fRr: [38, 2], tuck: [40, 1], look: [41, 1], two: [42, 1], off: [43, 1] };
const N = 44, ANG = new Uint8Array(N); for (const i of [3, 4, 5, 6, 7, 8, 9, 10, 11, 33, 34, 38, 39]) ANG[i] = 1;
const put = (out, p) => { for (const k in p) { const m = MAP[k]; if (!m) continue; const v = p[k]; if (m[1] === 1) out[m[0]] = v; else for (let i = 0; i < m[1]; i++) out[m[0] + i] = v[i]; } return out; };
// mirrored pose: swap sides, flip x / yaw / roll
const SW = { R: 'L', Rw: 'Lw', Re: 'Le', L: 'R', Lw: 'Rw', Le: 'Re', fL: 'fR', fR: 'fL', fLr: 'fRr', fRr: 'fLr' };
const mir = p => { const o = {}; for (const k in p) { const v = p[k], n = SW[k] || k; o[n] = !Array.isArray(v) ? v : k === 'rot' || k === 'spine' || k === 'head' ? [v[0], -v[1], -v[2]] : v.length === 2 ? [v[0], -v[1]] : [-v[0], v[1], v[2]]; } return o; };

// ---- stances: how each kind of person stands there ---------------------------------------------------------------------------------------
const BASE = { hip: [0, -.05, 0], rot: [0, -14, 0], spine: [7, 0, 0], head: [0, 0, 0], R: [.05, -.62, .42], Rw: [.15, .8, .55], Re: [-.6, -.6, -.5], L: [-.05, -.6, .4], Lw: [-.2, .2, .95], Le: [.6, -.6, -.5],
  fL: [.13, 0, .17], fLr: [0, 6], fR: [-.15, 0, -.17], fRr: [0, -34], tuck: 0, look: 1, two: 0, off: -.16 };
export const STANCES = {
  guard: {},
  two: { hip: [0, -.08, 0], spine: [8, -4, 0], R: [.42, -.52, .5], Rw: [.12, .72, .68], two: 1, off: -.17, fL: [.14, 0, .24], fR: [-.16, 0, -.22] },
  heavy: { hip: [0, -.09, 0], spine: [4, -6, -3], R: [.22, -.3, .34], Rw: [-.42, .62, -.66], L: [.1, -.72, .28], fL: [.17, 0, .16], fR: [-.2, 0, -.2] },
  dual: { hip: [0, -.12, 0], rot: [0, -8, 0], spine: [14, 0, 0], R: [-.22, -.55, .5], Rw: [-.1, .3, .95], L: [.22, -.5, .55], Lw: [.1, .35, .93], fL: [.17, 0, .2], fR: [-.19, 0, -.2] },
  boxer: { hip: [0, -.08, 0], rot: [0, -26, 0], spine: [14, 4, 0], R: [.3, .02, .4], Rw: [.1, .9, .3], L: [-.12, .06, .58], Lw: [0, .95, .3], Re: [-.4, -.9, 0], Le: [.4, -.9, 0], fL: [.13, 0, .2], fR: [-.17, 0, -.2] },
  shield: { hip: [0, -.1, 0], rot: [0, -24, 0], spine: [9, 6, 0], L: [-.2, -.22, .6], Lw: [0, .97, .2], Le: [.8, -.5, .1], R: [-.2, -.62, .1], Rw: [-.1, .62, .78], fL: [.13, 0, .22], fR: [-.18, 0, -.2] },
  spear: { hip: [0, -.09, 0], rot: [0, -34, 0], spine: [8, -4, 0], R: [.02, -.6, -.08], Rw: [.42, .16, .9], two: 1, off: .48, fL: [.12, 0, .27], fR: [-.16, 0, -.25] },
  gun: { hip: [0, -.06, 0], rot: [0, -22, 0], spine: [8, 0, 0], R: [.24, -.24, .5], Rw: [.12, .04, 1], two: 1, off: .24, fL: [.12, 0, .2], fR: [-.16, 0, -.2] },
  caster: { spine: [3, 0, 0], L: [-.1, -.38, .5], Lw: [-.3, .5, .8], R: [-.1, -.66, .3], Rw: [.1, .35, .93] },
  casual: { hip: [0, -.015, 0], rot: [0, -5, 3], spine: [5, 0, -3], R: [-.06, -.97, .05], Rw: [0, -.35, .93], L: [.06, -.97, .04], Lw: [0, -.2, .97], fL: [.1, 0, .06], fR: [-.12, 0, -.05], fRr: [0, -22] },
  nervous: { hip: [0, -.07, -.02], rot: [0, -6, 0], spine: [19, 0, 0], head: [-6, 0, 0], R: [.34, -.34, .4], Rw: [.1, .86, .5], L: [-.34, -.36, .38], Lw: [-.1, .7, .6], Re: [-.2, -1, 0], Le: [.2, -1, 0], fL: [.08, 0, .08], fLr: [0, -8], fR: [-.09, 0, -.09], fRr: [0, 4] },
  regal: { hip: [0, -.01, 0], rot: [0, -20, 0], spine: [-3, 8, 0], R: [-.3, -.88, .18], Rw: [-.25, -.5, .82], L: [.05, -.45, -.3], Lw: [-.9, 0, -.2], Le: [.9, -.2, -.5], fL: [.1, 0, .12], fR: [-.12, 0, -.1] },
};

// ---- clips: [time, pose, ease INTO this key]. A pose only names what changes; the rest is carried on. null = back to the stance.
// phase:1 -> times are 0..1 windup, 1..2 active, 2..3 recover. upper:1 -> the legs keep walking. free:1 -> no foot planting. loop:1
const FWD = { hip: [.02, -.14, .16], fL: [.14, 0, .44], fLr: [0, 4], fR: [-.15, 0, -.26], fRr: [18, -30] };
const slashR = [[0, null], [.55, { hip: [-.05, -.1, -.07], rot: [0, -42, 0], spine: [4, -34, 4], R: [-.58, .42, -.3], Rw: [-.35, .8, -.5], Re: [-.7, -.3, -.6], L: [-.1, -.12, .7], look: 1 }, 'out3'], [1, { rot: [0, -46, 0], spine: [2, -40, 5], R: [-.6, .46, -.38], Rw: [-.2, .7, -.7] }, 'lin'],
  [1.42, { ...FWD, rot: [0, 4, 0], spine: [12, 6, 0], R: [-.18, .06, .93], Rw: [-.55, .2, .85], L: [.35, -.4, .2] }, 'in'], [2, { rot: [0, 26, 0], spine: [16, 34, -4], R: [.66, -.36, .5], Rw: [.92, -.25, .3], L: [.55, -.5, -.3] }, 'lin'],
  [2.3, { spine: [17, 42, -5], R: [.74, -.42, .24], Rw: [.72, -.35, -.6] }, 'out3'], [3, null, 'io']];
const slashL = [[0, null], [.55, { hip: [.04, -.1, -.04], rot: [0, 22, 0], spine: [8, 40, -4], R: [.72, .16, .26], Rw: [.6, .62, -.5], Re: [-.5, -.5, .5], L: [.5, -.5, .1] }, 'out3'], [1, { spine: [7, 46, -5], R: [.74, .2, .16], Rw: [.45, .55, -.7] }, 'lin'],
  [1.42, { ...FWD, rot: [0, -6, 0], spine: [12, 4, 0], R: [.05, .02, .97], Rw: [.35, .15, .93] }, 'in'], [2, { rot: [0, -34, 0], spine: [10, -36, 4], R: [-.74, -.02, .3], Rw: [-.95, .12, -.2], L: [.2, -.5, .4] }, 'lin'],
  [2.3, { spine: [10, -44, 4], R: [-.78, .04, .02], Rw: [-.6, .3, -.75] }, 'out3'], [3, null, 'io']];
const overhead = [[0, null], [.6, { hip: [0, -.01, -.08], rot: [0, -12, 0], spine: [-16, -8, 0], R: [.3, .8, .0], Rw: [.05, .35, -.93], Re: [-.7, .2, .6], L: [-.3, .7, .1], fL: [.13, .1, .22], fLr: [-14, 0] }, 'out3'], [1, { spine: [-20, -8, 0], R: [.3, .82, -.12], Rw: [.05, 0, -1] }, 'lin'],
  [1.4, { ...FWD, spine: [6, 0, 0], R: [.3, .42, .78], Rw: [.02, .8, .6] }, 'in'], [2, { hip: [0, -.26, .2], rot: [8, 4, 0], spine: [38, 4, 0], R: [.4, -.52, .62], Rw: [0, -.3, .95], L: [-.2, -.55, .55], fL: [.15, 0, .52] }, 'lin'],
  [2.4, { hip: [0, -.29, .2], spine: [42, 4, 0] }, 'out3'], [3, null, 'io']];
const thrust = [[0, null], [.6, { hip: [0, -.12, -.14], rot: [0, -52, 0], spine: [6, -26, 0], R: [-.25, -.24, -.4], Rw: [.62, .12, .78], Re: [-.6, .1, -.8], L: [-.2, .02, .85], Lw: [0, .3, .95] }, 'out3'], [1, { hip: [0, -.13, -.18], R: [-.26, -.22, -.5] }, 'lin'],
  [1.6, { hip: [0, -.22, .32], rot: [4, 12, 0], spine: [16, 26, 0], R: [.16, .06, .98], Rw: [-.35, 0, .94], Re: [-.7, -.7, 0], L: [.5, -.5, -.4], fL: [.12, 0, .66], fLr: [0, 0], fR: [-.14, 0, -.36], fRr: [30, -24] }, 'out3'], [2.25, { hip: [0, -.23, .34] }, 'lin'], [3, null, 'io']];
const punchR = [[0, null], [1, { rot: [0, -40, 0], spine: [10, -18, 0], R: [.05, -.12, .1], Rw: [0, .9, .3] }, 'out3'], [1.6, { hip: [.02, -.1, .14], rot: [2, 24, 0], spine: [14, 28, 0], R: [.22, .1, .98], Rw: [.9, .2, .2], Re: [-1, -.2, 0], L: [-.05, .05, .4], fL: [.13, 0, .36], fRr: [26, -10] }, 'out3'], [2.1, {}, 'lin'], [3, null, 'io']];
const spin = [[0, null], [1, { hip: [0, -.16, 0], rot: [0, -60, 0], spine: [12, -46, 0], R: [-.5, -.05, -.5], Rw: [-.7, .1, -.6], L: [.2, -.2, .7] }, 'out3'],
  [1.5, { rot: [0, 130, 0], spine: [10, 10, 0], R: [-.72, 0, .5], Rw: [-.7, 0, .7], fL: [.2, 0, .1], fR: [-.22, 0, .0] }, 'in'], [2, { rot: [0, 318, 0], spine: [10, 34, 0], R: [-.6, -.05, .62], Rw: [-.4, 0, .9], L: [.8, -.1, -.1] }, 'lin'], [2.35, { rot: [0, 372, 0], spine: [10, 24, 0], R: [.3, -.3, .7], Rw: [.7, 0, .5] }, 'out3'], [3, { rot: [0, 346, 0] }, 'io']];
const FREEFALL = { tuck: 1, fL: [.14, -.62, .22], fR: [-.14, -.52, -.28], fLr: [30, 0], fRr: [50, 0] };
export const CLIPS = {
  // --- weapon attacks (phase clips)
  slashR: { phase: 1, keys: slashR }, slashL: { phase: 1, keys: slashL }, overhead: { phase: 1, keys: overhead }, thrust: { phase: 1, keys: thrust }, spin: { phase: 1, keys: spin },
  sweep: { phase: 1, keys: [[0, null], [1, { hip: [-.06, -.24, -.06], rot: [0, -52, 0], spine: [26, -40, 0], R: [-.7, -.4, -.3], Rw: [-.6, -.1, -.8], L: [0, -.2, .8], fL: [.2, 0, .3], fR: [-.24, 0, -.24] }, 'out3'], [1.45, { hip: [0, -.32, .14], rot: [0, 6, 0], spine: [32, 4, 0], R: [-.2, -.55, .8], Rw: [-.5, -.2, .85] }, 'in'],
    [2, { rot: [0, 38, 0], spine: [28, 42, 0], R: [.7, -.5, .4], Rw: [.95, -.1, .1], fL: [.18, 0, .5] }, 'lin'], [2.35, { spine: [26, 50, 0], Rw: [.6, 0, -.8] }, 'out3'], [3, null, 'io']] },
  heavy: { phase: 1, keys: [[0, null], [.7, { hip: [-.1, -.2, -.14], rot: [0, -62, 0], spine: [10, -48, 6], R: [-.35, .1, -.55], Rw: [-.5, .3, -.8], two: 1, off: -.2, fL: [.15, 0, .34], fR: [-.24, 0, -.3], look: 1 }, 'out3'], [1, { rot: [0, -68, 0], spine: [8, -54, 7] }, 'lin'],
    [1.4, { hip: [.02, -.2, .22], rot: [0, 6, 0], spine: [18, 4, 0], R: [-.05, -.12, .92], Rw: [-.6, .1, .8], fL: [.18, 0, .6], fR: [-.2, 0, -.34], fRr: [28, -30] }, 'in'], [2, { rot: [0, 46, 0], spine: [18, 52, -6], R: [.7, -.1, .3], Rw: [.85, .2, -.4] }, 'lin'], [2.45, { rot: [0, 56, 0], spine: [16, 60, -8], R: [.7, .1, .1], Rw: [.4, .4, -.8] }, 'out3'], [3, null, 'io']] },
  jump: { phase: 1, free: 1, keys: [[0, null], [.22, { hip: [0, -.34, 0], spine: [28, 0, 0], R: [-.3, -.7, -.3] }, 'out'], [.6, { ...FREEFALL, hip: [0, .75, .0], rot: [-10, 0, 0], spine: [-20, 0, 0], R: [.25, .85, -.1], Rw: [0, .1, -1], L: [-.25, .8, .1], fL: [.13, -.42, .3], fR: [-.14, -.5, -.36] }, 'out'], [1, { hip: [0, .7, .1], spine: [-24, 0, 0] }, 'lin'],
    [1.55, { hip: [0, .1, .2], rot: [22, 0, 0], spine: [26, 0, 0], R: [.3, .1, .85], Rw: [0, .2, 1], tuck: .4 }, 'in'], [2, { tuck: 0, hip: [0, -.42, .2], rot: [14, 0, 0], spine: [38, 0, 0], R: [.35, -.6, .6], Rw: [0, -.35, .94], L: [-.4, -.4, .5], fL: [.18, 0, .5], fR: [-.2, 0, -.2], fLr: [0, 0], fRr: [38, -20] }, 'lin'], [2.45, { hip: [0, -.46, .2] }, 'out3'], [3, null, 'io']] },
  uppercut: { phase: 1, keys: [[0, null], [1, { hip: [-.04, -.3, -.02], rot: [0, -36, 0], spine: [26, -30, 4], R: [-.4, -.7, -.35], Rw: [-.3, -.5, -.8] }, 'out3'], [1.5, { hip: [0, -.02, .16], rot: [0, 6, 0], spine: [2, 10, 0], R: [.05, -.1, .95], Rw: [0, .1, 1], fL: [.14, 0, .36] }, 'in'], [2, { hip: [0, .06, .14], rot: [-6, 22, 0], spine: [-16, 24, 0], R: [.25, .9, .25], Rw: [.1, .8, -.5], fRr: [40, -10] }, 'lin'], [2.35, { Rw: [.1, .3, -.95] }, 'out3'], [3, null, 'io']] },
  stab: { phase: 1, keys: [[0, null], [1, { hip: [0, -.12, -.06], rot: [0, -30, 0], spine: [8, -24, 0], R: [-.2, .35, -.05], Rw: [0, -.35, .9] }, 'out3'], [1.7, { ...FWD, rot: [0, 12, 0], spine: [24, 24, 0], R: [.3, -.2, .85], Rw: [.1, -.5, .85] }, 'in'], [2.15, {}, 'lin'], [3, null, 'io']] },
  flurry: { phase: 1, keys: [[0, null], [1, { hip: [0, -.14, -.05], rot: [0, -20, 0], spine: [16, -12, 0], R: [-.1, -.2, .05], Rw: [.2, .1, 1], L: [.1, -.2, .1], Lw: [-.2, .1, 1] }, 'out3'],
    [1.17, { ...FWD, spine: [18, 18, 0], R: [.2, .02, .95] }, 'in'], [1.34, { spine: [18, -18, 0], R: [-.1, -.2, .15], L: [-.2, .05, .95] }], [1.5, { spine: [18, 18, 0], R: [.25, .1, .95], L: [.1, -.2, .15] }], [1.67, { spine: [18, -18, 0], R: [-.1, -.2, .15], L: [-.2, -.05, .95] }], [1.84, { spine: [18, 20, 0], R: [.2, .08, .97], L: [.1, -.2, .1] }], [2, { spine: [22, 26, 0] }], [3, null, 'io']] },
  slam: { phase: 1, keys: [[0, null], [.7, { hip: [0, .03, -.08], spine: [-22, 0, 0], R: [-.12, .92, -.05], Rw: [.3, .6, -.7], L: [.12, .92, -.05], Lw: [-.3, .6, -.7], fL: [.18, 0, .16], fR: [-.18, 0, -.1] }, 'out3'], [1, { spine: [-26, 0, 0] }, 'lin'], [2, { hip: [0, -.42, .2], rot: [12, 0, 0], spine: [46, 0, 0], R: [.12, -.55, .7], Rw: [.1, -.4, .9], L: [-.12, -.55, .7], Lw: [-.1, -.4, .9], fL: [.2, 0, .42], fR: [-.2, 0, -.2], fRr: [30, -20] }, 'in3'], [2.4, { hip: [0, -.46, .2] }, 'out3'], [3, null, 'io']] },
  dashslash: { phase: 1, keys: [[0, null], [1, { hip: [-.02, -.24, .0], rot: [14, -40, 0], spine: [18, -40, 0], R: [-.55, -.25, -.55], Rw: [-.5, 0, -.85], L: [-.1, -.1, .85], fL: [.14, 0, .4], fR: [-.16, 0, -.4], fRr: [40, -20] }, 'out3'], [1.4, { hip: [0, -.26, .3], rot: [14, 10, 0], spine: [18, 10, 0], R: [-.15, -.05, .95], Rw: [-.6, .1, .8], fL: [.14, 0, .7], fR: [-.16, 0, -.5] }, 'in'], [2, { rot: [8, 44, 0], spine: [14, 46, 0], R: [.7, .0, .3], Rw: [.9, .25, -.3] }, 'lin'], [2.4, { spine: [12, 54, 0], R: [.7, .14, .1], Rw: [.3, .5, -.8] }, 'out3'], [3, null, 'io']] },
  whip: { phase: 1, keys: [[0, null], [1, { hip: [0, -.04, -.1], rot: [0, -44, 0], spine: [-8, -36, 6], R: [-.4, .75, -.3], Rw: [-.2, .3, -.93], L: [-.1, .0, .75] }, 'out3'], [1.5, { ...FWD, rot: [0, 10, 0], spine: [16, 14, 0], R: [.05, .35, .92], Rw: [0, .5, .85] }, 'in'], [2, { spine: [22, 26, 0], R: [.2, -.12, .97], Rw: [.05, -.1, 1] }, 'out3'], [2.3, {}, 'lin'], [3, null, 'io']] },
  // --- unarmed
  punchR: { phase: 1, keys: punchR }, punchL: { phase: 1, keys: [[0, null], [1, { spine: [10, 14, 0], L: [-.05, -.05, .2] }, 'out3'], [1.6, { hip: [0, -.09, .1], rot: [0, -34, 0], spine: [12, -16, 0], L: [-.16, .1, .98], Lw: [-.9, .2, .2], Le: [1, -.2, 0], fL: [.13, 0, .32] }, 'out3'], [2.05, {}, 'lin'], [3, null, 'io']] },
  kick: { phase: 1, keys: [[0, null], [1, { hip: [.05, -.03, -.04], rot: [-6, 6, 0], spine: [-4, 10, 0], fR: [-.1, .55, .12], fRr: [20, 0], R: [-.4, -.4, .2], L: [.3, -.2, .5] }, 'out3'], [1.6, { hip: [.05, -.04, .1], rot: [-22, 14, 0], spine: [12, -6, 0], fR: [-.06, .85, .86], fRr: [-40, 0], fL: [.08, 0, .08], R: [-.5, -.6, -.2], L: [.3, -.1, .5] }, 'out3'], [2.1, {}, 'lin'], [2.5, { fR: [-.12, .3, .25], fRr: [10, 0], rot: [-6, 0, 0] }, 'io'], [3, null, 'io']] },
  bash: { phase: 1, keys: [[0, null], [1, { hip: [0, -.16, -.12], rot: [0, 10, 0], spine: [12, 34, 0], L: [.15, -.2, .25], Lw: [0, .97, .1] }, 'out3'], [1.6, { hip: [.02, -.18, .3], rot: [6, -34, 0], spine: [18, -14, 0], L: [-.2, .02, .92], Lw: [0, .98, .05], fL: [.14, 0, .6], fR: [-.16, 0, -.34], fRr: [28, -30] }, 'out3'], [2.2, {}, 'lin'], [3, null, 'io']] },
  shoulder: { phase: 1, keys: [[0, null], [1, { hip: [0, -.24, -.1], rot: [14, -50, 0], spine: [16, -10, 0], L: [-.35, -.35, .3], R: [.1, -.7, -.2] }, 'out3'], [1.5, { hip: [0, -.22, .34], rot: [20, -58, 0], spine: [14, -8, 0], fL: [.14, 0, .62], fR: [-.16, 0, -.4], fRr: [36, -30] }, 'out3'], [2.2, {}, 'lin'], [3, null, 'io']] },
  // --- ranged / gear
  throw: { phase: 1, keys: [[0, null], [1, { hip: [-.04, -.08, -.14], rot: [0, -58, 0], spine: [-8, -34, 6], R: [-.35, .5, -.5], Rw: [-.2, .8, -.5], L: [-.2, .2, .9], fL: [.12, .12, .34], fLr: [-20, 0] }, 'out3'], [1.5, { ...FWD, rot: [0, 16, 0], spine: [18, 24, 0], R: [.1, .5, .82], Rw: [0, .3, .95], L: [.4, -.5, 0] }, 'in'], [2, { spine: [30, 38, -4], R: [.6, -.3, .65], Rw: [.3, -.6, .7], fRr: [40, -10] }, 'lin'], [2.35, {}, 'out3'], [3, null, 'io']] },
  throwL: { phase: 1, keys: [] }, // filled below (mirror of throw)
  toss: { phase: 1, upper: 1, keys: [[0, null], [1, { spine: [14, -20, 0], R: [-.15, -.75, -.4], Rw: [0, -.8, -.5] }, 'out3'], [2, { spine: [2, 16, 0], R: [.05, .3, .9], Rw: [0, .8, .6] }, 'out3'], [2.3, {}, 'lin'], [3, null, 'io']] },
  shoot: { phase: 1, upper: 1, keys: [[0, null], [1, { spine: [6, 6, 0], R: [.22, -.02, .72], Rw: [0, .03, 1], L: [-.1, -.05, .8] }, 'out3'], [1.2, { spine: [-4, 2, 0], R: [.22, .08, .55], Rw: [0, .4, .92] }, 'out5'], [2, { spine: [5, 5, 0], R: [.22, -.01, .7], Rw: [0, .05, 1] }, 'io'], [2.3, {}], [3, null, 'io']] },
  cast: { phase: 1, keys: [[0, null], [1, { hip: [0, -.02, -.06], spine: [-10, -14, 0], R: [-.2, .85, .1], Rw: [0, .9, -.3], L: [.3, -.3, .5], Lw: [0, .5, .8] }, 'out3'], [1.6, { ...FWD, spine: [14, 14, 0], R: [.12, .12, .98], Rw: [0, .5, .85] }, 'out3'], [2.3, {}, 'lin'], [3, null, 'io']] },
  type: { phase: 1, upper: 1, keys: [[0, null], [.4, { spine: [16, 0, 0], head: [16, 0, 0], look: .3, L: [-.15, -.4, .45], Lw: [-.4, .3, .8], R: [.25, -.36, .5], Rw: [.3, -.1, .9] }, 'out3'], [.6, { R: [.3, -.42, .5] }], [.8, { R: [.18, -.34, .52] }], [1, { R: [.28, -.42, .5] }], [2, { R: [.2, -.1, .6], Rw: [.1, .6, .7], look: 1, head: [0, 0, 0] }, 'out3'], [3, null, 'io']] },
  // --- defence
  parry: { phase: 1, keys: [[0, null], [1, { rot: [0, -30, 0], spine: [6, -16, 0], L: [.2, -.3, .4], R: [.2, -.2, .4] }, 'out3'], [1.6, { rot: [0, 4, 0], spine: [2, 24, 0], L: [.62, .2, .6], Lw: [.4, .9, 0], R: [-.55, .25, .6], Rw: [-.6, .75, .1], hip: [0, -.08, .06] }, 'out5'], [2.2, {}, 'lin'], [3, null, 'io']] },
  block: { upper: 1, loop: 1, keys: [[0, { hip: [0, -.14, -.02], spine: [12, 6, 0], L: [-.3, -.05, .55], Lw: [-.35, .92, .1], R: [.45, -.05, .5], Rw: [.75, .62, .15], Re: [-.8, -.6, 0] }], [.6, { L: [-.3, -.04, .54] }], [1.2, { L: [-.3, -.05, .55] }]] },
  blockhit: { upper: 1, keys: [[0, { spine: [-8, 4, 0], hip: [0, -.16, -.12], L: [-.3, 0, .36], R: [.4, 0, .34] }], [.3, null, 'io']], len: .3 },
  // --- movement
  roll: { free: 1, len: .62, keys: [[0, { hip: [0, -.2, .04], rot: [24, 0, 0], spine: [34, 0, 0], tuck: 0, look: 0, R: [.1, -.5, .75], L: [-.1, -.5, .75] }], [.13, { tuck: 1, hip: [0, -.56, .1], rot: [92, 0, 0], spine: [62, 0, 0], head: [38, 0, 0], R: [.3, -.55, .45], L: [-.3, -.55, .45], Rw: [.7, -.4, .3], fL: [.1, -.5, .22], fR: [-.1, -.42, .3], fLr: [30, 0], fRr: [30, 0] }, 'in'],
    [.33, { hip: [0, -.62, .1], rot: [228, 0, 0], spine: [66, 0, 0], fL: [.1, -.36, .34], fR: [-.1, -.34, .36] }, 'lin'], [.46, { hip: [0, -.5, .06], rot: [326, 0, 0], spine: [44, 0, 0], head: [10, 0, 0], fL: [.1, -.42, .3], fR: [-.12, -.36, .16] }, 'lin'], [.53, { tuck: 0, look: 1, hip: [0, -.36, .02], rot: [368, 0, 0], spine: [24, 0, 0], head: [0, 0, 0], R: [-.2, -.6, .3], L: [.2, -.6, .4], fL: [.13, 0, .26], fR: [-.14, 0, -.24], fLr: [0, 0], fRr: [40, -8] }, 'lin'], [.62, { hip: [0, -.12, 0], rot: [360, 0, 0], spine: [12, 0, 0] }, 'out']] },
  dash: { free: 1, len: .34, keys: [[0, { hip: [0, -.2, 0], rot: [26, 0, 0], spine: [14, 0, 0], R: [-.3, -.6, -.5], L: [.3, -.6, -.5], Rw: [-.2, -.2, -.95], fL: [.12, .04, .42], fR: [-.12, .16, -.5], fRr: [60, 0] }], [.2, { hip: [0, -.24, .04], rot: [30, 0, 0], fL: [.12, .03, .5], fR: [-.12, .2, -.6] }, 'out'], [.34, { hip: [0, -.12, 0], rot: [0, 0, 0], spine: [10, 0, 0], fL: [.13, 0, .24], fR: [-.14, 0, -.2], fRr: [10, -20] }, 'io']] },
  step: { free: 1, len: .3, keys: [[0, { hip: [0, -.16, 0], spine: [12, 0, 0], fL: [.16, .06, .1], fR: [-.16, .03, -.1] }], [.15, { hip: [0, -.06, 0], fL: [.2, .12, .12], fR: [-.2, .1, -.12] }, 'out'], [.3, { hip: [0, -.14, 0], fL: [.15, 0, .2], fR: [-.16, 0, -.18] }, 'in']] },
  backstep: { free: 1, len: .42, keys: [[0, { hip: [0, -.2, -.04], spine: [20, 0, 0] }], [.14, { hip: [0, .06, -.06], rot: [8, -14, 0], spine: [16, 0, 0], fL: [.13, .2, .5], fLr: [-24, 0], fR: [-.14, .16, .1], fRr: [-10, -20], R: [-.4, -.4, .3], L: [.35, -.3, .5] }, 'out'], [.3, { hip: [0, -.2, 0], rot: [4, -14, 0], fL: [.13, .02, .34], fR: [-.15, 0, -.24], fRr: [24, -26] }, 'in'], [.42, null, 'out']] },
  leap: { free: 1, len: .7, keys: [[0, { hip: [0, -.3, 0], spine: [24, 0, 0], R: [-.3, -.7, -.4], L: [.3, -.7, -.4] }], [.2, { ...FREEFALL, hip: [0, .5, 0], spine: [4, 0, 0], R: [-.5, .2, .4], L: [.5, .2, .4] }, 'out'], [.45, { hip: [0, .55, 0], fL: [.13, -.5, .25], fR: [-.13, -.44, .1] }], [.6, { tuck: 0, hip: [0, -.3, 0], spine: [28, 0, 0], fL: [.16, 0, .22], fR: [-.17, 0, -.2], fLr: [0, 0], fRr: [20, -20], R: [-.5, -.5, .2], L: [.5, -.5, .2] }, 'in'], [.7, { hip: [0, -.22, 0] }, 'out']] },
  // --- the coffee: they back off and drink
  heal: { upper: 1, len: 1.3, prop: 'mug', keys: [[0, null], [.22, { L: [-.3, -.55, .35], Lw: [-.2, .97, .1], look: .7 }, 'out'], [.42, { spine: [-6, 0, 0], head: [-16, 0, 0], L: [-.42, .22, .42], Lw: [-.5, .8, -.3], Le: [.9, -.2, .2], look: .25 }, 'io'], [.62, { spine: [-14, 0, 0], head: [-34, 0, 0], L: [-.44, .34, .38], Lw: [-.4, .2, -.9] }, 'io'], [.95, { spine: [-16, 0, 0], head: [-38, 0, 0], L: [-.44, .38, .36] }], [1.1, { head: [0, 0, 0], spine: [4, 0, 0], L: [-.1, -.4, .5], Lw: [0, .97, .2], look: 1 }, 'io'], [1.3, null, 'io']] },
  // --- being hit
  hurt: { len: .42, keys: [[0, { hip: [0, -.1, -.1], rot: [-8, 0, 0], spine: [-20, 16, 0], head: [-14, 0, 0], look: .3, R: [-.5, -.4, .2], L: [.5, -.3, .3] }], [.1, { hip: [0, -.18, -.16], spine: [22, 10, 0], head: [16, 0, 0], R: [.1, -.5, .4], L: [-.3, -.3, .4] }, 'out'], [.42, null, 'io']] },
  hurtL: { len: .42, keys: [] },
  stagger: { len: .95, keys: [[0, { hip: [0, -.12, -.12], rot: [-12, 0, 0], spine: [-26, 0, 0], head: [-22, 0, 0], look: 0, R: [-.75, .1, .2], L: [.75, .15, .2], fL: [.18, .06, .36], fR: [-.18, 0, -.14] }], [.28, { hip: [0, -.2, -.22], spine: [-14, 20, 8], R: [-.7, -.3, .1], L: [.6, -.1, .4], fR: [-.2, 0, -.44] }, 'out'], [.6, { hip: [0, -.3, -.06], rot: [8, -10, 0], spine: [34, -8, 0], head: [12, 0, 0], look: .5, R: [-.1, -.8, .3], L: [-.1, -.6, .4], fL: [.17, 0, .22], fR: [-.2, 0, -.3] }, 'io'], [.95, null, 'io']] },
  knock: { free: 1, len: 1.0, hold: 1, keys: [[0, { ...FREEFALL, hip: [0, .0, -.1], rot: [-20, 0, 0], spine: [30, 0, 0], head: [20, 0, 0], look: 0, R: [-.3, .1, .8], L: [.3, .1, .8], fL: [.14, -.5, .5], fR: [-.14, -.45, .55] }], [.22, { hip: [0, .22, -.1], rot: [-58, 0, 6], spine: [16, 0, 0], R: [-.4, .5, .6], L: [.4, .6, .5] }, 'out'], [.46, { hip: [0, -.72, -.1], rot: [-88, 0, 4], spine: [6, 0, 0], head: [-10, 0, 0], R: [-.8, .3, .1], L: [.8, .3, .1], fL: [.14, -.75, .25], fR: [-.14, -.72, .32] }, 'in'], [.56, { hip: [0, -.62, -.1], rot: [-84, 0, 2], spine: [18, 0, 0] }, 'out'], [.68, { hip: [0, -.8, -.1], rot: [-90, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], R: [-.86, -.2, .0], L: [.86, -.1, .0], fL: [.16, -.84, .1], fR: [-.15, -.78, .28] }, 'in'], [1.0, {}, 'lin']] },
  down: { free: 1, loop: 1, keys: [[0, { tuck: 1, look: 0, hip: [0, -.8, -.1], rot: [-90, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], R: [-.86, -.2, 0], L: [.86, -.1, 0], fL: [.16, -.84, .1], fR: [-.15, -.78, .28], fLr: [40, 0], fRr: [30, 0] }], [.9, { spine: [3, 0, 0], head: [3, 8, 0] }], [1.8, { spine: [0, 0, 0], head: [0, 0, 0] }]] },
  getup: { free: 1, len: .75, keys: [[0, { tuck: 1, look: 0, hip: [0, -.8, -.1], rot: [-90, 0, 0], spine: [0, 0, 0], R: [-.8, -.2, 0], L: [.8, -.1, 0], fL: [.16, -.84, .1], fR: [-.15, -.78, .28] }], [.2, { hip: [0, -.72, -.04], rot: [-46, 14, 0], spine: [40, 0, 0], R: [-.3, -.6, -.6], L: [.1, -.2, .7], fL: [.14, -.4, .5], fR: [-.12, -.5, .4] }, 'io'], [.42, { tuck: .2, look: .6, hip: [0, -.5, 0], rot: [6, 10, 0], spine: [38, 0, 0], fL: [.14, 0, .3], fR: [-.14, 0, -.3], fLr: [0, 0], fRr: [50, -8], R: [-.2, -.8, .2], L: [-.2, -.5, .5] }, 'io'], [.75, null, 'io']] },
  flip: { free: 1, len: .7, keys: [[0, { ...FREEFALL, hip: [0, .1, -.1], rot: [0, 0, 0], spine: [20, 0, 0], look: 0 }], [.22, { hip: [0, .55, -.1], rot: [-130, 0, 0], spine: [40, 0, 0], fL: [.1, -.4, .3], fR: [-.1, -.36, .3], R: [.2, -.5, .5], L: [-.2, -.5, .5] }, 'lin'], [.45, { hip: [0, .3, -.1], rot: [-300, 0, 0], spine: [30, 0, 0] }, 'lin'], [.56, { tuck: 0, look: 1, hip: [0, -.4, -.05], rot: [-352, 0, 0], spine: [30, 0, 0], fL: [.17, 0, .3], fR: [-.19, 0, -.3], fLr: [0, 0], fRr: [40, -20], R: [-.6, -.2, -.3], L: [.2, -.8, .5] }, 'in'], [.7, { hip: [0, -.3, 0], rot: [-360, 0, 0] }, 'out']] },
  grabbed: { free: 1, loop: 1, keys: [[0, { tuck: 1, look: .4, hip: [0, .1, 0], rot: [-14, 0, 0], spine: [-6, 0, 6], head: [-10, 0, 0], R: [.35, .3, .5], L: [-.35, .3, .5], Re: [-1, -.2, 0], Le: [1, -.2, 0], fL: [.12, -.6, .4], fR: [-.12, -.72, -.2], fLr: [40, 0], fRr: [50, 0] }], [.14, { spine: [4, 8, -6], fL: [.12, -.72, -.2], fR: [-.12, -.6, .4] }], [.28, { spine: [-6, -8, 6], fL: [.12, -.6, .4], fR: [-.12, -.72, -.2] }]] },
  // --- out of stamina: hands on the knees
  tired: { loop: 1, keys: [[0, { hip: [0, -.2, -.12], rot: [10, 0, 0], spine: [44, 0, 0], head: [6, 0, 0], look: .55, R: [-.1, -.72, .46], L: [.1, -.72, .46], Rw: [-.3, -.7, .6], fL: [.18, 0, .08], fR: [-.19, 0, -.02], fRr: [0, -20] }], [.36, { hip: [0, -.17, -.12], spine: [36, 0, 0], head: [-4, 0, 0] }], [.72, { hip: [0, -.2, -.12], spine: [44, 0, 0], head: [6, 0, 0] }]] },
  guardbreak: { len: 1.1, keys: [[0, { hip: [0, -.06, -.16], rot: [-14, 0, 0], spine: [-28, 0, 0], head: [-20, 0, 0], look: .2, R: [-.8, .4, -.1], L: [.8, .5, -.1], fL: [.18, .05, .4], fR: [-.2, 0, -.3] }], [.35, { hip: [0, -.2, -.2], spine: [-10, 0, 0], R: [-.7, -.3, .0], L: [.7, -.2, .1], fL: [.18, 0, .2] }, 'out3'], [.8, { hip: [0, -.26, -.08], spine: [30, 0, 0], R: [-.2, -.85, .3], L: [.2, -.8, .3] }, 'io'], [1.1, null, 'io']] },
  // --- dying
  die: { free: 1, len: 2.1, hold: 1, keys: [[0, { hip: [0, -.1, -.1], spine: [-24, 0, 0], head: [-24, 0, 0], look: 0, R: [-.6, -.2, .2], L: [.6, -.2, .2] }], [.45, { hip: [0, -.46, -.05], rot: [4, 0, 0], spine: [14, 0, 0], head: [20, 0, 0], R: [-.2, -.94, .1], L: [.2, -.94, .1], fL: [.14, .05, -.2], fLr: [70, 0], fR: [-.14, .05, -.24], fRr: [70, -6] }, 'in'], [1.05, { hip: [0, -.48, -.05], spine: [22, 0, 0], head: [28, 0, 0] }, 'out'], [1.6, { hip: [0, -.78, .3], rot: [82, 0, 0], spine: [6, 10, 0], head: [-6, 40, 0], R: [-.5, .5, .4], L: [.5, .4, .3], fL: [.14, .06, -.55], fR: [-.14, .06, -.6], fLr: [88, 0], fRr: [88, 0] }, 'in3'], [1.7, { hip: [0, -.75, .3] }, 'out'], [1.8, { hip: [0, -.81, .3] }, 'in'], [2.1, {}]] },
  dieBack: { free: 1, len: 1.7, hold: 1, keys: [[0, { ...FREEFALL, hip: [0, .1, -.1], rot: [-30, 0, 0], spine: [24, 0, 0], head: [20, 0, 0], look: 0, R: [-.3, .2, .8], L: [.3, .3, .8] }], [.3, { hip: [0, .35, -.1], rot: [-70, 12, 0], spine: [-10, 0, 0], head: [-20, 0, 0], R: [-.6, .7, .2], L: [.6, .7, .2] }, 'out'], [.62, { hip: [0, -.74, -.1], rot: [-90, 14, 0], spine: [4, 0, 0], fL: [.2, -.7, .4], fR: [-.14, -.82, .1] }, 'in'], [.74, { hip: [0, -.62, -.1], rot: [-86, 16, 0], spine: [16, 0, 0], R: [-.8, .3, .3], L: [.7, .4, .4] }, 'out'], [.9, { hip: [0, -.81, -.1], rot: [-90, 16, 0], spine: [0, 0, 0], head: [0, 26, 0], R: [-.88, .2, 0], L: [.8, .4, 0], fL: [.24, -.78, .2], fR: [-.13, -.86, .05] }, 'in'], [1.7, {}]] },
  dieSpin: { free: 1, len: 1.8, hold: 1, keys: [[0, { hip: [0, -.06, -.06], rot: [0, 0, 0], spine: [-16, 30, 0], look: 0, R: [-.7, .1, .3], L: [.7, .2, .3] }], [.5, { hip: [0, -.12, 0], rot: [0, 300, 0], spine: [-10, 20, 8], head: [-14, 20, 0], R: [-.85, .1, .1], L: [.85, .1, .1], fL: [.16, 0, .1], fR: [-.16, .06, -.1] }, 'out'], [.85, { hip: [0, -.3, -.05], rot: [6, 372, 0], spine: [20, 0, 10], R: [-.3, -.8, .2], L: [.3, -.8, .2], fL: [.16, 0, .1], fR: [-.2, 0, -.2] }, 'io'], [1.3, { tuck: 1, hip: [.2, -.78, -.1], rot: [-86, 380, 10], spine: [6, 0, 0], head: [0, 20, 0], R: [-.8, .3, .1], L: [.8, .2, 0], fL: [.2, -.78, .2], fR: [-.14, -.84, .1], fLr: [40, 0], fRr: [40, 0] }, 'in3'], [1.8, {}]] },
  // --- acting: entrances, taunts, winning, the chair
  taunt: { upper: 1, len: 1.5, keys: [[0, null], [.3, { spine: [-8, 0, 0], R: [-.5, -.45, .5], Rw: [-.6, .5, .6], L: [.5, -.4, .5], Lw: [.6, .5, .5], head: [-6, 0, 8] }, 'back'], [1.1, { head: [-6, 0, -6] }, 'io'], [1.5, null, 'io']] },
  beckon: { upper: 1, len: 1.4, keys: [[0, null], [.25, { L: [-.1, .0, .85], Lw: [-.3, .9, .2] }, 'out3'], [.45, { L: [-.12, .1, .6], Lw: [-.2, .4, -.8] }], [.65, { L: [-.1, .0, .85], Lw: [-.3, .9, .2] }], [.85, { L: [-.12, .1, .6], Lw: [-.2, .4, -.8] }], [1.4, null, 'io']] },
  point: { upper: 1, len: 1.4, keys: [[0, null], [.22, { spine: [8, 16, 0], R: [.15, .12, .98], Rw: [0, .1, 1] }, 'back'], [1.0, {}], [1.4, null, 'io']] },
  shrug: { upper: 1, len: 1.3, keys: [[0, null], [.3, { spine: [-4, 0, 0], head: [0, 0, 14], R: [-.45, -.42, .42], Rw: [-.9, .1, .3], L: [.45, -.42, .42], Lw: [.9, .1, .3], Re: [-.2, -1, -.2], Le: [.2, -1, -.2] }, 'back'], [.9, {}], [1.3, null, 'io']] },
  bow: { len: 1.8, keys: [[0, null], [.5, { rot: [18, 0, 0], spine: [44, 0, 0], head: [16, 0, 0], look: 0, L: [-.55, -.5, .3], R: [-.5, -.7, -.2], hip: [0, -.06, -.12] }, 'io'], [1.2, {}], [1.8, null, 'io']] },
  wave: { upper: 1, len: 1.6, keys: [[0, null], [.25, { L: [.45, .62, .3], Lw: [.1, .9, .3], spine: [0, 0, 4] }, 'out'], [.5, { L: [.2, .72, .3], Lw: [-.4, .9, .1] }], [.75, { L: [.55, .6, .3], Lw: [.5, .8, .1] }], [1, { L: [.2, .72, .3], Lw: [-.4, .9, .1] }], [1.6, null, 'io']] },
  crackneck: { upper: 1, len: 1.7, keys: [[0, null], [.35, { head: [0, 0, 32], look: .3, R: [-.1, -.8, .2], L: [.1, -.8, .2] }, 'back'], [.75, { head: [0, 0, -32] }, 'back'], [1.15, { head: [-10, 0, 0], spine: [-10, 0, 0] }, 'io'], [1.7, null, 'io']] },
  tie: { upper: 1, len: 1.5, keys: [[0, null], [.35, { spine: [-4, 0, 0], head: [-10, 0, 0], R: [.5, .02, .3], Rw: [.6, .7, .2], L: [-.5, -.1, .32], Lw: [-.4, .8, .2], look: .7 }, 'io'], [.7, { head: [-14, 10, 0], L: [-.5, -.26, .34] }], [1, { head: [-8, -8, 0], L: [-.5, -.1, .32] }], [1.5, null, 'io']] },
  phone: { upper: 1, loop: 1, keys: [[0, { spine: [12, 0, 0], head: [26, 0, 0], look: 0, L: [-.35, -.22, .42], Lw: [-.3, .6, .7] }], [.7, { head: [24, 4, 0], L: [-.35, -.21, .42] }], [1.4, { head: [26, 0, 0], L: [-.35, -.22, .42] }]] },
  salute: { upper: 1, len: 1.4, keys: [[0, null], [.25, { spine: [-6, 0, 0], R: [.1, .5, .3], Rw: [.6, .6, .1], Re: [-1, .1, 0] }, 'out3'], [.9, {}], [1.4, null, 'io']] },
  cheer: { len: 1.8, keys: [[0, null], [.2, { hip: [0, -.24, 0], spine: [20, 0, 0], R: [-.2, -.6, -.2], L: [.2, -.6, -.2] }, 'out'], [.45, { hip: [0, .04, 0], spine: [-14, 0, 0], head: [-22, 0, 0], look: .2, R: [-.35, .85, .1], Rw: [-.2, .95, .1], L: [.35, .85, .1], Lw: [.2, .95, .1] }, 'back'], [.8, { R: [-.3, .7, .2], L: [.3, .7, .2] }], [1.1, { R: [-.35, .88, .1], L: [.35, .88, .1] }], [1.8, null, 'io']] },
  lookaround: { upper: 1, len: 2.4, keys: [[0, null], [.45, { look: 0, head: [-6, 58, 0], spine: [2, 16, 0] }, 'io'], [.95, { head: [-8, 62, 4] }], [1.5, { head: [-10, -54, 0], spine: [2, -16, 0] }, 'io'], [1.9, { head: [-14, -58, -4] }], [2.4, null, 'io']] },
  facepalm: { upper: 1, len: 1.8, keys: [[0, null], [.35, { spine: [14, 0, 0], head: [22, 0, 0], look: 0, L: [-.42, .36, .34], Lw: [-.5, .8, -.1], Le: [.6, -.6, .4] }, 'out3'], [.8, { head: [20, 9, 0] }], [1.1, { head: [20, -9, 0] }], [1.8, null, 'io']] },
  stretch: { len: 1.9, keys: [[0, null], [.5, { hip: [0, .02, 0], spine: [-18, 0, 0], head: [-20, 0, 0], look: 0, R: [.15, .95, -.05], Rw: [.5, .8, 0], L: [-.15, .95, -.05], Lw: [-.5, .8, 0] }, 'io'], [.9, { spine: [-14, 0, 14] }], [1.3, { spine: [-14, 0, -14] }], [1.9, null, 'io']] },
  draw: { upper: 1, len: .9, keys: [[0, { R: [.62, -.5, .3], Rw: [.6, .1, -.7], spine: [8, 26, 0] }], [.3, { R: [.66, -.45, .2] }], [.55, { spine: [0, -24, 0], R: [-.6, .3, .5], Rw: [-.5, .8, .3] }, 'out3'], [.9, null, 'io']] },
  sit: { free: 1, loop: 1, keys: [[0, { tuck: 0, hip: [0, -.42, -.1], rot: [-8, 0, 0], spine: [2, 0, 0], head: [2, 0, 0], look: .4, R: [-.2, -.62, .5], Rw: [.2, .1, .9], L: [.2, -.62, .5], Lw: [-.2, .1, .9], fL: [.13, 0, .42], fR: [-.13, 0, .4], fLr: [0, 6], fRr: [0, -6] }], [1.6, { spine: [0, 0, 0] }], [3.2, { spine: [2, 0, 0] }]] },
  sitdown: { free: 1, len: 1.4, hold: 1, keys: [[0, null], [.35, { rot: [14, 0, 0], spine: [24, 0, 0], hip: [0, -.12, -.12], fL: [.13, 0, .2], fR: [-.13, 0, .12], fLr: [0, 6], fRr: [0, -6], R: [-.3, -.8, -.1], L: [.3, -.8, -.1] }, 'io'], [.9, { hip: [0, -.44, -.12], rot: [2, 0, 0], spine: [12, 0, 0], fL: [.13, 0, .42], fR: [-.13, 0, .4] }, 'in'], [1.4, { hip: [0, -.42, -.1], rot: [-10, 0, 0], spine: [-4, 0, 0], head: [-4, 0, 0], R: [-.2, -.62, .5], Rw: [.2, .1, .9], L: [.2, -.62, .5], Lw: [-.2, .1, .9], look: .3 }, 'back']] },
  sitboss: { free: 1, loop: 1, keys: [[0, { hip: [.02, -.42, -.12], rot: [-12, 6, 0], spine: [-4, 0, 6], head: [6, 0, -6], look: .5, L: [.12, -.42, .45], Lw: [-.5, .6, .4], R: [-.22, -.58, .5], Rw: [.2, .1, .9], fL: [.1, 0, .44], fR: [.16, .42, .5], fRr: [30, 40], fLr: [0, 6] }], [1.8, { spine: [-6, 0, 6], fRr: [44, 40] }], [3.6, { spine: [-4, 0, 6], fRr: [30, 40] }]] },
};
{ const a = CLIPS.knock.keys, b = CLIPS.getup.keys.slice(1); CLIPS.knockdown = { free: 1, len: 1.62, keys: [...a.slice(0, -1), [.86, {}, 'lin'], ...b.map(k => [k[0] + .87, k[1], k[2]])] }; }
CLIPS.throwL.keys = CLIPS.throw.keys.map(k => [k[0], k[1] && mir(k[1]), k[2]]);
CLIPS.hurtL.keys = CLIPS.hurt.keys.map(k => [k[0], k[1] && mir(k[1]), k[2]]);
// names designers may guess -> real clips
export const ALIAS = { slash: 'slashR', slash1: 'slashR', slash2: 'slashL', slash3: 'overhead', light: 'slashR', light1: 'slashR', light2: 'slashL', light3: 'thrust', backhand: 'slashL', poke: 'thrust', lunge: 'thrust', charge: 'dashslash', dashAttack: 'dashslash', runAttack: 'dashslash', jumpAttack: 'jump', plunge: 'jump', smash: 'slam', groundslam: 'slam', swing: 'heavy', swingR: 'heavy', sweepR: 'sweep', whirl: 'spin', jab: 'punchL', punch: 'punchR', hook: 'punchR', cross: 'punchR', shieldbash: 'bash', tackle: 'shoulder', ram: 'shoulder', fire: 'shoot', spell: 'cast', summon: 'cast', shout: 'cast', drink: 'heal', dodge: 'roll', sidestep: 'step', quickstep: 'dash', hit: 'hurt', stun: 'stagger', fly: 'knock', launch: 'knock', held: 'grabbed', death: 'die', exhausted: 'tired', pant: 'tired', guard: 'block', shield: 'block', win: 'cheer', victory: 'cheer', idle: null, run: null, walk: null, lob: 'toss', hack: 'type', stomp: 'kick', rising: 'uppercut', whipcrack: 'whip', enter: 'crackneck', read: 'phone', use: 'type', pull: 'whip', hold: 'block', reboot: 'type', look: 'lookaround', grab: 'thrust', nod: 'bow', clap: 'cheer', laugh: 'cheer', cry: 'facepalm' };

// inside a move (windup given) these mean a blow, not a state
const MOVE = { shield: 'bash', block: 'bash', guard: 'bash', running: 'dashslash', run: 'dashslash', leap: 'jump', roll: 'dashslash', heal: 'cast', dash: 'dashslash', step: 'slashR', charged: 'heavy', hit: 'slashR', phone: 'type', wave: 'cast', point: 'cast', kick: 'kick' };
function guess(n) {
  const l = n.toLowerCase(); for (const [re, c] of [[/over|down|chop|hammer/, 'overhead'], [/thrust|poke|stab|lung|pierce/, 'thrust'], [/jump|leap|plunge|dive/, 'jump'], [/spin|whirl|360/, 'spin'], [/sweep|low/, 'sweep'], [/slam|smash|ground/, 'slam'], [/upper|rise|rising/, 'uppercut'], [/run|dash|charge|rush/, 'dashslash'], [/heavy|charged|big|wide|swing/, 'heavy'], [/throw|toss|lob/, 'throw'], [/shoot|fire|gun|aim|snap/, 'shoot'], [/cast|spell|call|summon|shout/, 'cast'],
    [/type|hack|key|laptop/, 'type'], [/parry|deflect/, 'parry'], [/bash|shield|push/, 'bash'], [/kick|stomp/, 'kick'], [/punch|jab|hook|slap/, 'punchR'], [/flurr|combo|rapid|multi/, 'flurry'], [/whip|cable|lash/, 'whip'], [/2|left|back|l$/, 'slashL'], [/3/, 'overhead'], [/slash|cut|light|hit|1/, 'slashR']]) if (re.test(l)) return c; return null;
}
const NOTRAIL = { shoot: 1, cast: 1, type: 1, bash: 1, shoulder: 1, kick: 1, throw: 1, throwL: 1, toss: 1, parry: 1, punchL: 1 }; let lastTrail = null;
// how everybody carries themselves (def.anim wins)
const PEOPLE = {
  intern: { stance: 'nervous', energy: 1.6, bounce: 1.3, slouch: .1 }, sales: { stance: 'boxer', energy: 1.5, swagger: 1.4, bounce: 1.4 }, circlingback: { stance: 'dual', energy: 1.1, lean: 1.4 }, helpdesk: { stance: 'guard', slouch: .8, energy: .6 }, hr: { stance: 'shield', energy: .7 },
  marketing: { stance: 'gun', swagger: 1.2, energy: 1.3 }, accountant: { stance: 'two', energy: .6 }, copyroom: { stance: 'heavy', slouch: .3 }, legal: { stance: 'regal', energy: .5 }, sysadmin: { stance: 'caster', slouch: .6 }, remote: { stance: 'casual' }, assistant: { stance: 'regal', energy: .4 }, nightguard: { stance: 'two', energy: .5, slouch: .2 },
};

const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qh = new THREE.Quaternion(), _qc = new THREE.Quaternion(), _qi = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4();
const _look = { x: 0, y: 0, z: 0 }; const V = () => new THREE.Vector3(), _u = V(), _v = V(), _d = V(), _p = V(), _x = V(), _y = V(), _z = V(), _t = V(), _w = V(), _a = V(), _b = V(), ID = new THREE.Quaternion(), _cp = V(), _qk = new THREE.Quaternion(), _qki = new THREE.Quaternion(), _fr = new Float32Array(44);
const setE = (q, p, y, r) => q.setFromEuler(_e.set(p * D, y * D, r * D, 'YXZ'));

export class HumanAnim {
  constructor(rig, o = {}) {
    if (rig._human) { rig._human.adopt(o); return rig._human; } // the brain and the rig share one animator
    rig._human = this; for (const k of ['play', 'pose', 'loop', 'stop', 'update', 'flinch']) this[k] = this[k].bind(this);
    this.rig = rig; this.root = rig.root || rig.group || rig; const b = rig.j || rig.bones || rig, j = this.j = { ...b, upperArmL: b.shL, foreArmL: b.elL, upperArmR: b.shR, foreArmR: b.elR, thighL: b.hipL, shinL: b.knL, footL: b.ftL, thighR: b.hipR, shinR: b.knR, footR: b.ftR };
    this.o = { slouch: 0, bounce: 1, energy: 1, lean: 1, swagger: 0 }; this.half = .05; this.hipRest = V(); this.thighL = V(); this.thighR = V(); this.arm = [.29, .27]; this.leg = [.45, .43]; this.fk = null; this._measure();
    this.setStance('casual'); this.adopt(o);
    this.out = new Float32Array(N); this.tgt = new Float32Array(N); this.base = new Float32Array(N); this.off = new Float32Array(N); this.vel = new Float32Array(N); this.prev = new Float32Array(N); this.clipP = new Float32Array(N);
    this.ph = Math.random(); this.t = 0; this.clip = null; this.name = null; this.yawSm = 0; this.spd = 0; this.ax = 0; this.az = 0; this.lvx = 0; this.lvz = 0; this.time = Math.random() * 9; this.back = false;
    this.feet = [0, 1].map(() => ({ x: 0, z: 0, s: -1, fx: 0, fz: 0, on: false })); this.wasLoco = false; this.cache = {}; this.dirYaw = 0;
    put(this.out, this.stance); this.prev.set(this.out); this.dang = []; this._s = {}; this.at = 0; this.until = 1e9; this._state = null;
    for (const d of (rig.dangles || [])) this.dangle(d);
  }
  _measure() {
    const j = this.j, len = b => max(.05, b.position.length()), P = this.rig.P; this._P = P; this.hipRest.copy(j.hips.position); if (P) this.hipRest.set(0, P.hipsY, 0);
    this.arm = [len(j.foreArmL), len(j.handL)]; this.leg = [len(j.shinL), len(j.footL)]; this.thighL.copy(j.thighL.position); this.thighR.copy(j.thighR.position); this._sL = this._sR = null;
    this.ankle = max(.03, this.hipRest.y + this.thighL.y - this.leg[0] - this.leg[1]);
  }
  // an employee (its def.anim = {stance, slouch, bounce, energy, lean, swagger} or def.stance) or plain options
  adopt(o = {}) {
    if (o.isEmployee) { this.e = o; const a = o.def.anim || {}, g = PEOPLE[String(o.def.id).replace(/^\d+_/, '')] || {}; Object.assign(this.o, g, a); this.setStance(a.stance || o.def.stance || g.stance || 'guard'); }
    else if (o.stance || o.slouch != null) { Object.assign(this.o, o); if (o.stance) this.setStance(o.stance); } if (o.onEvent) this.onEvent = o.onEvent; if (this.rig.curl) { const S = this.stance; if (S.two || this.stanceName === 'boxer') this.rig.curl('L', .95); if (this.stanceName === 'boxer' || (this.rig.gripR && this.rig.gripR.children.length)) this.rig.curl('R', .95); } return this;
  }
  setStance(s) { this.stanceName = typeof s === 'string' ? s : 'custom'; this.stance = { ...BASE, ...(typeof s === 'string' ? STANCES[s] : s) }; this.cache = {}; if (this.out) this._blend(.12); }
  has(n) { return !!CLIPS[n in ALIAS ? ALIAS[n] : n]; }
  get busy() { return !!this.clip; }
  get playing() { return this.name; }
  // seconds left in the current clip
  get left() { return this.clip ? this.total - this.t : 0; }
  play(n, o = {}, o2) {
    if (typeof o === 'number') o = { ...o2, dur: o }; const raw = n; if (o.windup != null && MOVE[n]) n = MOVE[n]; else if (n in ALIAS) n = ALIAS[n]; if (!n) return this.stop(); let c = CLIPS[n];
    if (raw === 'die' && this.e && o.variant !== 0) { const k = Math.random(); n = k < .34 ? 'die' : k < .72 ? 'dieBack' : 'dieSpin'; c = CLIPS[n]; } // nobody goes down the same way twice
    if (!c) { n = guess(String(n)); if (!n) return this.stop(); c = CLIPS[n]; } if (this.fk) this._fkOut();
    if (o.dir == null && o.dx != null && (o.dx || o.dz)) o = { ...o, dir: atan2(o.dx, o.dz) };
    if (this.clip && this.clip.prop && this.clip !== c) { this._prop(this.clip.prop, false); this._spill(); }
    this.name = n; this.clip = c; this.opt = o; this.t = 0; this.mirror = !!o.mirror; this._keys = this._compile(n, this.mirror); this._done = false; this._whoosh = false;
    const L = c.len || this._keys[this._keys.length - 1].t; this.until = 1e9;
    if (c.phase) { const d = o.dur || .8; this.w = o.windup ?? d * .4; this.ac = max(.03, o.active ?? d * .15); this.r = o.recover ?? d * .45; this.total = this.w + this.ac + this.r; }
    else { this.total = c.loop ? L : o.dur || L; if (c.loop && o.dur && o.loop == null) this.until = o.dur; }
    this.looping = o.loop ?? !!c.loop; this.holding = o.hold ?? !!c.hold; this.at = 0;
    if (o.dir != null) { const y = wrap((o.dir - (this.e ? this.e.yaw : this.root.rotation.y)) / D); this.dirYaw = y; if (n === 'knock' || n === 'knockdown' || n === 'die' || n === 'dieSpin' || n === 'dieBack' || n === 'flip' || n === 'stagger' || n === 'hurt' || n === 'hurtL') this.dirYaw = n === 'die' ? 0 : abs(y) > 90 ? wrap(y + 180) : y; if (n === 'backstep') this.dirYaw = 0; } else this.dirYaw = 0;
    this._blend(o.fade ?? (c.phase ? .07 : n === 'roll' || n === 'dash' ? .045 : n.startsWith('hurt') || n === 'knock' || n === 'stagger' ? .03 : .11));
    if (c.prop) this._prop(c.prop, true); return this;
  }
  loop(n, o = {}) { if (this.name === (ALIAS[n] || n) && this.looping) return this; return this.play(n, { loop: true, ...o }); }
  stop(fade = .12) { if (this.clip) { if (this.clip.prop) this._prop(this.clip.prop, false); this.clip = null; this.name = null; this._blend(fade); } return this; }
  _blend(h) { this.half = h; this._need = true; }
  // additive: the body is thrown towards a world angle, whatever it is doing
  flinch(ang, k = 1) { const a = ang - this.root.rotation.y, z = cos(a), x = sin(a), v = this.vel; v[6] += z * 420 * k; v[8] -= x * 380 * k; v[9] += z * 520 * k; v[2] += z * 1.6 * k; v[0] += x * 1.6 * k; v[1] -= .8 * k; v[7] += (Math.random() - .5) * 400 * k; this.half = max(this.half, .09); }
  _compile(n, m) {
    const id = n + (m ? '~' : ''); if (this.cache[id]) return this.cache[id];
    const st = put(new Float32Array(N), this.stance); let cur = st; const ks = [];
    for (const k of CLIPS[n].keys) { const p = k[1]; const a = new Float32Array(p === null ? st : cur); if (p) put(a, m ? mir(p) : p); ks.push({ t: k[0], p: a, e: E[k[2]] || smooth, rest: p === null }); cur = a; }
    // coming back to the stance after full turns must not unwind them
    for (let i = 1; i < ks.length; i++) if (ks[i].rest) for (const c of [3, 4, 5]) { const d = ks[i - 1].p[c] - ks[i].p[c]; if (abs(d) > 180) { ks[i].p = new Float32Array(ks[i].p); ks[i].p[c] += Math.round(d / 360) * 360; } }
    return this.cache[id] = ks;
  }
  _sample(ks, t, out) {
    let i = 0; while (i < ks.length - 1 && ks[i + 1].t <= t) i++;
    const A = ks[i], B = ks[min(i + 1, ks.length - 1)]; if (A === B || t <= A.t) { out.set(A.p); return; }
    const u = B.e(clamp((t - A.t) / (B.t - A.t), 0, 1)), a = A.p, b = B.p;
    for (let c = 0; c < N; c++) out[c] = a[c] + (b[c] - a[c]) * u;
    for (const c of [12, 21]) { // hands travel on an arc around the shoulder, not through the body
      const ra = hypot(a[c], a[c + 1], a[c + 2]), rb = hypot(b[c], b[c + 1], b[c + 2]), l = hypot(out[c], out[c + 1], out[c + 2]);
      if (l > .12) { const r = lerp(ra, rb, u) / l, k = min(1, (l - .12) * 4); for (let q = 0; q < 3; q++) out[c + q] *= lerp(1, r, k); }
    }
  }
  // rig.pose({joint:[x,y,z]}, time): a hand-made pose on top; joints it does not name keep living
  pose(p, t = .15) {
    if (!p) return this.fk && this._fkOut(); if (typeof p === 'string') return this.play(p, {});
    const f = { k: 0, d: max(.001, t), out: 0, state: this._state, q: {}, from: {}, pos: p.pos || null, age: 0 };
    for (const n in p) { const b = this.rig.j?.[n]; if (!b || !Array.isArray(p[n])) continue; f.q[n] = new THREE.Quaternion().setFromEuler(new THREE.Euler(p[n][0], p[n][1], p[n][2], b.rotation.order)); f.from[n] = b.quaternion.clone(); }
    if (this.clip) { if (this.clip.prop) this._prop(this.clip.prop, false); this.clip = null; this.name = null; this._blend(.1); } this.fk = f; return this;
  }
  _fkOut() { const f = this.fk; if (f && !f.out) { f.out = 1e-4; } }
  _fk(dt) {
    const f = this.fk; f.age += dt; f.k = min(1, f.k + dt / f.d); if (f.out) { f.out += dt / .16; if (f.out >= 1) { this.fk = null; return; } } const e = smooth(f.k), w = f.out ? 1 - smooth(f.out) : 1;
    for (const n in f.q) { const b = this.rig.j[n]; _q.copy(f.from[n]).slerp(f.q[n], e); b.quaternion.slerp(_q, w); } if (f.pos) this.j.hips.position.addScaledVector(_a.set(f.pos[0], f.pos[1], f.pos[2]), e * w);
  }
  update(dt, st) {
    if (st) this._fed = true; else if (this._fed) { this._fed = false; return; } // rig.update() comes again after the brain has driven us
    if (!(dt > 0)) return; dt = min(dt, .1); this.time += dt; if (this._P !== this.rig.P) this._measure();
    const s = this._s; s.vx = s.vz = null; s.look = null; s.tired = 0; const E0 = this.e, GG = this.rig.G;
    if (st) {
      if (st.vel) { s.vx = st.vel.x; s.vz = st.vel.z; } else if (st.vx != null) { s.vx = st.vx; s.vz = st.vz; } s.look = st.look || null; s.tired = st.tired ?? (st.stamina != null ? ss(.34, .04, st.stamina) : 0);
      const S = st.state; if (S !== this._state) { const was = this._state; this._state = S; if (this.fk && S !== 'script' && was) this._fkOut(); if (S === 'block') this.loop('block'); else if (this.name === 'block') this.stop(.09); if (S === 'free' && this.clip && (this.looping || this.holding)) this.stop(.16); if (S === 'exhausted' && this.name !== 'tired') this.loop('tired'); if (S === 'grabbed' && this.name !== 'grabbed') this.loop('grabbed'); }
    }
    if (!s.look && E0 && GG && GG.boss && GG.boss.pos && !E0.dead) { _look.x = GG.boss.pos.x; _look.z = GG.boss.pos.z; _look.y = GG.boss.phase === 2 ? 2.6 : 1.45; s.look = _look; }
    const root = this.root, yaw = root.rotation.y, sy = sin(yaw), cy = cos(yaw), px = root.position.x, pz = root.position.z;
    let vx = s.vx, vz = s.vz; if (vx == null) { vx = this._px == null ? 0 : (px - this._px) / dt; vz = this._px == null ? 0 : (pz - this._pz) / dt; if (hypot(vx, vz) > 30) vx = vz = 0; } this._px = px; this._pz = pz;
    const lx = vx * cy - vz * sy, lz = vx * sy + vz * cy, k1 = 1 - exp(-dt * 14); // local velocity
    const ox = this.lvx, oz = this.lvz; this.lvx += (lx - this.lvx) * k1; this.lvz += (lz - this.lvz) * k1; this.ax += (((this.lvx - ox) / dt) - this.ax) * min(1, dt * 9); this.az += (((this.lvz - oz) / dt) - this.az) * min(1, dt * 9);
    const sp = this.spd = hypot(this.lvx, this.lvz), T = this.tgt, B = this.base; put(B, this.stance);
    // the root may snap round (a roll turns at once): the body follows within a few frames
    if (this._yaw != null) { const dy = wrap((yaw - this._yaw) / D); if (abs(dy) > 14) { const ca = cos(dy * D), sa = sin(dy * D), O = this.out; O[4] -= dy; for (const f of [30, 35]) { const x = O[f], z = O[f + 2]; O[f] = x * ca - z * sa; O[f + 2] = z * ca + x * sa; O[f + 4] -= dy; } this.prev.set(O); this._need = true; this.half = max(.04, min(this.half, .07)); } } this._yaw = yaw;
    // clip time
    let c = this.clip, ct = 0, own = false; this.at += dt; if (c && this.at > this.until) { this.until = 1e9; this.stop(.16); c = null; }
    if (c) {
      this.t += dt * (this.opt.speed || 1); let done = false;
      if (this.t >= this.total) { if (this.looping) this.t %= this.total; else if (this.holding) this.t = this.total; else done = true; }
      if (c.phase) { const t = this.t; ct = t < this.w ? t / this.w : t < this.w + this.ac ? 1 + (t - this.w) / this.ac : 2 + (t - this.w - this.ac) / max(.01, this.r); if (ct >= 1 && !this._whoosh) { this._whoosh = true; this.onEvent && this.onEvent('swing', this.name); } }
      else ct = this.t / this.total * (c.len || this._keys[this._keys.length - 1].t);
      if (done) { this.stop(.14); } else { this._sample(this._keys, ct, this.clipP); own = true; }
    }
    this.phase = own && c.phase ? (ct < 1 ? 'windup' : ct < 2 ? 'active' : 'recover') : null; this.ct = ct;
    const loco = (!own || c.upper) && sp > .35;
    this._idle(B, s, sp); if (loco) this._loco(B, dt, sp);
    if (own) {
      T.set(this.clipP);
      if (c.upper) { for (let i = 0; i < 6; i++) T[i] = B[i] + (T[i] - put(this._st || (this._st = new Float32Array(N)), this.stance)[i]); for (let i = 30; i < 41; i++) T[i] = B[i]; if (sp > .35) { T[7] += B[7] - this._st[7]; T[6] += (B[6] - this._st[6]) * .6; } }
      if (this.dirYaw) { const k = this.name === 'roll' || this.name === 'dash' || this.name === 'leap' ? 1 - ss(this.total * .86, this.total, this.t) : 1 - ss(this.total * .6, this.total, this.t); const d = this.dirYaw * k; T[4] += d; const a = d * D, ca = cos(a), sa = sin(a); if (T[40] < 1) for (const f of [30, 35]) { const x = T[f], z = T[f + 2]; T[f] = x * ca + z * sa; T[f + 2] = z * ca - x * sa; } T[34] += d; T[39] += d; const x = T[0], z = T[2]; T[0] = x * ca + z * sa; T[2] = z * ca - x * sa; }
      if (this.name === 'tired' || this.name === 'grabbed') { T[6] += sin(this.time * 7) * 2; }
    } else T.set(B);
    // tired people hang their shoulders
    const tr = s.tired || 0; if (tr > .02 && (!own || c.upper)) { T[6] += 14 * tr + sin(this.time * 6.5) * 4 * tr; T[9] += 5 * tr; T[13] -= .12 * tr; T[22] -= .12 * tr; T[1] -= .05 * tr; }
    if (this.o.slouch) { T[6] += 12 * this.o.slouch; T[9] -= 6 * this.o.slouch; }
    if (T[42] > 0 && own && !c.phase && this.name !== 'block' && this.name !== 'dash' && this.name !== 'step' && this.name !== 'shoot') T[42] = 0;
    // the blade draws its arc while it can hurt; a blow that does not stagger still jolts the body
    const sw = own && !!c.phase && ct > .92 && ct < 2.2 && !NOTRAIL[this.name]; if (sw !== this._trOn) { this._trOn = sw; this._trail(sw); }
    if (st && st.hp != null) { if (this._hp != null && st.hp < this._hp - .012 && this._state !== 'hurt' && this._state !== 'down' && this._state !== 'dead' && this._state !== 'grabbed') { const b = GG && GG.boss && GG.boss.pos; this.flinch(b ? atan2(px - b.x, pz - b.z) : yaw + PI, .55); } this._hp = st.hp; }
    // feet: planted in the world unless they are walking or flying
    const plant = !loco && !(own && c.free); this._plant(T, plant, dt, px, pz, sy, cy, vx, vz);
    // inertial blending: whatever changed, the body carries on and settles
    const o = this.off, v = this.vel, out = this.out, pv = this.prev;
    if (this._need) { this._need = false; for (let i = 0; i < N; i++) { let d = out[i] - T[i]; if (ANG[i]) d = wrap(d); o[i] = d; const ov = (out[i] - pv[i]) / (this._ldt || dt); v[i] = clamp(ANG[i] ? wrap(out[i] - pv[i]) / (this._ldt || dt) : ov, -900, 900) * .5; } }
    const y = 3.36 / max(.012, this.half), ex = exp(-y * dt * .82); pv.set(out); this._ldt = dt;
    for (let i = 0; i < N; i++) { const j1 = v[i] + o[i] * y; o[i] = ex * (o[i] + j1 * dt); v[i] = ex * (v[i] - j1 * y * dt); out[i] = T[i] + o[i]; }
    if (this.half < .1) this.half += dt * .05;
    if (this._wn !== (this.rig.gripR ? this.rig.gripR.children.length : 0) && !(GG && GG.headless)) { this._wn = this.rig.gripR.children.length; this.bladeR = clamp(this._measureWeapon() || .2, .15, 1.6); }
    this._solve(out, s); if (this.fk) this._fk(dt); if (this.dang.length) this._dangle(dt); if (this._mug && this._mug.visible) this._mugUpd();
  }
  _idle(P, s, sp) {
    const t = this.time, o = this.o, k = 1 - ss(.3, 2, sp), br = sin(t * 2.1) * o.energy, b = this.stanceName === 'boxer' ? 1 : 0;
    P[1] += (br * .006 - .006) * k; P[6] += br * 1.5; P[13] += br * .014; P[22] += br * .014; P[0] += sin(t * .9) * .016 * k; P[5] += sin(t * .9) * 1.3 * k; P[8] -= sin(t * .9) * 1.4 * k; P[7] += sin(t * .63) * 2 * k; P[16] += sin(t * 1.7) * .03; P[15] += sin(t * 1.3) * .05; P[10] += sin(t * .47) * 3 * k;
    if (b) { const h = abs(sin(t * 6.2)); P[1] += (h * .045 - .03) * k * o.bounce; P[13] += sin(t * 6.2) * .04; P[22] -= sin(t * 6.2) * .05; P[33] += 10 * h * k; P[38] += 14 * h * k; }
    if (this.stanceName === 'nervous') { P[7] += sin(t * 11) * 1.1; P[0] += sin(t * 5.2) * .012 * k; P[13] += sin(t * 23) * .008; P[22] += sin(t * 21) * .008; }
  }
  _loco(P, dt, sp) {
    const o = this.o, amt = ss(.3, 1.3, sp), k = ss(1.8, 4.6, sp), q = ss(5.2, 7.6, sp), T = lerp(lerp(1.02, .66, k), .5, q);
    const op = this.ph; this.ph = (this.ph + dt / T) % 1; const ph = this.ph; if (this.onEvent && ((op < .5 && ph >= .5) || ph < op)) this.onEvent('step', sp);
    const dx = this.lvx / sp, dz = this.lvz / sp; let ma = atan2(dx, dz) / D;
    if (this.back ? abs(ma) < 82 : abs(ma) > 104) this.back = !this.back; let hy = this.back ? wrap(ma + 180) : ma; hy = clamp(hy, -78, 78) * lerp(.35, .92, k);
    this.yawSm += (hy - this.yawSm) * (1 - exp(-dt * 11)); hy = this.yawSm;
    const st = lerp(.6, .37, k), half = min(sp * T * st, lerp(.72, .98, q)) / 2, lift = lerp(.09, .27, k) + .1 * q, ya = hy * D, lat = lerp(.1, .065, k), w = 2 * PI * ph, sgn = this.back ? -1 : 1;
    for (let i = 0; i < 2; i++) {
      const f = i ? 35 : 30, sd = i ? -lat : lat, p = (ph + (i ? .5 : 0)) % 1; let off, y, pt;
      if (p < st) { const u = p / st; off = lerp(half, -half, u); y = 0; pt = lerp(-16, 0, min(1, u * 5)) * sgn + 34 * ss(.62, 1, u) * k + 14 * ss(.7, 1, u); if (sgn < 0) pt = 24 * (1 - u) * k + 8 * ss(.7, 1, u); y = max(0, pt) * .0011; }
      else { const u = (p - st) / (1 - st); off = lerp(-half, half, smooth(u) * .8 + u * .2); y = lift * sin(PI * u ** .72); pt = lerp(48 * (.4 + .6 * k), -16, smooth(u)); }
      const fx = sd * cos(ya) + dx * off, fz = -sd * sin(ya) + dz * off;
      P[f] = lerp(P[f], fx, amt); P[f + 1] = y * amt; P[f + 2] = lerp(P[f + 2], fz, amt); P[f + 3] = pt * amt; P[f + 4] = lerp(P[f + 4], hy + (i ? -5 : 5), amt);
    }
    const bob = -cos(4 * PI * (ph - st / 2)); P[0] += cos(w - PI * st) * .028 * amt * (1 - k * .5); P[1] = lerp(P[1], -.05 - .045 * k - .03 * q, amt) + bob * lerp(.018, .042, k) * amt; P[2] = lerp(P[2], 0, amt);
    P[4] = lerp(P[4], hy, amt) - cos(w) * lerp(5, 11, k) * amt * sgn; P[5] += sin(w) * 3.5 * amt; P[3] += (3 + 8 * k + 8 * q) * dz * amt * o.lean;
    const tw = cos(w) * lerp(6, 17, k) * amt * sgn; P[7] = lerp(P[7], -hy * .82, amt) + tw; P[6] += (2 * k + 7 * q) * max(0, dz) * o.lean - 5 * k * max(0, -dz); P[8] -= dx * 6 * k * o.lean + sin(w) * 3 * o.swagger;
    // lean into starts, stops and turns
    P[3] += clamp(this.az * .42, -13, 15) * o.lean; P[5] -= clamp(this.ax * .42, -14, 14) * o.lean;
    // arms: guard stays up while circling; at a sprint they pump and the weapon trails
    const pump = cos(w) * lerp(.1, .34, k) * amt, one = 1 - P[42]; P[14] += pump * .5 * lerp(1, 1.2, q); P[23] -= pump * (one * .8 + .2);
    if (q > 0) { const h = q * (P[42] > .5 ? .55 : .85), R = [-.32, -.8, -.12 + cos(w) * .3], W = [-.3, -.12, -.94], L = [.12, -.5, .16 - cos(w) * .55]; for (let i = 0; i < 3; i++) { P[12 + i] = lerp(P[12 + i], R[i], h); P[15 + i] = lerp(P[15 + i], W[i], h); if (P[42] < .5) P[21 + i] = lerp(P[21 + i], L[i], h); } }
  }
  _plant(T, plant, dt, px, pz, sy, cy, vx, vz) {
    for (let i = 0; i < 2; i++) {
      const F = this.feet[i], c = i ? 35 : 30, tx = px + T[c] * cy + T[c + 2] * sy, tz = pz - T[c] * sy + T[c + 2] * cy;
      if (!plant) { // remember where the foot really is, so that it can be planted there next
        const O = this.out; F.x = px + O[c] * cy + O[c + 2] * sy; F.z = pz - O[c] * sy + O[c + 2] * cy; F.s = -1; F.on = false; continue;
      }
      if (T[c + 1] > .03) { F.x = tx; F.z = tz; F.s = -1; continue; }
      if (!F.on) { F.on = true; F.s = -1; if (hypot(F.x - tx, F.z - tz) > 1.4) { F.x = tx; F.z = tz; } }
      const e = hypot(F.x - tx, F.z - tz), other = this.feet[1 - i], sp = hypot(vx, vz);
      if (F.s < 0 && e > (other.s >= 0 ? .42 : .11)) { F.s = 0; F.fx = F.x; F.fz = F.z; F.dur = clamp(.2 - sp * .012, .09, .2); if (this.clip && this.clip.phase) F.dur = .1; }
      let y = 0; if (F.s >= 0) { F.s += dt / F.dur; const u = smooth(min(1, F.s)); const lead = .05; F.x = lerp(F.fx, tx + vx * lead, u); F.z = lerp(F.fz, tz + vz * lead, u); y = sin(PI * min(1, F.s)) * min(.13, .03 + e * .2); if (F.s >= 1) { F.s = -1; this.onEvent && e < 9 && this.onEvent('step', 1); } }
      const rx = F.x - px, rz = F.z - pz; T[c] = rx * cy - rz * sy; T[c + 2] = rx * sy + rz * cy; T[c + 1] += y; T[c + 3] += y * 160;
      // never overstretch
      const l = hypot(T[c], T[c + 2]); if (l > 1.05 && T[c + 1] < .2) { T[c] *= 1.05 / l; T[c + 2] *= 1.05 / l; }
    }
    if (plant) { // a planted pelvis sinks when the feet are far apart
      const d = max(T[31] < .16 ? hypot(T[30] - T[0], T[32] - T[2]) : 0, T[36] < .16 ? hypot(T[35] - T[0], T[37] - T[2]) : 0), L = (this.leg[0] + this.leg[1]) * .985, hmax = sqrt(max(.05, L * L - d * d)) + this.ankle - this.thighL.y - this.hipRest.y; if (T[1] > hmax) T[1] = hmax;
    }
  }
  // two-bone IK. s = +1 knee (bends back), -1 elbow (bends forward). target relative to the joint, in its parent's space
  _ik(up, lo, tx, ty, tz, l1, l2, ex, ey, ez, s, qOut) {
    _d.set(tx, ty, tz); let d = _d.length(); if (d < 1e-4) { _d.set(0, -1, 0); d = .01; } else _d.multiplyScalar(1 / d); d = clamp(d, abs(l1 - l2) + .03, (l1 + l2) * .998);
    _p.set(ex, ey, ez); _p.addScaledVector(_d, -_p.dot(_d)); if (_p.lengthSq() < 1e-6) { _p.set(0, 0, s); _p.addScaledVector(_d, -_p.dot(_d)); } _p.normalize();
    const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = sqrt(1 - ca * ca); _u.copy(_d).multiplyScalar(ca).addScaledVector(_p, sa);
    _v.copy(_d).multiplyScalar(d).addScaledVector(_u, -l1).normalize(); if (s > 0) _x.crossVectors(_p, _d); else _x.crossVectors(_d, _p);
    _y.copy(_u).negate(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); up.quaternion.setFromRotationMatrix(_m);
    const an = acos(clamp(_u.dot(_v), -1, 1)); lo.quaternion.setFromAxisAngle(_a.set(1, 0, 0), s * an); qOut.copy(up.quaternion).multiply(lo.quaternion); return _v; // _v = direction of the lower bone, _x = hinge
  }
  _hand(h, q, wx, wy, wz) { // fist: +Z of the hand = where the weapon points
    _w.set(wx, wy, wz); if (_w.lengthSq() < 1e-5) _w.set(0, 0, 1); _w.normalize(); _y.copy(_v).negate(); _a.crossVectors(_y, _w); const hw = _x.dot(_w); _a.addScaledVector(_x, .6).addScaledVector(_w, -hw * .6); if (_a.lengthSq() < 1e-5) _a.copy(_x); _a.normalize();
    _y.crossVectors(_w, _a); _m.makeBasis(_a, _y, _w); _q2.setFromRotationMatrix(_m); h.quaternion.copy(_qi.copy(q).invert().multiply(_q2));
  }
  _solve(P, s) {
    const j = this.j, h = j.hips, A = this.arm, L = this.leg, AL = A[0] + A[1];
    h.position.set(this.hipRest.x + P[0], this.hipRest.y + P[1], this.hipRest.z + P[2]); setE(_qh, P[3], P[4], P[5]); h.quaternion.copy(_qh);
    setE(j.spine.quaternion, P[6] * .5, P[7] * .45, P[8] * .5); setE(j.chest.quaternion, P[6] * .5, P[7] * .55, P[8] * .5); _qc.copy(_qh).multiply(j.spine.quaternion).multiply(j.chest.quaternion);
    // head: looks at the target, from any lean
    const yaw = this.root.rotation.y, lk = s.look, w = clamp(P[41], 0, 1); let ly = 0, lp = 0;
    if (lk) { const x = lk.x - this.root.position.x, z = lk.z - this.root.position.z, dd = max(.3, hypot(x, z)); ly = wrap((atan2(x, z) - yaw) / D); lp = -atan2((lk.y ?? 1.5) - 1.6, dd) / D; ly = clamp(ly, -100, 100); lp = clamp(lp, -45, 40); }
    setE(_q, lp, ly, 0); _q2.copy(_qc).invert().multiply(_q); const an = 2 * acos(clamp(abs(_q2.w), 0, 1)) / D, k = w * (an > 78 ? 78 / an : 1); _q.copy(ID).slerp(_q2, k);
    const nk = j.neck || j.head; if (j.neck) { j.neck.quaternion.copy(ID).slerp(_q, .45); setE(_q2, P[9] * .4, P[10] * .4, P[11] * .4); j.neck.quaternion.multiply(_q2); _qi.copy(ID).slerp(_q, .55); setE(_q2, P[9] * .6, P[10] * .6, P[11] * .6); j.head.quaternion.copy(_qi).multiply(_q2); } else { setE(_q2, P[9], P[10], P[11]); nk.quaternion.copy(_q).multiply(_q2); }
    // arms
    // nothing goes through the floor: hands and blades rest on it
    _cp.copy(j.chest.position).applyQuaternion(j.spine.quaternion).add(j.spine.position).applyQuaternion(_qh).add(h.position); _qk.copy(_qh).multiply(j.spine.quaternion).multiply(j.chest.quaternion); _qki.copy(_qk).invert();
    this._floor(P, 12, 15, this._sh(j, 'R'), AL, this.bladeR ?? 1); this._floor(P, 21, 24, this._sh(j, 'L'), AL, .25);
    this._ik(j.upperArmR, j.foreArmR, _fr[12] * AL, _fr[13] * AL, _fr[14] * AL, A[0], A[1], P[18], P[19], P[20], -1, _q); this._hand(j.handR, _q, _fr[15], _fr[16], _fr[17]);
    let hx = _fr[21] * AL, hy = _fr[22] * AL, hz = _fr[23] * AL; const two = clamp(P[42], 0, 1);
    if (two > .01) { // left hand on the same weapon
      const sR = this._sh(j, 'R'), sL = this._sh(j, 'L'), n = hypot(_fr[15], _fr[16], _fr[17]) || 1, of = P[43]; _t.set(_fr[12], _fr[13], _fr[14]); const l = _t.length() * AL; if (l > 0) _t.multiplyScalar(min(l, AL) / _t.length());
      hx = lerp(hx, sR.x + _t.x + _fr[15] / n * of - sL.x, two); hy = lerp(hy, sR.y + _t.y + _fr[16] / n * of - sL.y, two); hz = lerp(hz, sR.z + _t.z + _fr[17] / n * of - sL.z, two);
    }
    this._ik(j.upperArmL, j.foreArmL, hx, hy, hz, A[0], A[1], P[27], P[28], P[29], -1, _q); this._hand(j.handL, _q, lerp(P[24], P[15], two), lerp(P[25], P[16], two), lerp(P[26], P[17], two));
    // legs
    const tk = clamp(P[40], 0, 1); _qi.copy(_qh).invert(); _b.copy(h.position);
    for (let i = 0; i < 2; i++) {
      const c = i ? 35 : 30, th = i ? j.thighR : j.thighL, sh = i ? j.shinR : j.shinL, ft = i ? j.footR : j.footL, rest = i ? this.thighR : this.thighL;
      _t.set(P[c], max(P[c + 1], -.02) + this.ankle, P[c + 2]).sub(_b).applyQuaternion(_qi); if (tk > 0) { _w.set(P[c], P[c + 1], P[c + 2]); _t.lerp(_w, tk); } _t.sub(rest);
      const fy = P[c + 4]; _w.set(sin(fy * D), .15, cos(fy * D)).applyQuaternion(_qi); _w.lerp(_a.set(0, .2, 1), tk);
      const wx = _w.x, wy = _w.y, wz = _w.z; _qc.copy(_qi); this._ik(th, sh, _t.x, _t.y, _t.z, L[0], L[1], wx, wy, wz, 1, _q);
      // foot flat on the floor (root space), or hanging from the shin in the air
      setE(_q2, P[c + 3], fy, 0); _qi.copy(_qh).multiply(_q).invert().multiply(_q2); setE(_q2, P[c + 3], 0, 0); ft.quaternion.copy(_qi).slerp(_q2, tk); _qi.copy(_qc);
    }
  }
  // how long is the thing in the right hand? (along its own +Y)
  _measureWeapon() {
    const g = this.rig.gripR; if (!g) return 0; g.updateWorldMatrix(true, true); _m.copy(g.matrixWorld).invert(); let hi = 0;
    g.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry || o.isInstancedMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (!Number.isFinite(b.max.y)) return; for (let i = 0; i < 8; i++) { _a.set(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z).applyMatrix4(o.matrixWorld).applyMatrix4(_m); if (_a.y > hi) hi = _a.y; } });
    return clamp(hi, 0, 2.3);
  }
  _trail(on) {
    const G = this.rig.G, e = this.e; if (!e || e.trail || !G || G.headless || !G.fx || !G.fx.trail || !this.rig.gripR) return;
    if (on && !this._tr) { const L = this._measureWeapon() || .16; if (lastTrail) lastTrail.kill(); this._tr = lastTrail = G.fx.trail(this.rig.gripR, { x: 0, y: L, z: 0 }, { x: 0, y: L * .42, z: 0 }, { life: .17, color: new THREE.Color(e.def.trail || e.def.color || 0xcfe6ff).lerp(new THREE.Color(0xffffff), .5).getHex(), alpha: .8, on: false }); }
    if (this._tr) { if (on) this._tr.on(); else this._tr.off(); }
  }
  _floor(P, c, w, sh, AL, len) {
    _t.set(P[c], P[c + 1], P[c + 2]).multiplyScalar(AL).add(sh).applyQuaternion(_qk).add(_cp); if (_t.y < .07) { _t.y = .07; _w.copy(_t).sub(_cp).applyQuaternion(_qki).sub(sh).multiplyScalar(1 / AL); _fr[c] = _w.x; _fr[c + 1] = _w.y; _fr[c + 2] = _w.z; } else for (let i = 0; i < 3; i++) _fr[c + i] = P[c + i];
    _w.set(P[w], P[w + 1], P[w + 2]); if (_w.lengthSq() < 1e-5) _w.z = 1; _w.normalize().applyQuaternion(_qk); const m = (.05 - _t.y) / len; if (_w.y < m) { const h = hypot(_w.x, _w.z) || 1e-3, y = clamp(m, -1, .6), k = sqrt(1 - y * y) / h; _w.x *= k; _w.z *= k; _w.y = y; } _w.applyQuaternion(_qki); _fr[w] = _w.x; _fr[w + 1] = _w.y; _fr[w + 2] = _w.z;
  }
  _sh(j, s) { const k = '_s' + s; if (this[k]) return this[k]; const v = V(); let o = j['upperArm' + s]; while (o && o !== j.chest) { v.add(o.position); o = o.parent; } return this[k] = v; }
  // --- things that dangle: ties, lanyards, badges, pony tails, cables. The object hangs along its own -Y.
  dangle(obj, o = {}) { this.dang.push({ obj, len: o.len || obj.userData?.len || .3, k: o.stiff ?? obj.userData?.stiff ?? 6, damp: o.damp ?? 3.2, max: o.max ?? obj.userData?.max ?? 1.1, p: V(), v: V(), on: false, rest: obj.quaternion.clone() }); }
  _dangle(dt) {
    dt = min(dt, .033);
    for (const d of this.dang) { const o = d.obj; if (!o.parent) continue; o.parent.updateWorldMatrix(true, false); _t.copy(o.position).applyMatrix4(o.parent.matrixWorld); o.parent.getWorldQuaternion(_q); _q2.copy(_q).multiply(d.rest); _w.set(0, -d.len, 0).applyQuaternion(_q2).add(_t); // rest point
      if (!d.on || d.p.distanceToSquared(_t) > 4) { d.on = true; d.p.copy(_w); d.v.set(0, 0, 0); }
      d.v.addScaledVector(_a.copy(_w).sub(d.p), d.k * d.k * dt); d.v.y -= 9.8 * dt; d.v.multiplyScalar(exp(-d.damp * dt)); d.p.addScaledVector(d.v, dt); _a.copy(d.p).sub(_t); const l = _a.length() || 1; _a.multiplyScalar(d.len / l); d.p.copy(_t).add(_a);
      _a.normalize(); _w.sub(_t).normalize(); const an = _w.angleTo(_a); _q2.setFromUnitVectors(_w, _a); if (an > d.max) _q2.slerp(ID, 1 - d.max / an); // world-space swing on top of the rest pose
      _qi.copy(_q).invert(); o.quaternion.copy(_qi).multiply(_q2).multiply(_q).multiply(d.rest);
    }
  }
  _prop(n, on) {
    if (this.rig.gripL && this.rig.gripL.children.length) this.rig.gripL.visible = !on;
    if (this.rig.mug) { this.rig.mug.visible = on; return; }
    if (this.rig.G && this.rig.G.headless) return;
    if (on && !this._mug) { const g = this._mug = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: .35 }), c = new THREE.Mesh(new THREE.CylinderGeometry(.045, .038, .1, 20, 1, true), m); m.side = THREE.DoubleSide; const h = new THREE.Mesh(new THREE.TorusGeometry(.028, .008, 8, 16), m); h.position.x = .055; const f = new THREE.Mesh(new THREE.CircleGeometry(.043, 20), new THREE.MeshStandardMaterial({ color: 0x3a1d0c, roughness: .15, emissive: 0xff9a3c, emissiveIntensity: .9 })); f.rotation.x = -PI / 2; f.position.y = .035; const b = new THREE.Mesh(new THREE.CylinderGeometry(.038, .038, .006, 20), m); b.position.y = -.048; g.add(c, h, f, b); g.rotation.x = PI / 2; g.position.set(0, -.07, .04); g.traverse(x => { x.castShadow = true; }); this.j.handL.add(g); }
    if (this._mug) this._mug.visible = on;
  }
  _mugUpd() { }
  // hit in the middle of a sip: coffee everywhere
  _spill() { const G = this.rig.G; if (!G || G.headless || !G.fx || !G.fx.spawn) return; this.j.handL.getWorldPosition(_a); try { G.fx.spawn('burst', { x: _a.x, y: _a.y, z: _a.z }, { n: 16, color: 0x7a4520, sp: 3, r: .3 }); } catch (_) { } }
}
export default HumanAnim;
