// FINAL NOTICE. Attack data shared by the simulation, telegraphs, VFX, pose and UI.
// Seconds, metres, full angles (radians to the sim). Each hit is one possible
// instance of damage, even in overlapping spots. Aim freezes per hit.
const rad = degrees => degrees * Math.PI / 180;
const arc = (at, range, degrees, damage, knock, stun) =>
  ({ at, shape: 'arc', range, angle: rad(degrees), damage, knock, stun });
const disc = (at, range, damage, knock, stun, inner = 0) =>
  ({ at, shape: inner ? 'ring' : 'disc', inner, range, damage, knock, stun });
const beam = (at, width, degrees, damage, knock, stun, range = 26) =>
  ({ at, shape: 'line', width, range, turn: rad(degrees), damage, knock, stun });
const spots = (at, radius, positions, damage, knock, stun, lock = .17) =>
  ({ at, shape: 'spots', radius, spots: positions, damage, knock, stun, lock });
const grab = h => ({ ...h, grab: true });
const move = (id, name, cost, recovery, lunge, hits, tip) => ({
  id, name, cost, recovery, lunge, tip, hits,
  windup: hits[0].at, duration: +(hits[hits.length - 1].at + recovery).toFixed(3),
  slot: id % 4, charged: id % 8 >= 4, phase: id >= 8 ? 2 : 1,
});

export const moves = [
  // Sterling Voss • reveal a silhouette early, then commit.
  move(0, 'Severance', 14, .4, 1, [
    arc(.46, 5.5, 120, 26, 1.6, .32),
  ], 'Sweep the space in front of you. Your quickest attack.'),
  move(1, 'Downsize', 25, .73, .45, [
    disc(.82, 7, 42, 4, .48),
  ], 'Stamp the floor all around you. Slow, but it hits hard.'),
  move(2, 'Reply All', 24, .53, 0, [
    spots(.64, 1.72, [[0,0], [-3.15,0], [3.15,0]], 14, .5, .2, .33),
    spots(1.06, 1.68, [[0,0], [0,-3.25], [0,3.25]], 17, 1.6, .29, .33),
  ], 'Fire two volleys of mail. Interrupt a heal.'),
  move(3, 'Recall', 19, .39, .32, [
    grab(beam(.57, 2.4, 0, 20, 0, .72, 11)),
  ], 'Reel them in by the tie. A guard can’t stop it.'),

  // Hold. Each slot starts as the quick tell, then changes intent.
  move(4, 'Spin-Off', 30, .65, .65, [
    disc(.89, 5.5, 18, 1.25, .26),
    disc(1.54, 7.5, 30, 3, .38),
  ], 'Spin twice. One roll won’t save them.'),
  move(5, 'Golden Parachute', 34, .8, 0, [
    spots(1.22, 3.55, [[0,0]], 36, 3.1, .25, .33),
    spots(1.56, 2.04, [[3.5,0], [-3.5,0], [1.75,3.03], [-1.75,3.03], [1.75,-3.03], [-1.75,-3.03]], 20, 2, .31, .67),
  ], 'Drop a safe on them. Its coins hit all around it.'),
  move(6, 'Layoff Wave', 35, .75, 0, [
    arc(1, 19, 27, 13, .7, .16),
    { ...arc(1.41, 19, 48, 14, 1, .18), inner: 3.8 },
    { ...arc(1.83, 19, 75, 19, 2.5, .28), inner: 3 },
  ], 'Three waves, each one wider. Up close only the first hits.'),
  move(7, 'Hostile Takeover', 29, .68, .88, [
    grab(arc(1.06, 8, 120, 41, 0, .94)),
  ], 'A slow grab with a wide reach. A guard can’t stop it.'),

  // The Cloud • forked timing and negative space.
  move(8, 'Asset Split', 16, .39, 1.3, [
    arc(.45, 8, 150, 16, .6, .14),
    arc(.81, 8, 150, 19, 2.3, .3),
  ], 'Cut twice. The second cut catches a roll.'),
  move(9, 'Liquidate', 26, .58, 0, [
    disc(.76, 9, 28, 3.3, .24),
    disc(1.04, 12, 26, 3.2, .38, 3.5),
  ], 'Burst around you, then a ring of pillars farther out.'),
  move(10, 'Light Audit', 19, .52, 0, [
    beam(.56, 4.4, 0, 32, 3, .32),
  ], 'Fire a beam through a retreat or heal.'),
  move(11, 'Data Mining', 22, .43, .12, [
    grab(arc(.58, 16, 70, 30, 0, .8)),
  ], 'Lightning drags them to you. Follow with a split.'),
  move(12, 'Halo Effect', 32, .55, .36, [
    disc(.86, 6, 17, 1.35, .22),
    disc(1.22, 11, 21, 1.4, .18, 4),
    disc(1.58, 7, 27, 3, .32),
  ], 'Blade halos cut close, wide, then close again.'),
  move(13, 'Final Notice', 35, .74, 0, [
    spots(1.14, 2.85, [[0,0]], 15, .85, .16, .28),
    spots(1.77, 2.85, [[0,0]], 17, .85, .16, .28),
    spots(2.07, 4.2, [[0,0]], 26, 3.6, .39, .28),
  ], 'Drop three pens from orbit. The last two hit fast.'),
  move(14, 'Death by Slides', 33, .69, 0, [
    beam(.97, 4, 24, 13, .5, .14),
    beam(1.23, 4, 0, 14, .5, .14),
    beam(1.49, 4, -24, 13, .5, .14),
    beam(1.98, 5.5, 0, 22, 2.8, .33),
  ], 'Sweep the field with beams. The last one hits dead ahead.'),
  move(15, 'Static Cling', 32, .71, 0, [
    grab(disc(1.08, 12, 20, 0, .46)),
    disc(1.65, 5.5, 37, 4, .4),
  ], 'Pull them in from all around you, then blow up.'),
];

// A grounded order of operations. Land one, then commit to the next slot
// before the opening closes. Taps, holds and both forms use the same cycle.
export const combos = [
  { from:0, to:1, name:'Rubber Stamp', tip:'Sweep them to the edge of your slam.' },
  { from:1, to:2, name:'Press Release', tip:'Follow the shockwave with a volley.' },
  { from:2, to:3, name:'Return to Office', tip:'Catch them as they leave the blast.' },
  { from:3, to:0, name:'Exit Interview', tip:'Reel them into a point-blank sweep.' },
];
