// The poses of Will Portcullis, written as "where the hands are". Metres in the unscaled rig: floor 0, seat .62, hips .74,
// shoulders 1.33 high and .235 out, head 1.55-1.85, arm .63 long. +Z = in front of him, +X = his LEFT.
// spine/chest/head: [forward+ , left+ , tilt right+] radians. L/R: at = wrist, el = where the elbow points,
// tw = turn of the forearm (0 palm to biceps, 1.57 thumb up, 3 palm down), hand = extra wrist, curl 0 open..1 fist, pt = index finger out.
// kind: wind (ease out, then tremble) | strike (accelerates, shoots past, swings back) | rec | stun.  loop(t) = motion on top while it's held.
const m = (h, k) => ({ ...h, at: [-h.at[0], h.at[1], h.at[2]], el: h.el && [-h.el[0], h.el[1], h.el[2]], hand: h.hand && [h.hand[0], -h.hand[1], -h.hand[2]], ...k });
const nx = a => a && [a[0], -a[1], -a[2]];
const fx = a => a && [-a[0], ...a.slice(1)];
export function mirror(p) {
  const o = { ...p, L: p.R && m(p.R), R: p.L && m(p.L), fL: fx(p.fR), fR: fx(p.fL), hx: -(p.hx || 0), spin: -(p.spin || 0), roll: -(p.roll || 0) };
  for (const k of ['hips', 'spine', 'chest', 'neck', 'head']) if (p[k]) o[k] = nx(p[k]);
  if (p.loop) o.loop = t => { const a = p.loop(t), b = {}; for (const k in a) { const kk = /L$/.test(k) ? k.slice(0, -1) + 'R' : /R$/.test(k) ? k.slice(0, -1) + 'L' : k; b[kk] = k === 'n' ? a.n : nx(a[k]); } return b; };
  return o;
}
const both = (h, k) => ({ L: h, R: m(h), ...k });
const s = Math.sin, c = Math.cos;
const REST = { at: [.375, .945, .17], el: [.5, -.6, -.6], tw: 2.9, curl: .3 };       // hand on the armrest
const GRIP = { at: [.375, .93, .10], el: [.6, -.3, -.8], tw: 2.9, curl: .8 };

export const POSES = {
  // ---- between the attacks
  idle: { kind: 'rec', spine: [-.04, 0, 0], chest: [.06, 0, 0], back: .08, ...both(REST) },
  rest: { base: 'idle', spine: [-.12, .05, .03], chest: [-.05, .05, .02], back: .2, R: m(REST, { at: [-.30, 1.30, .22], el: [-.5, -.8, .1], tw: 1.5, curl: .75 }) },
  idle2: { base: 'steeple', kind: 'rec' },
  // ---- wind-ups
  raise: { kind: 'wind', face: 'angry', hips: [-.06, 0, 0], spine: [-.18, 0, 0], chest: [-.30, 0, 0], neck: [.1, 0, 0], pitch: -.10, back: .22, lift: .05, ...both({ at: [.21, 1.97, -.20], el: [1, .1, .1], tw: 1.6, curl: 1, shrug: .4 }), fL: [.24, .12, .18, .5], fR: [-.24, .12, .18, .5] },
  raiseR: { kind: 'wind', face: 'angry', spine: [-.08, -.18, .06], chest: [-.18, -.45, .12], pitch: -.06, spin: -.18, back: .15, R: { at: [-.36, 1.97, -.22], el: [-1, .1, -.2], tw: 1.6, curl: 1, shrug: .4 }, L: { at: [.26, 1.30, .50], el: [.8, -.6, 0], tw: 2.4, curl: .1 } },
  cockR: { kind: 'wind', face: 'angry', spine: [-.02, -.25, .02], chest: [-.06, -.62, .06], spin: -.22, back: .1, R: { at: [-.66, 1.55, -.42], el: [-.7, .1, -.6], tw: 1.6, curl: .8, shrug: .25 }, L: { at: [.10, 1.36, .56], el: [.8, -.6, 0], tw: 2.6, curl: .05 } },
  windR: { kind: 'wind', face: 'angry', hips: [0, -.1, 0], spine: [.10, -.42, .04], chest: [.10, -.70, .10], spin: -.45, roll: .05, R: { at: [-.80, 1.32, -.42], el: [-.5, .3, -.7], tw: 2.2, curl: .6, shrug: .2 }, L: { at: [-.34, 1.26, .20], el: [.5, -.4, .6], tw: 2.6, curl: .7 }, fL: [.06, .09, .46], fR: [-.36, .10, .12, .4] },
  open: { kind: 'wind', face: 'grin', spine: [-.12, 0, 0], chest: [-.28, 0, 0], neck: [.1, 0, 0], back: .2, ...both({ at: [.84, 1.52, .06], el: [.2, -1, -.2], tw: .2, curl: .12, shrug: .2 }), fL: [.34, .09, .30], fR: [-.34, .09, .30] },
  curl: { kind: 'wind', face: 'strain', hips: [.05, 0, 0], spine: [.48, 0, 0], chest: [.52, 0, 0], neck: [.35, 0, 0], look: .25, pitch: .06, lift: -.06, ...both({ at: [.15, .74, .42], el: [1, -.2, 0], tw: 2.2, curl: .9 }), fL: [.12, .52, .36, .5], fR: [-.12, .52, .36, .5] },
  charge: { kind: 'wind', face: 'angry', hips: [.12, 0, 0], spine: [.30, 0, 0], chest: [.26, 0, 0], neck: [-.25, 0, 0], pitch: .10, hz: .05, ...both({ at: [.40, .90, -.06], el: [.6, .4, -.9], tw: 2.9, curl: 1, shrug: .25 }), fL: [.24, .13, -.10, .75], fR: [-.24, .13, -.10, .75] },
  type: { kind: 'wind', spine: [.08, 0, 0], chest: [.16, 0, 0], neck: [.1, 0, 0], look: .6, ...both({ at: [.15, 1.12, .47], el: [.9, -.6, -.1], tw: 3, curl: .35 }), loop: t => ({ foreL: [s(t * 23) * .10, s(t * 5.1) * .16, 0], foreR: [s(t * 27 + 2) * .10, s(t * 4.3 + 1) * .16, 0], handL: [s(t * 31) * .28, 0, 0], handR: [s(t * 29 + 1) * .28, 0, 0], chest: [s(t * 11) * .012, s(t * 3) * .03, 0] }) },
  conjure: { kind: 'wind', face: 'strain', spine: [.14, 0, 0], chest: [.12, 0, 0], ...both({ at: [.50, 1.02, .36], el: [.7, -.6, -.4], tw: .1, curl: .42, shrug: .1 }), loop: t => { const u = Math.min(1, t * .9) * .5; return { upperL: [-u, 0, u * .4], upperR: [-u, 0, -u * .4], spine: [-u * .4, 0, 0], handL: [s(t * 6) * .1, 0, 0], handR: [s(t * 6 + 1) * .1, 0, 0] }; } },
  summonR: { kind: 'wind', face: 'grin', spine: [-.10, -.08, .04], chest: [-.18, -.2, .10], pitch: -.05, back: .15, R: { at: [-.30, 1.97, .02], el: [-1, -.1, .1], tw: 1.2, curl: .22, shrug: .5 }, L: { ...REST }, loop: t => ({ handR: [s(t * 4) * .12, c(t * 4) * .3, 0] }) },
  steeple: { kind: 'wind', face: 'smirk', spine: [-.08, 0, 0], chest: [.04, 0, 0], back: .14, ...both({ at: [.055, 1.25, .30], el: [1, -.7, 0], tw: 1.6, hand: [-.35, 0, .1], curl: .12 }), loop: t => ({ handL: [0, 0, Math.max(0, s(t * 7)) * .16], handR: [0, 0, -Math.max(0, s(t * 7)) * .16] }) },
  point: { kind: 'strike', face: 'angry', spine: [.04, .12, 0], chest: [.06, .40, -.04], R: { at: [-.12, 1.44, .74], el: [-.6, -.8, 0], tw: 2.4, curl: 1, pt: 1, shrug: .15 }, L: { ...GRIP } },
  recline: { kind: 'wind', face: 'smirk', spine: [-.16, 0, 0], chest: [-.10, 0, 0], neck: [.2, 0, 0], pitch: -.22, back: .42, ...both({ ...REST, curl: .2 }), fL: [.10, .74, .88, -.2], fR: [-.06, .80, .90, -.2] },
  nap: { kind: 'wind', face: 'smirk', spine: [-.18, 0, 0], chest: [-.18, 0, 0], neck: [.1, 0, 0], look: .3, pitch: -.26, back: .48, ...both({ at: [.13, 1.60, -.12], el: [1, .25, .2], tw: .3, curl: .3, shrug: .2 }), fL: [.10, .78, .90, -.2], fR: [-.04, .84, .92, -.2], loop: t => ({ chest: [s(t * 1.4) * .03, 0, 0], shinR: [0, 0, 0] }) },
  armsUp: { kind: 'wind', face: 'shout', spine: [-.12, 0, 0], chest: [-.22, 0, 0], back: .15, pitch: -.06, ...both({ at: [.58, 1.88, -.02], el: [.8, -.4, -.2], tw: .8, curl: .1, shrug: .45 }), loop: t => ({ upperL: [0, 0, s(t * 3) * .05], upperR: [0, 0, -s(t * 3) * .05] }) },
  holdBig: { kind: 'wind', face: 'strain', spine: [-.05, 0, 0], chest: [-.14, 0, 0], shake: .5, lift: -.05, ...both({ at: [.40, 1.93, 0], el: [1, -.2, .1], tw: .4, hand: [.9, 0, 0], curl: .1, shrug: .5 }), fL: [.32, .09, .22], fR: [-.32, .09, .22], loop: t => ({ spine: [s(t * 2.1) * .03, 0, s(t * 1.7) * .05] }) },
  roar: { kind: 'strike', face: 'shout', hips: [-.05, 0, 0], spine: [-.24, 0, 0], chest: [-.36, 0, 0], neck: [-.25, 0, 0], look: .3, pitch: -.12, back: .3, ...both({ at: [.68, 1.12, -.20], el: [.6, .2, -.8], tw: .4, curl: .55, shrug: .25 }), fL: [.36, .09, .24], fR: [-.36, .09, .24], shake: 1.6 },
  uncoil: { base: 'raise' },
  drawR: { kind: 'wind', face: 'smirk', spine: [.05, .25, -.03], chest: [.08, .5, -.05], spin: .15, R: { at: [.36, 1.04, .24], el: [-.6, -.3, .6], tw: 2.6, curl: .9 }, L: { at: [.42, .98, .10], el: [.8, -.2, -.6], tw: 1.6, curl: .9 } },
  valve: { kind: 'wind', face: 'strain', spine: [.10, 0, 0], chest: [.14, 0, 0], ...both({ at: [.26, 1.22, .50], el: [.9, -.6, 0], tw: 1.6, curl: 1 }), loop: t => { const a = s(t * 5.2); return { chest: [0, a * .10, a * .22], upperL: [a * .45, 0, 0], upperR: [-a * .45, 0, 0], spine: [0, a * .1, a * .1] }; } },
  readMemo: { kind: 'wind', face: 'smirk', spine: [-.05, 0, 0], chest: [.02, .1, 0], look: .35, L: { at: [.12, 1.52, .42], el: [.8, -.7, 0], tw: .4, hand: [.3, 0, 0], curl: .55 }, R: { at: [-.40, 1.76, .16], el: [-.8, -.6, 0], tw: 1.4, curl: 1, pt: 1, shrug: .2 }, loop: t => ({ handR: [Math.max(0, s(t * 6)) * .2, 0, 0] }) },
  push: { kind: 'strike', face: 'angry', hips: [.10, 0, 0], spine: [.26, 0, 0], chest: [.22, 0, 0], neck: [-.25, 0, 0], pitch: .10, hz: .05, ...both({ at: [.42, .92, -.12], el: [.6, .5, -.8], tw: 2.9, curl: 1, shrug: .2 }), fL: [.26, .16, -.34, .9], fR: [-.26, .16, -.34, .9] },
  glide: { kind: 'rec', face: 'grin', spine: [.12, 0, 0], chest: [.10, 0, 0], neck: [-.1, 0, 0], pitch: .04, ...both({ at: [.42, .93, .06], el: [.6, .2, -.8], tw: 2.9, curl: 1 }), fL: [.15, .36, .50, .3], fR: [-.15, .34, .46, .3] },
  tuck: { kind: 'wind', face: 'grin', spine: [.20, 0, 0], chest: [.22, 0, 0], neck: [.1, 0, 0], look: 0, ...both({ at: [.42, .92, .02], el: [.6, .3, -.8], tw: 2.9, curl: 1, shrug: .2 }), fL: [.13, .46, .34, .4], fR: [-.13, .46, .34, .4] },
  taunt: { kind: 'rec', face: 'laugh', spine: [-.16, .05, .03], chest: [-.18, .05, .04], neck: [-.05, 0, .05], back: .28, pitch: -.08, ...both({ at: [.80, 1.34, .20], el: [.3, -1, -.2], tw: .1, hand: [.25, 0, 0], curl: .1, shrug: .3 }), fL: [.10, .52, .62, 0], fR: [-.16, .09, .44], loop: t => { const a = Math.abs(s(t * 9)); return { chest: [a * .06, 0, 0], shoulderL: [0, 0, a * .12], shoulderR: [0, 0, -a * .12], foreL: [-a * .2, 0, 0], foreR: [-a * .2, 0, 0] }; } },
  surprise: { kind: 'strike', face: 'shock', hips: [-.05, 0, 0], spine: [-.16, 0, 0], chest: [-.24, 0, 0], neck: [-.1, 0, 0], pitch: -.14, back: .25, ...both({ at: [.52, 1.62, .22], el: [.8, -.8, -.1], tw: 2.4, hand: [-.4, 0, 0], curl: 0, shrug: .4 }), fL: [.28, .40, .74, -.3], fR: [-.28, .40, .74, -.3] },
  // ---- strikes
  slam: { kind: 'strike', face: 'shout', hips: [.12, 0, 0], spine: [.42, 0, 0], chest: [.50, 0, 0], neck: [-.2, 0, 0], look: .4, pitch: .16, hz: .06, lift: -.07, back: -.05, ...both({ at: [.17, .46, .78], el: [1, .1, -.1], tw: 1.6, curl: 1 }), fL: [.27, .11, .02, .5], fR: [-.27, .11, .02, .5] },
  slamR: { kind: 'strike', face: 'shout', hips: [.08, .05, 0], spine: [.32, .22, 0], chest: [.42, .50, -.05], neck: [-.15, 0, 0], look: .5, pitch: .12, spin: .22, lift: -.05, R: { at: [-.02, .48, .84], el: [-1, .1, 0], tw: 1.6, curl: 1 }, L: { at: [.62, 1.10, -.18], el: [.5, .2, -.8], tw: 2, curl: .5 } },
  throwR: { kind: 'strike', face: 'shout', spine: [.18, .25, -.04], chest: [.22, .66, -.08], spin: .3, pitch: .06, R: { at: [.16, 1.20, .86], el: [-.7, -.5, .2], tw: 2.6, curl: 0 }, L: { at: [.62, 1.05, -.20], el: [.5, 0, -.8], tw: 2.2, curl: .6 } },
  swingR: { kind: 'strike', face: 'shout', hips: [0, .12, 0], spine: [.14, .44, -.05], chest: [.14, .78, -.14], spin: .62, roll: -.05, R: { at: [.56, 1.16, .52], el: [-.5, -.3, .8], tw: 2.6, curl: .6 }, L: { at: [.82, 1.10, -.12], el: [.4, 0, -.9], tw: 2, curl: .5 }, fL: [.36, .10, .12, .4], fR: [-.06, .09, .48] },
  uppercut: { kind: 'strike', face: 'shout', hips: [-.08, 0, 0], spine: [-.14, .18, .02], chest: [-.26, .42, 0], neck: [-.1, 0, 0], pitch: -.12, lift: .16, spin: .2, back: .1, R: { at: [-.02, 1.95, .28], el: [-.8, -.2, .5], tw: .3, curl: 1, shrug: .5 }, L: { at: [.55, 1.0, -.12], el: [.5, 0, -.8], tw: 2.2, curl: .8 } },
  clap: { kind: 'strike', face: 'shout', spine: [.16, 0, 0], chest: [.22, 0, 0], pitch: .06, ...both({ at: [.05, 1.34, .74], el: [1, -.4, .1], tw: 1.6, curl: .05, shrug: .1 }) },
  grabR: { kind: 'strike', face: 'grin', spine: [.22, .20, 0], chest: [.22, .48, -.04], spin: .15, pitch: .1, hz: .05, R: { at: [-.08, 1.16, .92], el: [-.8, -.4, .1], tw: 2, curl: .18, shrug: .1 }, L: { ...GRIP } },
  gripR: { kind: 'rec', face: 'grin', spine: [-.05, .05, .03], chest: [-.10, .18, .06], back: .1, R: { at: [-.26, 1.66, .50], el: [-.8, -.6, .1], tw: 2, curl: .85, shrug: .3 }, L: { ...GRIP }, shake: .4 },
  press: { kind: 'strike', face: 'smirk', spine: [.12, .14, 0], chest: [.18, .34, -.03], look: .7, R: { at: [-.06, 1.06, .72], el: [-.8, -.2, .2], tw: 3, hand: [.35, 0, 0], curl: 1, pt: 1 }, L: { ...REST } },
  burst: { kind: 'strike', face: 'shout', hips: [-.05, 0, 0], spine: [-.2, 0, 0], chest: [-.34, 0, 0], pitch: -.06, lift: .10, back: .25, ...both({ at: [.84, 1.56, -.18], el: [.3, -.8, -.5], tw: .2, curl: 0, shrug: .3 }), fL: [.44, .34, .74, -.3], fR: [-.44, .34, .74, -.3] },
  stompR: { kind: 'strike', face: 'angry', spine: [.12, -.05, 0], chest: [.16, 0, 0], pitch: .05, ...both(GRIP), fL: [.20, .09, .20], fR: [-.19, .07, .60, .05] },
  legUpR: { kind: 'wind', face: 'angry', spine: [-.14, 0, 0], chest: [-.10, 0, 0], pitch: -.12, back: .2, ...both(GRIP), fL: [.20, .09, .26], fR: [-.19, .92, .50, -.1] },
  kick: { kind: 'strike', face: 'shout', hips: [-.1, 0, 0], spine: [-.18, 0, 0], chest: [-.12, 0, 0], pitch: -.14, back: .25, ...both(GRIP), fL: [.22, .09, .10], fR: [-.10, .86, .96, -.5] },
  shove: { kind: 'strike', face: 'shout', spine: [.18, 0, 0], chest: [.24, 0, 0], pitch: .08, ...both({ at: [.17, 1.32, .76], el: [1, -.5, 0], tw: 2.8, hand: [-1.1, 0, 0], curl: .02 }) },
  snap: { kind: 'strike', face: 'smirk', spine: [-.05, -.06, .03], chest: [-.06, -.1, .06], R: { at: [-.46, 1.74, .30], el: [-.7, -.8, 0], tw: 1.2, curl: .75, shrug: .2 }, L: { ...REST } },
  spin: { kind: 'strike', face: 'grin', spine: [-.06, 0, 0], chest: [-.10, 0, 0], look: 0, back: .12, ...both({ at: [.86, 1.40, .02], el: [.2, -1, -.2], tw: 2, curl: .15, shrug: .1 }), fL: [.32, .56, .86, 0], fR: [-.32, .56, .86, 0] },
  cast: { kind: 'strike', face: 'shout', spine: [.06, 0, 0], chest: [.02, 0, 0], back: .05, ...both({ at: [.30, 1.46, .72], el: [.9, -.6, 0], tw: 2.8, hand: [-1.0, 0, 0], curl: .08, shrug: .15 }) },
  slice: { kind: 'strike', face: 'angry', spine: [.2, .2, 0], chest: [.28, .45, -.1], spin: .3, R: { at: [.30, .92, .66], el: [-.8, 0, .3], tw: 1.6, curl: .02 }, L: { ...GRIP } },
  flick: { kind: 'strike', face: 'smirk', spine: [.04, .1, 0], chest: [.05, .35, 0], R: { at: [-.34, 1.40, .72], el: [-.7, -.7, 0], tw: 1.4, hand: [-.4, 0, 0], curl: 0 }, L: { ...REST } },
  pull: { kind: 'strike', face: 'strain', hips: [-.08, 0, 0], spine: [-.22, 0, 0], chest: [-.20, 0, 0], pitch: -.14, back: .3, ...both({ at: [.28, 1.16, .16], el: [.7, .1, -.8], tw: 1.6, curl: 1, shrug: .2 }), fL: [.24, .11, .56, -.3], fR: [-.24, .11, .56, -.3] },
  // ---- out of the chair (hy/hz carry the body, the chair stays where it is)
  stand: { kind: 'wind', face: 'angry', hy: .14, hz: .30, hips: [.35, 0, 0], spine: [.15, 0, 0], chest: [.05, 0, 0], neck: [-.3, 0, 0], ...both({ at: [.42, 1.02, -.18], el: [.4, .2, -1], tw: 2, curl: .6 }), fL: [.20, .09, .36], fR: [-.20, .09, .36] },
  leap: { kind: 'strike', face: 'grin', hy: .95, hz: .2, hips: [.12, 0, 0], spine: [.10, 0, 0], chest: [-.06, 0, 0], ...both({ at: [.52, 2.80, .30], el: [.8, -.3, 0], tw: .8, curl: .5, shrug: .4 }), fL: [.15, 1.30, .46, .7], fR: [-.15, 1.30, .46, .7] },
  jump: { base: 'leap', hy: .7, hz: .05, ...both({ at: [.52, 2.55, .15], el: [.8, -.3, 0], tw: .8, curl: .5, shrug: .4 }), fL: [.15, 1.05, .36, .7], fR: [-.15, 1.05, .36, .7] },
  land: { kind: 'strike', face: 'angry', hips: [.35, 0, 0], spine: [.35, 0, 0], chest: [.30, 0, 0], neck: [-.35, 0, 0], hy: -.06, hz: .30, ...both({ at: [.34, .30, .80], el: [1, .4, 0], tw: 2.2, curl: 1 }), fL: [.30, .09, .42], fR: [-.30, .09, .30, .3] },
  proud: { kind: 'rec', face: 'smirk', hy: .25, hz: .34, chest: [-.12, 0, 0], neck: [.05, 0, 0], ...both({ at: [.24, 1.10, .28], el: [1, 0, -.3], tw: 2.6, curl: .7 }), fL: [.22, .09, .34], fR: [-.22, .09, .34] },
  surf: { kind: 'rec', face: 'grin', hy: .58, hips: [.10, -1.15, 0], spine: [.10, .1, 0], chest: [.04, .35, 0], hx: 0, hz: .06, look: 1, L: { at: [.10, 1.95, .84], el: [0, -1, .2], tw: 2.8, curl: .1, shrug: .2 }, R: { at: [-.10, 2.05, -.80], el: [0, -1, -.2], tw: 2.8, curl: .1, shrug: .2 }, fL: [.02, .72, .30], fR: [-.02, .72, -.22], loop: t => ({ hips: [0, s(t * 1.6) * .1, s(t * 2.3) * .10], spine: [0, 0, -s(t * 2.3 - .4) * .16], upperL: [0, 0, s(t * 2.3) * .22], upperR: [0, 0, s(t * 2.3 + .5) * .22], n: { roll: s(t * 2.3) * .10, hy: s(t * 2.9) * .03 } }) },
  // ---- afterwards
  slump: { kind: 'rec', face: 'tired', hips: [.05, 0, 0], spine: [.30, 0, .03], chest: [.36, 0, .05], neck: [.3, 0, 0], look: .3, lift: -.04, ...both({ at: [.42, .72, .16], el: [.5, -.2, -.8], tw: 2, curl: .3 }), loop: t => ({ chest: [s(t * 5) * .07, 0, 0], shoulderL: [0, 0, s(t * 5) * .10], shoulderR: [0, 0, -s(t * 5) * .10], neck: [s(t * 5 - .6) * .06, 0, 0] }) },
  stuck: { base: 'slam', kind: 'rec', face: 'strain', look: .7, loop: t => { const a = Math.pow(Math.max(0, s(t * 9)), 3); return { spine: [-a * .16, 0, s(t * 4.5) * .05], chest: [-a * .10, 0, 0], upperL: [a * .10, 0, 0], upperR: [a * .10, 0, 0], n: { pitch: -a * .06 } }; } },
  dizzy: { kind: 'stun', face: 'dizzy', spine: [.05, 0, 0], chest: [.12, 0, 0], neck: [.15, 0, 0], look: 0, ...both({ at: [.46, .78, .10], el: [.5, -.2, -.8], tw: 1.8, curl: .15 }), loop: t => ({ spine: [s(t * 2.6) * .12, 0, c(t * 2.6) * .16], chest: [s(t * 2.6 - .5) * .10, 0, c(t * 2.6 - .5) * .12], neck: [s(t * 2.6 - 1) * .2, 0, c(t * 2.6 - 1) * .24], n: { spin: s(t * 1.3) * .25 } }) },
  glasses: { kind: 'rec', face: 'smirk', spine: [-.02, 0, 0], chest: [.04, 0, 0], neck: [.12, 0, 0], R: { at: [-.06, 1.52, .34], el: [-.8, -.7, .1], tw: 1.4, hand: [-.5, 0, 0], curl: 1, pt: 1 }, L: { ...REST } },
  wipe: { kind: 'rec', face: 'squint', spine: [.10, 0, 0], chest: [.16, 0, 0], neck: [.25, 0, 0], look: .2, ...both({ at: [.09, 1.10, .34], el: [.9, -.5, -.2], tw: 1.8, curl: .75 }), loop: t => ({ foreR: [0, s(t * 13) * .22, 0], handR: [s(t * 13) * .35, 0, 0], foreL: [0, s(t * 13 + 1) * .08, 0] }) },
  shrug: { kind: 'rec', face: 'smirk', chest: [-.05, 0, .04], neck: [0, 0, .12], ...both({ at: [.54, 1.18, .28], el: [.4, -1, -.2], tw: .1, hand: [.3, 0, 0], curl: .12, shrug: .42 }) },
  laugh: { kind: 'rec', face: 'laugh', spine: [-.14, 0, 0], chest: [-.14, 0, 0], neck: [-.2, 0, 0], look: .4, back: .25, pitch: -.06, L: { ...GRIP }, R: { at: [-.10, 1.12, .26], el: [-.9, -.4, 0], tw: 2.4, curl: .3 }, loop: t => { const a = Math.abs(s(t * 11)); return { chest: [a * .10, 0, 0], spine: [a * .05, 0, 0], neck: [-a * .10, 0, 0], shoulderL: [0, 0, a * .16], shoulderR: [0, 0, -a * .16] }; } },
  dust: { kind: 'rec', face: 'smirk', chest: [.05, .1, 0], neck: [.1, .3, 0], look: .3, L: { at: [.34, 1.16, .34], el: [.8, -.6, 0], tw: 2, curl: .4 }, R: { at: [.22, 1.24, .32], el: [-.6, -.5, .6], tw: 2.6, curl: .1 }, loop: t => ({ foreR: [0, s(t * 14) * .2, 0] }) },
  phone: { kind: 'rec', face: 'smirk', chest: [.02, 0, -.05], neck: [.05, 0, -.12], R: { at: [-.16, 1.60, .10], el: [-.9, -.5, .1], tw: .6, curl: .6 }, L: { ...REST } },
  nod: { base: 'idle', loop: t => ({ neck: [Math.max(0, s(t * 7)) * .22, 0, 0] }) },
  hurt: { kind: 'strike', face: 'pain', hips: [-.05, 0, 0], spine: [-.10, .10, .08], chest: [-.24, .20, .12], neck: [-.1, .1, .1], look: .3, pitch: -.10, back: .2, L: { at: [.62, 1.20, .16], el: [.6, -.5, -.6], tw: 1.6, curl: .3, shrug: .2 }, R: { at: [-.44, 1.28, .30], el: [-.8, -.4, -.3], tw: 1.6, curl: .4, shrug: .2 } },
  block: { kind: 'rec', face: 'strain', spine: [.10, 0, 0], chest: [.12, 0, 0], neck: [.15, 0, 0], ...both({ at: [.10, 1.50, .36], el: [.7, -.8, .2], tw: 1.8, curl: 1, shrug: .25 }) },
  dead: { kind: 'strike', face: 'dead', hips: [.02, 0, .04], spine: [.38, 0, .10], chest: [.42, .1, .14], neck: [.5, .1, .2], look: 0, lift: -.12, roll: .05, back: .1, ...both({ at: [.46, .62, .06], el: [.3, -.2, -.9], tw: 1.6, curl: .2 }), fL: [.34, .09, .52, 0], fR: [-.30, .09, .60, -.1] },
  read: { kind: 'rec', face: 'neutral', spine: [.02, 0, 0], chest: [.06, 0, 0], neck: [.06, 0, 0], ...both({ at: [.10, 1.02, .40], el: [.9, -.6, -.1], tw: 2.2, curl: .5 }) },
  wave: { kind: 'rec', face: 'grin', chest: [-.04, 0, .05], R: { at: [-.44, 1.76, .22], el: [-.7, -.8, 0], tw: 2.8, hand: [-.2, 0, 0], curl: .02, shrug: .2 }, L: { ...REST }, loop: t => ({ handR: [0, 0, s(t * 9) * .45], foreR: [0, 0, s(t * 9 - .3) * .12] }) },
};
// the other hand
for (const n of ['raiseR', 'cockR', 'windR', 'slamR', 'throwR', 'swingR', 'grabR', 'gripR', 'stompR', 'legUpR', 'summonR', 'drawR']) POSES[n.slice(0, -1) + 'L'] = mirror(POSES[n]);
POSES.typeFast = { ...POSES.type, spine: [.16, 0, 0], chest: [.26, 0, 0], shake: .6, face: 'strain', loop: t => { const a = POSES.type.loop(t * 1.7); a.chest = [s(t * 19) * .025, s(t * 5) * .05, 0]; return a; } };
POSES.pointUp = { ...POSES.summonR, kind: 'wind', R: { ...POSES.summonR.R, curl: 1, pt: 1 } };
POSES.kickL = mirror(POSES.kick); POSES.pressL = mirror(POSES.press); POSES.pointL = mirror(POSES.point); POSES.uppercutL = mirror(POSES.uppercut); POSES.sliceL = mirror(POSES.slice); POSES.flickL = mirror(POSES.flick);

export const ALIAS = {
  coil: 'windR', lungeUp: 'charge', shock: 'surprise', scared: 'surprise', whee: 'glide', swivel: 'tuck',
  sit: 'idle', neutral: 'idle', ready: 'idle', default: 'idle', none: 'idle', recover: 'idle', stop: 'idle',
  windup: 'raise', windUp: 'raise', overhead: 'raise', slamUp: 'raise', smash: 'slam', stamp: 'slamR', hammer: 'slam', stampUp: 'raiseR', stampDown: 'slamR',
  sweepR: 'swingR', sweepL: 'swingL', sweep: 'swingR', swing: 'swingR', swipe: 'swingR', slash: 'swingR', slashR: 'swingR', slashL: 'swingL', wind: 'windR', coilR: 'windR', coilL: 'windL',
  throw: 'throwR', throwWind: 'cockR', cock: 'cockR', windThrow: 'cockR', toss: 'throwR', pull: 'pull', tug: 'pull', draw: 'drawR',
  shoot: 'cast', fire: 'cast', blast: 'cast', palms: 'cast', summon: 'summonR', lift: 'conjure', raiseUp: 'conjure', conjureUp: 'conjure', command: 'point',
  grab: 'grabR', hug: 'clap', reach: 'grabR', hold: 'gripR', grip: 'gripR', wide: 'open', tpose: 'open', spread: 'burst', explode: 'burst',
  stomp: 'stompR', stompUp: 'legUpR', stompWind: 'legUpR', legUp: 'legUpR', legsUp: 'recline', lean: 'recline', leanBack: 'recline', feetUp: 'recline', sleep: 'nap', relax: 'nap',
  crouch: 'curl', tuck: 'curl', dash: 'charge', lunge: 'push', roll: 'charge', leapUp: 'leap', hop: 'jump', crouchJump: 'stand', squat: 'stand', balance: 'surf',
  enter: 'press', key: 'press', click: 'press', button: 'press', keyboard: 'type', typing: 'type', think: 'steeple', plot: 'steeple', pray: 'steeple', memo: 'readMemo', present: 'readMemo', wheel: 'valve', turn: 'valve',
  hit: 'hurt', flinch: 'hurt', stagger: 'dizzy', stunned: 'dizzy', stun: 'dizzy', tired: 'slump', exhausted: 'slump', die: 'dead', death: 'dead', pushGlasses: 'glasses', adjust: 'glasses', guard: 'block', celebrate: 'armsUp', victory: 'armsUp', whirl: 'spin', cheer: 'armsUp', carry: 'holdBig', heave: 'holdBig', overheadBig: 'holdBig', chop: 'slice', cut: 'slice', deal: 'flick', dealR: 'flick', dealL: 'flickL',
};

// clips: [phase w|a|r, start 0..1 in that phase, pose, length 0..1 of that phase, ease]
const swing = (w, a, r = 'idle', stop = .35) => [['w', 0, w, .85], ['a', 0, a, .8], ['r', stop, r, 1 - stop]];
export const CLIPS = {
  slam: swing('raise', 'slam', 'idle', .5), slamR: swing('raiseR', 'slamR'), slamL: swing('raiseL', 'slamL'), swingR: swing('windR', 'swingR'), swingL: swing('windL', 'swingL'),
  throwR: swing('cockR', 'throwR'), throwL: swing('cockL', 'throwL'), clap: swing('open', 'clap'), grabR: swing('cockR', 'grabR'), burst: swing('curl', 'burst'), cast: swing('conjure', 'cast'), shove: swing('charge', 'shove'),
  uppercut: swing('windR', 'uppercut'), stompR: swing('legUpR', 'stompR'), kick: swing('legUpR', 'kick'), press: swing('summonR', 'press'), snap: swing('steeple', 'snap'), flick: swing('drawR', 'flick'), slice: swing('raiseR', 'slice'), spin: swing('windR', 'spin'),
  jump: [['w', 0, 'curl', .8], ['a', 0, 'jump', .5], ['a', .6, 'land', .4], ['r', .5, 'idle', .5]],
  tantrum: [['w', 0, 'raise', .8], ['a', 0, 'slamR', .18], ['a', .2, 'raiseL', .15], ['a', .36, 'slamL', .16], ['a', .55, 'raise', .2], ['a', .78, 'slam', .2], ['r', .4, 'slump', .3], ['r', .8, 'idle', .2]],
};
