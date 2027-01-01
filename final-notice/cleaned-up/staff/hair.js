import * as THREE from 'three';
import { surface } from './face.js';

// Local sculpting dimensions are in mm, with the chin at the origin.
// Each hairstyle is built once as a single indexed, vertex-shaded mesh.
// The moving hair has its own pivot and vertex buffer.
const { sin, cos, PI, min, max, abs } = Math;
const TAU = PI * 2;
const V = THREE.Vector3;
const UP = [0, 1, 0];
const FRONT = [0, 0, -1];
const BACK = [0, 0, 1];
const GOLD = new THREE.Color(0xe7ac4d);
const BRASS = new THREE.Color(0xffdb97);
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => a.clone().lerp(b, t);
const tone = (a, t) => a.clone().multiplyScalar(t);
const fade = (n) => max(0, min(1, n));

function pathAt(points, t) {
  const u = fade(t) * (points.length - 1);
  const i = Math.floor(u);
  const f = u - i;
  const a = points[max(0, i - 1)], b = points[i];
  const c = points[min(i + 1, points.length - 1)];
  const d = points[min(i + 2, points.length - 1)];
  return b.map((v, k) => v + .5 * f * (
    (c[k] - a[k]) + f * (
      (2 * a[k] - 5 * v + 4 * c[k] - d[k]) +
      f * (3 * (v - c[k]) + d[k] - a[k])
    )
  ));
}

function skin(p, y, angle, pad = 0) {
  const [x, , z] = surface(p, min(.282, max(0, y * .001)), angle);
  return [1000 * x + pad * sin(angle), y, 1000 * z - pad * cos(angle)];
}

class Coiffure {
  constructor(p, offset = [0, 0, 0]) {
    this.profile = p;
    this.base = new THREE.Color(p.hair);
    this.offset = offset;
    this.pos = [];
    this.colors = [];
    this.index = [];
  }

  vert(x, y, z, c, light = 1) {
    this.pos.push(.001 * (x - this.offset[0]), .001 * (y - this.offset[1]), .001 * (z - this.offset[2]));
    this.colors.push(c.r * light, c.g * light, c.b * light);
  }

  stitch(n, flipped = false, close = true) {
    const base = this.pos.length / 3 - n * 2;
    for (let i = 0; i < (close ? n : n - 1); ++i) {
      const a = base + i, b = base + (i + 1) % n;
      if (flipped) this.index.push(a, a + n, b, b, a + n, b + n);
      else this.index.push(a, b, a + n, b, b + n, a + n);
    }
  }

  attach(parent, metal = false) {
    if (!this.index.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: metal ? .30 : .55, metalness: metal ? .65 : 0
    }));
    mesh.name = metal ? 'Hair jewelry' : 'Hair';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // The width follows a transported frame, so swept-back locks can curl at
  // the tips without twisting. Each knot specifies [x,y,z,width,depth].
  lock(knots, axis = UP, c = this.base, steps = 8, sides = 8, tip = c) {
    let normal = new V(...axis);
    const points = [];
    for (let j = 0; j <= steps; j++) points.push(pathAt(knots, j / steps));
    for (let j = 0; j <= steps; j++) {
      const [x, y, z, w, h] = points[j];
      const a = points[max(0, j - 1)], b = points[min(steps, j + 1)];
      const axis = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (abs(normal.dot(axis)) > .999) normal.set(abs(axis.x) > .5 ? 0 : 1, abs(axis.x) > .5 ? 1 : 0, 0);
      const width = normal.cross(axis).normalize();
      normal = new V().crossVectors(axis, width);
      const t = j / steps;
      const rgb = blend(c, tip, fade((t - .23) / .72));
      for (let i = 0; i < sides; i++) {
        const theta = TAU * i / sides;
        const u = cos(theta) * max(.25, w);
        const v = sin(theta) * max(.25, h ?? w);
        const gleam = .74 + .36 * sin(theta) + .12 * cos(theta * 3);
        this.vert(
          x + u * width.x + v * normal.x,
          y + u * width.y + v * normal.y,
          z + u * width.z + v * normal.z,
          rgb, gleam * (.77 + .28 * sin(t * PI))
        );
      }
      if (j) this.stitch(sides);
    }
  }

  orb(x, y, z, w, h, d, c = this.base, slices = 10, rows = 6) {
    for (let j = 0; j <= rows; j++) {
      const a = PI * (j / rows - .5);
      for (let i = 0; i < slices; i++) {
        const b = TAU * i / slices;
        this.vert(x + w * cos(a) * sin(b), y + h * sin(a), z - d * cos(a) * cos(b), c, .92 + .24 * sin(a));
      }
      if (j) this.stitch(slices, true);
    }
  }

  // An unbroken inner shell follows each staff member's scalp. Hairline
  // entries run from brow to nape in 15° increments on either side.
  cap(line, pad = 13, lift = 23) {
    const slices = 32, rows = 9;
    for (let j = -1; j <= rows; j++) {
      const t = max(0, j / rows);
      for (let i = 0; i < slices; i++) {
        const angle = i * TAU / slices;
        const u = min(i, slices - i) * (line.length - 1) * 2 / slices;
        const low = mix(line[Math.floor(u)], line[Math.ceil(u)], u % 1);
        const y = mix(low, 283, sin(t * PI * .5));
        const bulge = (j < 0 ? -9 : pad * (.42 + .58 * sin(t * PI))) * cos(t * PI * .5);
        let [x, , z] = skin(this.profile, y, angle, bulge);
        if (j === rows) { x = 0; z = 1; }
        this.vert(x, y + t * lift + (j < 0 ? 4 : 0), z, this.base,
          (.51 + .44 * t) * (.91 + .11 * sin(9 * angle + t)));
      }
      if (j > -1) this.stitch(slices, true);
    }
  }
}

// The fixed roots and moving lengths are in separate batches. A hinge is
// driven by two damped angular springs, the second lagging behind the first.
function hinge(r, p, name, xyz) {
  const g = new THREE.Group();
  g.position.fromArray(xyz).multiplyScalar(.001);
  g.userData.dynamic = true;
  g.name = name;
  r.head.add(g);
  const hair = new Coiffure(p, xyz);
  r.hairMotion = { g, pivot: new V(), v: new V(), tip: new V(), w: new V() };
  return { g, hair };
}

// Exact solution for a constant target over dt. The two time scales let
// the tail settle without a visible snap when a dash ends, even at 30 Hz.
function spring(pos, vel, x, y, z, dt, omega, reset) {
  if (reset) {
    pos.set(x, y, z);
    vel.setScalar(0);
    return;
  }
  const a = .6 * omega, b = .8 * omega;
  const decay = Math.exp(-a * dt);
  const s = sin(b * dt) * decay / b, c = cos(b * dt) * decay;
  const dx = pos.x - x, dy = pos.y - y, dz = pos.z - z;
  pos.set(x + (c + a*s) * dx + s * vel.x,
          y + (c + a*s) * dy + s * vel.y,
          z + (c + a*s) * dz + s * vel.z);
  vel.multiplyScalar(c - a*s);
  vel.x -= omega * omega * s * dx;
  vel.y -= omega * omega * s * dy;
  vel.z -= omega * omega * s * dz;
}

function bindMotion(m) {
  const geometry = m.g.children[0].geometry;
  m.vertices = geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  m.rest = m.vertices.array.slice();
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += .16;
}

// Keep the ribbon and pins fixed. The displacement of the loose hair grows
// with the length below the pivot. Only the short lengths need floor contact.
function bend(m, id) {
  const g = m.g, tail = id === 6, bob = id === 2 || id === 4;
  g.updateWorldMatrix(true, false);
  const matrix = g.matrixWorld.elements;
  const a = matrix[1], b = matrix[5], c = matrix[9], d = matrix[13];
  const norm = 1 / (a*a + b*b + c*c);
  const flat = d > .6;
  if (!bob && !tail && flat && !m.contact) return;
  m.contact = !flat;
  const dx = m.tip.z, dz = -m.tip.x;
  const src = m.rest, dest = m.vertices.array;
  for (let i = 0; i < src.length; i += 3) {
    let x = src[i], y = src[i+1], z = src[i+2];
    if (tail) {
      const h = max(0, -.09 - y);
      const u = h * min(1,h * 4.2);
      x += dx * u;
      z += dz * u;
      y += (dx*dx + dz*dz) * u * .5;
    } else if (bob) {
      const h = max(0, -y);
      const w = min(1,h * 5.5);
      x += dx * h * w;
      z += dz * h * w;
    }
    if (!flat) {
      // Project in world space, even during the last reversed half of a roll.
      const correction = max(0, .009 - (a*x + b*y + c*z + d)) * norm;
      x += correction * a;
      y += correction * b;
      z += correction * c;
    }
    dest[i] = x;
    dest[i+1] = y;
    dest[i+2] = z;
  }
  m.vertices.needsUpdate = true;
}

export function animate(r, p, f) {
  const m = r.hairMotion;
  if (!m) return;
  const {time = 0, action, u = 0, speed = 0, enemy = {}, state = {}} = f;
  const dt = min(.08, max(0, f.dt ?? 1/60));
  const reset = f.fresh || m.last === undefined || time < m.last || time - m.last > .25;
  m.last = time;
  const run = fade(speed / 6);
  const yaw = enemy.yaw || 0;
  const side = ((enemy.vx||0) * cos(yaw) - (enemy.vz||0) * sin(yaw)) / max(6, speed);
  const forward = -((enemy.vx||0) * sin(yaw) + (enemy.vz||0) * cos(yaw)) / max(6, speed);
  const impact = action === 'stun' ? sin(PI * u) : 0;
  const roll = action === 'roll' ? sin(PI * u) : 0;
  const fall = action === 'dead' ? fade((f.t-.14) * 2.3) : 0;
  const burst = action === 'react' ? fade((u - .37) * 8) * fade((1 - u) * 3) : 0;
  const gust = (state.phase === 2 && state.mode === 'fight' ? .15 : 0) + burst;
  const stride = TAU * (r.motion?.phase ?? time * 2.5);
  const turn = r.motion?.bank || 0;
  const wind = .5 + .18 * sin(time * 19.1) + .12 * sin(time * 12.5);
  const drag = min(.84, .10 * run + .39 * max(forward,0) + .44 * roll + gust * wind);
  const flick = sin(stride*2) * .12 * run + .04 * sin(time * 2.3);
  const x = min(.07, -.32 * fall - .25 * impact - drag + flick);
  const z = .047 * sin(time * 3.1) - .43 * side - .031 * turn +
            .11 * sin(stride) * run + gust * .26 * sin(time * 8.6) + .36 * impact - .56 * fall;
  const y = -.022 * turn + .19 * sin(time * 9) * roll + .13 * impact;
  const tail = p.id === 6, bun = p.id === 0;
  const scale = tail ? .68 : bun ? -.26 : .22;
  spring(m.pivot, m.v, scale * x, y * scale, scale * z, dt, tail ? 24 : 31, reset);
  if (bun || tail) m.g.rotation.set(m.pivot.x, m.pivot.y, m.pivot.z);
  spring(m.tip, m.w, m.pivot.x * .76, 0, m.pivot.z * .83, dt, tail ? 15 : 24, reset);
  bend(m, p.id);
}

export function build(r, p) {
  const h = new Coiffure(p);
  const gold = new Coiffure(p);
  const sculpt = cuts[p.id];
  if (sculpt) sculpt(h, r, gold);
  else h.cap(STANDARD);
  h.attach(r.head);
  gold.attach(r.head, true);
  if (r.hairMotion) bindMotion(r.hairMotion);
}

// At the temples and occiput, combed locks sweep in toward the crown.
// Dark overhanging sections define the hairline at portrait scale.
const STANDARD = [214, 220, 216, 196, 170, 124, 145, 136, 89, 68, 59, 56, 53];
function gathered(h, fall = 0) {
  for (const d of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = d * (1.08 + .316 * i);
      const base = [171, 142, 146, 118, 81, 69, 54][i];
      const v = fade((i - 2) / 4);
      const start = skin(h.profile, base, a, 1);
      const mid = skin(h.profile, (base + 232) / 2, a + .1 * d, 11);
      const end = skin(h.profile, 235 - 32 * v, a + .2 * d, 13);
      h.lock([
        [...start, 4, 1], [...mid, 27, 10], [...end, 30, 15],
        [d * (53 - 41 * v), 272 - 38 * v - fall, 66 + 48 * v, 23, 14],
        [d * 6, 284 - fall, 84, 1, 1]
      ], [sin(a), .15, -cos(a)], tone(h.base, 1 + .11 * sin(14 * a)), 8, 6);
    }
    h.lock([[d * 104, 192, -56, 7, 8], [d * 110, 151, -48, 15, 9],
      [d * 111, 115, -33, 2, 1]], [d, 0, 0], h.base, 5, 6);
    h.lock([[d * 88, 180, -73, 5, 3], [d * 104, 206, -71, 27, 18],
      [d * 111, 229, -23, 31, 18], [d * 86, 258, 46, 22, 15],
      [d * 55, 269 - fall, 89, 4, 2]], [d, 0, -.5], tone(h.base, 1.16), 10, 7);
    h.lock([[d * 97, 187, -75, 1], [d * 114, 216, -74, 4],
      [d * 121, 238, -24, 4], [d * 100, 259, 36, 1]], [d, 0, 0], tone(h.base, 1.45), 7, 5);
  }
}

// Sweep small, overlapping wisps over the fade at the back.
function nape(h, c, n, length, curl = 0) {
  for (let i = -n; i <= n; i++) {
    const q = i / n;
    const edge = q * q;
    const lock = blend(h.base, c, .61 + .23 * sin(i * 5.1));
    h.lock([[q * 66, 256, 71 - edge * 24, 5, 4],
      [q * 81, 217, 118 - edge * 31, 25, 16],
      [q * 102, 147, 132 - edge * 54, 23, 19],
      [q * 92, 90 + edge * 33, 119 - edge * 46 + curl * .25, 20, 15],
      [q * 85 - 9, length + edge * 26 + 6 * sin(i), 101 - edge * 30 + curl, 1, 1]],
      BACK, lock, 8, 7, c);
  }
}

const cuts = {};

// Pip • an unruly bun held up by a spare pencil and a bright elastic.
cuts[0] = function pip(h, r) {
  const chocolate = h.base;
  const auburn = new THREE.Color(0x854635);
  const cyan = new THREE.Color(h.profile.color);
  h.cap(STANDARD, 13, 16);
  gathered(h);
  for (let i = 0; i < 8; i++) {
    const x = i - 3.5;
    const q = abs(x);
    h.lock([[x * 10, 276, 26, 7, 3], [x * 23, 296 - q * 7, -42, 29, 22],
      [x * 28, 253 - q * 8, -105 + q * 9, 26, 23],
      [x * 30 - 10, 209 - q * 5 + 7 * sin(4 * i), -140 + 3 * x * x, 17, 10],
      [x * 30 - 21, 182 - q * 5 + 12 * sin(2 * i), -145 + 4 * x * x, 1, 1]],
      UP, tone(chocolate, i % 2 ? 1.31 : 1.04), 9, 8, blend(chocolate, auburn, .25));
  }
  for (const d of [-1, 1]) {
    h.lock([[d * 86, 224, -53, 4, 7], [d * 119, 178, -65, 18, 15],
      [d * 123, 137, -66, 13, 10], [d * 132, 100, -45, 8, 7],
      [d * 120, 69 + d * 10, -54, 1, 1]], [d, 0, -.2], blend(chocolate, auburn, .13), 9, 7);
  }
  const { g, hair: bun } = hinge(r, h.profile, 'Pencil bun', [0, 281, 58]);
  bun.orb(0, 284, 64, 61, 26, 55, cyan);
  bun.orb(-5, 337, 89, 78, 65, 70, chocolate);
  for (let i = 0; i < 9; i++) {
    const a = i * TAU / 9;
    bun.lock([
      [50 * sin(a), 293, 71 - 40 * cos(a), 11, 6],
      [69 * sin(a + .3), 321, 90 - 62 * cos(a + .3), 31, 20],
      [61 * sin(a + .7) - 6, 367 + 9 * sin(i * 2), 90 - 52 * cos(a + .7), 38, 25],
      [26 * sin(a + 1.1), 390, 84 - 30 * cos(a + 1.1), 18, 17],
      [8, 379, 89, 2, 1]
    ], [sin(a), 0, -cos(a)], blend(chocolate, auburn, i % 2 ? .06 : .21), 8, 7);
  }
  bun.lock([[-63, 369, 81, 4], [-112, 341, 56, 6], [-129, 344, 29, 3], [-140, 357, 22, 1]], FRONT, auburn, 7, 5);
  bun.lock([[37, 350, 77, 2], [60, 392, 63, 6], [51, 415, 39, 2], [37, 420, 39, .2]], FRONT, auburn, 7, 5);
  bun.lock([[-107, 286, 76, 6.3], [111, 368, 59, 6.3]], FRONT, GOLD, 2, 6);
  bun.lock([[-128, 278, 78, .3], [-107, 286, 76, 6.3]], FRONT, BRASS, 2, 6);
  bun.lock([[-131, 277, 78, .2], [-122, 280, 77, 2.5]], FRONT, chocolate, 2, 6);
  bun.lock([[99, 364, 60, 7.1], [110, 368, 59, 7.1]], FRONT, BRASS, 2, 8);
  bun.orb(112, 369, 59, 8, 7.5, 7.5, cyan, 8, 5);
  bun.attach(g);
};

// Dex • slicked-back streaks of honey blond, with smooth lacquered ridges.
cuts[1] = function dex(h) {
  h.cap([214, 220, 219, 209, 168, 118, 149, 138, 96, 71, 64, 62, 60], 12, 23);
  const wheat = new THREE.Color(0xfbc475);
  for (let i = -5; i <= 5; i++) {
    const a = i * .198, q = abs(i / 5);
    const y = 211 + 11 * sin(3.6 * q) - 22 * q ** 4;
    const start = skin(h.profile, y, a, 1);
    const x = i * 21;
    const tint = blend(h.base, wheat, .18 + .14 * sin(i * 4 + 1));
    h.lock([[...start, 5, 2], [x - 10, y + 24, start[2] - 6, 20, 18],
      [x - 14, 300 - 53 * q * q + 4 * sin(i), -48, 25, 29],
      [x - 8, 301 - 42 * q * q, 39, 25, 22],
      [x, 241 - 35 * q, 105 - 34 * q * q, 24, 22],
      [x * .9, 149, 129 - 55 * q * q, 20, 12],
      [x * .64 + 10, 77 + 14 * q, 107 - 28 * q, 3, 3]], FRONT, tint, 15, 8, h.base);
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      h.lock([[d * (93 - i * 4), 155 + i * 21, -70, 3, 3],
        [d * (115 - i * 3), 179 + i * 21, -47, 19, 13],
        [d * (117 - i * 4), 169 + i * 18, 24, 20, 13],
        [d * (104 - i * 4), 124 + 16 * i, 72, 17, 12],
        [d * 73, 85 + 14 * i, 95, 3, 1]], [d, 0, 0], blend(h.base, wheat, .05 * i), 8, 7);
    }
    h.lock([[d * 104, 199, -49, 21, 6], [d * 115, 158, -39, 16, 9],
      [d * 109, 109, -33, 4, 2]], [d, 0, 0], h.base, 6, 6);
  }
  nape(h, h.base, 4, 65);
};

// Smooth cut glass silhouette from the part to the ends, even when
// seen from underneath during a dodge. Vera wears a longer, angular cut.
function bob(base, r, long) {
  const {g, hair:h} = hinge(r, base.profile, 'Swing cut', [0, 158, 0]);
  base.cap(STANDARD, 20, 24);
  const ink = h.base;
  const sheen = new THREE.Color(long ? 0x5d435a : 0x753eaa);
  const shape = (a, inset) => {
    const s = sin(a), c = -cos(a);
    const l = long ? -35 - 51 * abs(s) + 21 * c : 22 - 48 * s + 23 * c;
    const dx = long ? 0 : -24;
    return [
      [dx + 8 * s, 289, 12 * c],
      [dx + 75 * s, 273, 95 * c],
      [122 * s, 234, 135 * c],
      [137 * s, 163, 147 * c],
      [145 * s, mix(160, l, .65), 151 * c + (long ? 5 : 18)],
      [(long ? 151 : 133) * s, l + 14, 134 * c + (long ? 6 : 12)],
      [(long ? 154 : 128) * s, l, 135 * c + (long ? 3 : 10)]
    ].map(([x,y,z])=>[x - s * inset, y, z - c * inset]);
  };
  const slices = 40;
  const start = long ? .84 : .89;
  for (let j = 0; j <= 10; j++) {
    for (let i = 0; i <= slices; i++) {
      const a = start + (TAU - 2 * start) * i / slices;
      const inset = j <= 6 ? 0 : j === 7 ? 13 : 22;
      const [x,y,z] = shape(a, inset)[j <= 6 ? j : 13 - j];
      const shimmer = .05 * (.75 + cos(a * 11) + .4 * cos(a * 17));
      h.vert(x,y,z, blend(ink, sheen, max(0, shimmer)), j > 6 ? .58 : .95 + .31 * sin(j));
    }
    if (j) h.stitch(slices + 1, false, false);
  }
  for (let i = 0; i < 21; i++) {
    const a = start + (TAU - 2 * start) * i / 20;
    const points = shape(a, i % 3 ? 0 : -3);
    h.lock(points.map(([x,y,z],j) => [x,y - (j === 6 ? 8 * sin(i) : 0),z,
        [3,16,26,26,25,17,1][j], [1,16,14,12,9,6,1][j]]),
      UP, blend(ink, sheen, .08 + .062 * cos(14 * i)), 10, 7);
  }
  h.attach(g);
}

cuts[2] = function iris(h, r, gold) {
  bob(h, r, false);
  const magenta = new THREE.Color(0xfb4296);
  const pink = new THREE.Color(h.profile.color);
  for (let j = 0; j < 6; j++) {
    const pinkLock = j === 1 || j === 2;
    const stripe = pinkLock ? 1 : 0;
    h.lock([[-49 + j * 8, 273, -56 + j * 15, 6, 4],
      [2 + j * 12, 271 + 3 * j, -100 + j * 12, 22, 19],
      [48 + j * 12, 219 + 4 * j, -129 + 10 * j, 23, 19],
      [84 + 9 * j, 162 + 4 * j, -124 + 8 * j, 24, 13],
      [103 + 10 * j, 107 - 9 * j, -105 + 12 * j - stripe * 12, 16, 9],
      [108 + 5 * j, 50 - j * 15, -88 + j * 8 - stripe * 9, .5, 1]],
      UP, pinkLock ? magenta : h.base, 11, 8, pinkLock ? pink : blend(h.base, magenta, .08));
  }
  h.lock([[-48,285,-29,10,4],[-89,253,-82,31,23],[-109,190,-97,30,15],
    [-115,128,-99,19,15],[-122,64,-78,2,1]], UP, tone(h.base, 1.4), 10, 8);
  h.lock([[-36,285,-35,7,3],[-24,255,-115,34,18],[16,222,-129,33,23],
    [71,175,-145,14,8],[95,132,-126,1,1]], UP, tone(h.base, 1.18), 9, 8);
  for (let i=0;i<2;i++) {
    gold.lock([[-87,201-i*13,-121,2],[-108,189-i*12,-122,3],[-131,173-i*12,-98,2]], FRONT, BRASS, 5, 6);
  }
};

cuts[4] = function vera(h, r, gold) {
  bob(h, r, true);
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      h.lock([[0,272,-55+33*i,4,1],[d*39,257+12*i,-106+19*i,35,20],
        [d*(92+12*i),207+14*i,-108+i*16,26,21],
        [d*(113+12*i),131,-93+18*i,22,16],
        [d*(121+13*i),14,-88+17*i,23,10],
        [d*(126+10*i),-96+13*i,-77+10*i,1,1]],
        UP, tone(h.base,1.35-.16*i), 12, 8);
    }
  }
  for (let i = 0; i < 3; i++) {
    gold.lock([[105 + 4*i,177-i*9,-117+3*i,1],[125,191-i*12,-101,3],[140,194-i*14,-63,1]],
        FRONT, BRASS, 5, 6);
  }
};

// The open inner contour tracks the lips and the outer contour follows
// each individual jaw. A smaller angle produces the founder's goatee.
function beard(h, goatee = false) {
  const hair = h.base;
  const sections = goatee ? 17 : 36;
  for (let j = 0; j < 7; j++) {
    for (let i = 0; i <= sections; i++) {
      const u = i * 2 / sections - 1;
      const a = (goatee ? .67 : 1.52) * u;
      const f = abs(u);
      const upper = goatee ? 37 + 5 * cos(6 * f) - 13 * f : 34 + 79 * f ** 2.45 + 6 * cos(8 * f);
      const lower = goatee ? -21 + 34 * f * f : -14 + 81 * f ** 2;
      const y = [upper-4, upper, mix(upper, lower, .32), mix(upper, lower, .68), lower+4, lower, lower+12][j];
      const pad = [-4,3,10,14,11,5,-6][j] * (1 - .5 * f);
      let [x,,z] = skin(h.profile, max(y, goatee ? 11 : 18), a, pad);
      if (j >= 4) z += [2, 18, 45][j-4];
      h.vert(x,y,z,hair,(.89+.17*cos(i*3))*(j===1?1:j===6?.45:.91));
    }
    if (j) h.stitch(sections+1, false, false);
  }
  if (!goatee) {
    for (const d of [-1, 1]) {
      h.lock([[0,73,-137,2,1],[d*17,71,-142,9,7],[d*39,65,-135,9,6],
        [d*49,52,-126,8,5],[d*52,31,-119,5,3]], FRONT,hair,8,7);
      h.lock([[d*112,156,-36,13,6],[d*112,109,-30,15,7],[d*102,74,-41,12,8],
        [d*80,40,-61,3,1]], [d,0,0],hair,7,7);
    }
  }
}

cuts[3] = function omar(h) {
  h.cap([209,214,213,205,181,129,146,129,96,67,61,60,59], 14, 27);
  // Irregular rows of closely cropped curls. Warmer edges turn up where
  // grazing light strikes the temples.
  const rows = [[193, 21, 23], [219, 18, 28], [245, 15, 34], [269, 10, 36], [278, 4, 37]];
  for (const [y, count, size] of rows) {
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count + y * 1.1;
      const t = sin(a * 13 + y);
      if (y < 200 && cos(a) > .45) continue;
      const [x,,z] = skin(h.profile, min(y,277), a, 7);
      const s = size + 3 * t;
      const tint = blend(h.base, new THREE.Color(0x714639), .045 + .04 * cos(y*i));
      h.orb(x, y + t * 5, z, s, s, s, tint, 7, 5);
    }
  }
  beard(h);
};

// Cal • high temples, crisp part, narrow ridges tucked behind the ears.
cuts[5] = function cal(h) {
  const copper = new THREE.Color(0xc56630);
  h.cap([231,237,245,225,182,131,147,135,91,71,65,62,62],11,15);
  nape(h, h.base, 5, 64);
  for (let i = -3; i <= 3; i++) {
    const x = i * 22;
    h.lock([[x-16,264,10,8,2],[x-12,284-i*i*2,54,24,15],[x,242-i*i*2,104-2*i*i,21,15],
      [x+14,194,136-i*i*3,18,12],[x+11,153,141-i*i*4,2,1]],
      UP, blend(h.base, copper, .31 + .1*cos(i)), 8, 7, h.base);
  }
  for (const d of [-1, 1]) {
    for (let i=0; i<5; i++) {
      h.lock([[d*(102-i*5),151+22*i,-65+4*i,5,2],[d*(117-4*i),163+i*20,-37,19,13],
        [d*(116-5*i),168+i*18,18,22,15],[d*(97-6*i),127+i*23,88,24,11],
        [d*(63-3*i),90+i*14,113,26,14],[d*15,61+i*9,119,1,1]], [d,0,0],
        blend(h.base,copper,.12*i),9,7);
    }
    h.lock([[d*110,199,-41,7,3],[d*112,153,-42,13,9],[d*111,115,-31,8,5]],
      [d,0,0], h.base,6,6, new THREE.Color(0xa15d44));
  }
  for (let i=0; i<6; i++) {
    h.lock([[-66,245+3*i,-58+19*i,6,3],[-34,251+7*i,-102+27*i,18,17],
      [32,262+6*i,-96+24*i,25,16],[76,251+3*i,-50+24*i,22,14],
      [91-4*i,216,39+12*i,18,12],[59,162,99,3,1]],
      UP,blend(h.base,copper,.37+.25*sin(i*3)),10,8,h.base);
  }
  h.lock([[-64,248,-59,4,1],[-73,239,-82,20,12],[-104,196,-38,20,10],
    [-108,180,-14,14,8],[-102,139,46,1,1]],[-1,.5,0],blend(h.base,copper,.23),9,8);
};

// Mae • the cuff and the long tail pivot together during sprint and roll.
cuts[6] = function mae(h, r, gold) {
  const red = new THREE.Color(0xac203e);
  h.cap([212,220,217,193,176,130,146,140,83,63,55,51,49],12,14);
  gathered(h, 27);
  for (let i=-4;i<=4;i++) {
    const a=i*.218;
    const start = skin(h.profile,216-i*i*1.2,a,0);
    h.lock([[...start,4,2],[24*i,242-i*i*2,-102+2*i*i,22,14],
      [22*i,296-i*i*2.6,-32,27,16],[16*i,284-i*i*1.7,62,25,15],
      [i*7,257,116,3,1]], FRONT,blend(h.base,red,.07+.04*cos(i*4)),9,7);
  }
  for (const d of [-1, 1]) {
    h.lock([[d*94,196,-67,7,5],[d*117,152,-72,10,8],[d*120,87,-66,6,5],
      [d*109,18,-77,1,1]], [d,0,0], blend(h.base,red,.25),8,6);
  }
  gold.lock([[0,241,87,36],[0,246,107,55],[0,256,139,54],[0,263,153,49]], UP,GOLD,7,12);
  gold.lock([[0,240,102,51],[0,243,111,60],[0,247,115,55]], UP,BRASS,4,12);
  const { g, hair: tail } = hinge(r,h.profile,'High ponytail',[0,256,141]);
  for (let i=0;i<10;i++) {
    const a=i*TAU/10;
    const x=sin(a), y=cos(a);
    tail.lock([[31*x,258+28*y,135,13,12],[50*x,299+44*y,191,24,20],
      [61*x,266+48*y,262,30,24],[62*x,135,262+52*y,28,23],
      [53*x+25,4,233+36*y,19,17],[35*x+9,-62-i*7,257+23*y,12,8],
      [21*x-12,-138-i*6,304+15*y,1,1]],
      [x,y,0],blend(h.base,red,.08+.08*sin(i*2)),13,7,blend(h.base,red,i%3?.25:.64));
  }
  tail.attach(g);
};

// Noel • crown of silver, slate lowlights, squared goatee.
cuts[7] = function noel(h) {
  const silver = h.base;
  const salt = new THREE.Color(0xfff7ec);
  const pepper = new THREE.Color(0x5c5260);
  h.base = blend(silver,pepper,.47);
  h.cap([211,219,231,224,174,132,146,138,90,70,67,63,61],16,16);
  nape(h, silver, 5, 48, 34);
  for (const d of [-1,1]) {
    for (let i=0;i<5;i++) {
      h.lock([[d*(91-5*i),152+18*i,-72,4,3],[d*(111-3*i),175+19*i,-58+3*i,23,17],
        [d*(118-5*i),161+i*18,14,24,19],[d*(108-7*i),138+14*i,92,25,21],
        [d*(68-8*i),129+12*i,154,1,1]], [d,0,0],blend(pepper,silver,.32+.1*i),8,8,silver);
    }
    h.lock([[d*97,193,-69,4,1],[d*114,149,-48,16,7],[d*107,105,-44,7,4]], [d,0,0],silver,6,7);
    h.lock([[d*104,175,38,5,3],[d*104,102,64,22,14],[d*84,70,114,18,14],
      [d*60,49,143,2,1]], [d,0,0],blend(silver,pepper,.42),7,7,silver);
  }
  for (let i=-5; i<=5; i++) {
    const q=abs(i/5);
    const start = skin(h.profile, 208+21*sin(q*PI),i*.17,2);
    h.lock([[...start,5,2],[i*16+8,247+q*6,-115+33*q*q,18,17],
      [i*19+16,297-28*q*q,-60,25,22],[i*19,308-41*q*q,48,26,20],
      [i*16-10,271-36*q,118-16*q,24,18],[i*12-31,225-37*q,164,2,1]],
      FRONT,blend(silver,salt,.25+.21*sin(i*4)),11,8,blend(pepper,silver,.65));
  }
  h.base = silver;
  beard(h,true);
};
