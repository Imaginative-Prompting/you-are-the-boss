// GOLDEN PARACHUTE
// A vault under a silk canopy. The combination spins shut on commitment,
// the lines break, then the contents of the vault become the second hit.
const { PI, sin, cos, hypot, abs, min, max, exp } = Math
const TAU = 2 * PI
const sat = n => min(1, max(0, n))
const ease = n => n * n * (3 - 2 * n)
const smooth = (a, b, x) => ease(sat((x - a) / (b - a)))

const gold = 0xf8b343, bright = 0xffdf88, cream = 0xffefbe
const bronze = 0xaf6020, dark = 0x34202a, ink = 0x171224, wine = 0x6b2750

// Stationary hardware is baked into a single mesh. Keep the combination
// wheel, the canopy and the scattered coins separate for animation.
function cast(T) {
  const pos = [], normals = [], colors = [], indices = []
  const color = new T.Color(), tmp = new T.Vector3()
  function part(g, tint, x, y, z) {
    const p = g.attributes.position, n = g.attributes.normal
    const off = pos.length / 3
    color.setHex(tint)
    for (let i = 0; i < p.count; ++i) {
      pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z)
      normals.push(n.getX(i), n.getY(i), n.getZ(i))
      colors.push(color.r, color.g, color.b)
    }
    if (g.index) {
      for (let i = 0; i < g.index.count; ++i) indices.push(off + g.index.getX(i))
    } else {
      for (let i = 0; i < p.count; ++i) indices.push(off + i)
    }
    g.dispose()
  }
  function box(c, x, y, z, w, h, d, bevel = 0, twist = 0, turn = 0) {
    let g
    if (bevel) {
      const b = min(bevel, w / 2, h / 2, d / 2)
      g = new T.BoxGeometry(2, 2, 2, 3, 3, 3)
      const p = g.attributes.position, n = g.attributes.normal
      for (let i = 0; i < p.count; i++) {
        const sx = Math.sign(p.getX(i)), sy = Math.sign(p.getY(i)), sz = Math.sign(p.getZ(i))
        tmp.set(abs(p.getX(i)) > .9 ? sx : 0, abs(p.getY(i)) > .9 ? sy : 0, abs(p.getZ(i)) > .9 ? sz : 0).normalize()
        p.setXYZ(i, sx * (w * .5 - b) + b * tmp.x, sy * (h * .5 - b) + b * tmp.y, sz * (d * .5 - b) + b * tmp.z)
        n.setXYZ(i, tmp.x, tmp.y, tmp.z)
      }
    } else g = new T.BoxGeometry(w, h, d)
    if (twist) g.rotateZ(twist)
    if (turn) g.rotateY(turn)
    part(g, c, x, y, z)
  }
  function disk(c, x, y, z, r, depth, segments = 32, angle = PI / 2) {
    part(new T.CylinderGeometry(r, r, depth, segments).rotateX(angle), c, x, y, z)
  }
  function rim(c, x, y, z, r, d, seg = 40) {
    part(new T.TorusGeometry(r, d, 6, seg), c, x, y, z)
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    return g
  }
  return { part, box, disk, rim, finish }
}

function vault(T) {
  const { box, disk, rim, finish } = cast(T)
  // Deep gilt mouldings over a blackened steel carcass.
  box(gold, 0, 0, 0, 2.54, 2.04, 1.77, .13)
  box(dark, 0, 0, .87, 2.29, 1.88, .14, .064)
  box(bronze, 0, 0, .95, 2.21, 1.8, .14, .074)
  box(bright, 0, 0, 1.013, 2.12, 1.71, .085, .042)
  box(ink, 0, 0, 1.046, 2.03, 1.61, .082, .045)
  box(gold, 0, 0, 1.084, 1.91, 1.49, .033)
  box(wine, 0, 0, 1.092, 1.865, 1.45, .032)
  for (const s of [-1, 1]) {
    box(bronze, 0, s * .99, 0, 2.61, .105, 1.88, .035)
    box(bright, 0, s * 1.077, 0, 2.72, .115, 1.98, .045)
    box(gold, 0, s * 1.149, 0, 2.54, .065, 1.85, .03)
    box(dark, s * 1.26, 0, 0, .06, 1.83, 1.46)
    box(bronze, s * 1.293, 0, 0, .04, 1.72, 1.37)
    box(wine, s * 1.314, 0, 0, .02, 1.59, 1.26)
    box(gold, s * 1.336, 0, 0, .64, .64, .055, .025, PI / 4, PI / 2)
    box(ink, s * 1.365, 0, 0, .44, .44, .015, 0, PI / 4, PI / 2)
    for (let i = -1; i <= 1; ++i) {
      box(bright, s * 1.33, i * .15, 0, .042, .056, 1.22 - abs(i) * .16)
      box(gold, s * .72, i * .14, 1.108, .36 - abs(i) * .08, .065, .039)
    }
    for (const k of [-1, 1]) {
      // Pinned hinges, rope eyes and sunburst corners.
      disk(bright, s * 1.13, k * .527, .992, .114, .454, 10, 0)
      disk(bronze, s * 1.13, k * .527, .992, .119, .089, 10, 0)
      rim(bright, s * 1.064, 1.2, k * .635, .086, .028, 12)
      box(gold, s * .784, k * .562, 1.124, .147, .147, .066, .019, PI / 4)
      disk(cream, s * .784, k * .562, 1.16, .038, .03, 8)
      box(bright, s * 1.3, 0, k * .752, .109, 1.89, .119, .03)
      box(ink, s * .99, -.978, k * .624, .24, .475, .26, .031)
    }
  }
  // Brass stepped plinth carrying the numbered dial.
  disk(ink, 0, 0, 1.137, .715, .08, 48)
  rim(bright, 0, 0, 1.18, .683, .049)
  disk(bronze, 0, 0, 1.19, .598, .078, 48)
  disk(ink, 0, 0, 1.23, .563, .064, 48)
  for (let i = 0; i < 40; i++) {
    const a = TAU * i / 40
    box(i % 5 ? gold : cream, -.511 * sin(a), .511 * cos(a), 1.262,
      i % 5 ? .019 : .039, i % 5 ? .055 : .103, .019, 0, a)
  }
  disk(gold, 0, 0, 1.256, .421, .069)
  disk(dark, 0, 0, 1.291, .366, .053)
  return finish()
}

function wheel(T) {
  const { box, disk, rim, finish } = cast(T)
  for (let i = 0; i < 6; ++i) {
    const a = i * PI / 3
    box(bright, -.254 * sin(a), .254 * cos(a), 0, .087, .448, .095, .027, a)
    disk(gold, -.43 * sin(a), .43 * cos(a), 0, .081, .135, 10)
    disk(cream, -.43 * sin(a), .43 * cos(a), .073, .048, .02, 10)
  }
  rim(gold, 0, 0, .01, .399, .042)
  disk(bronze, 0, 0, 0, .225, .154, 12)
  disk(bright, 0, 0, .077, .19, .059, 12)
  disk(wine, 0, 0, .109, .138, .037, 12)
  box(cream, 0, 0, .13, .141, .141, .025, .011, PI / 4)
  return finish()
}

// A scalloped silk canopy made of twelve radial gores. Ropes are part
// of this mesh so the whole canopy can break away from the vault.
function canopy(T) {
  const { part, finish } = cast(T)
  const panels = 12
  for (let i = 0; i < panels; ++i) {
    const a0 = TAU * i / panels
    function strip(from, to, tint, rows = 1) {
      const g = new T.PlaneGeometry(1, 1, 6, rows), p = g.attributes.position
      for (let j = 0; j < p.count; ++j) {
        const u = p.getX(j) + .5, v = from + (.5 - p.getY(j)) * (to - from)
        const puff = sin(PI * u), a = a0 + u * TAU / panels
        const radius = 2.41 * sin(.042 + v * 1.5) * (1 + .052 * puff)
        p.setXYZ(j, radius * cos(a), 2.19 + 1.02 * cos(.042 + v * 1.5) + .11 * puff * sin(v * PI * 1.4), radius * sin(a))
      }
      g.computeVertexNormals()
      part(g, tint, 0, 0, 0)
    }
    // A plum and ivory binding keeps the skirt visible against the sunset.
    strip(0, .887, i % 2 ? gold : cream, 7)
    strip(.887, .946, wine)
    strip(.946, .976, cream)
    strip(.976, 1, bronze)
    const end = new T.Vector3(2.41 * cos(a0), 2.22, 2.41 * sin(a0))
    const start = new T.Vector3(cos(a0) < -.001 ? -1.064 : 1.064, 1.2, sin(a0) < -.001 ? -.635 : .635)
    const rope = new T.CylinderGeometry(.011, .011, start.distanceTo(end), 4, 1, true)
    const normal = end.clone().sub(start).normalize()
    rope.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), normal))
    const mid = start.lerp(end, .5)
    part(rope, bright, mid.x, mid.y, mid.z)
  }
  return finish()
}

// Studio reflections on the metal keep the filigree readable even in shadow.
// This covers both the vault and the coin shower without a second light rig.
function bullion(T) {
  return new T.ShaderMaterial({
    vertexColors: true,
    uniforms: {
      heat: { value: 0 }, sweep: { value: -3 }, dissolve: { value: 0 },
      reveal: { value: 0 }, focusWorld: { value: new T.Vector3() }
    },
    vertexShader: `
      uniform vec3 focusWorld;
      varying vec3 albedo, vNormalEye, eye, p, focus;
      void main() {
        vec4 q = vec4(position, 1.);
        vec3 n = normal;
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
          n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * q;
        eye = -mv.xyz;
        focus = (viewMatrix * vec4(focusWorld, 1.)).xyz;
        p = q.xyz;
        albedo = color.rgb;
        vNormalEye = normalMatrix * n;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 albedo, vNormalEye, eye, p, focus;
      uniform float heat, sweep, reveal, dissolve;
      void main() {
        // The vault parts in fine gilt slits in front of the employee.
        // Use a view-space aperture so it works in each camera in the call.
        if(reveal > 0. && focus.z < 0.) {
          vec2 delta = eye.xy * focus.z / eye.z - focus.xy;
          float r = length(delta / vec2(.68,1.10));
          float gap = (1.-smoothstep(.64,1.5,r)) * reveal;
          float lines = fract((delta.y-.43*delta.x)*8.);
          if(lines < max(gap,dissolve)) discard;
        }
        vec3 n = normalize(vNormalEye);
        vec3 v = normalize(eye);
        vec3 r = reflect(-v,n);
        float fresnel = 1.0 - max(dot(n,v),0.);
        float h = r.y + r.x*.24;
        vec3 sky = mix(vec3(.42,.24,.17),vec3(1.3,1.25,1.48),smoothstep(-.32,.15,h));
        float key = 1.9 * pow(max(dot(r,normalize(vec3(-.5,.6,.5))),0.),18.);
        float band = 2.4 * exp(-29.*abs(h-.048)) + 1.5*exp(-46.*abs(h-.53));
        float edge = 1.21 * fresnel*fresnel;
        float gleam = 1.8 * exp(-8.*abs(p.x+.43*p.y-sweep));
        vec3 s = albedo * (sky+.18+key+band+gleam) + vec3(1.,.59,.19)*edge;
        s += heat*(vec3(1.,.42,.07)+albedo);
        gl_FragColor = vec4(s, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

function coin(T) {
  const { disk, box, finish } = cast(T)
  disk(gold, 0, 0, 0, 1, .25, 12)
  for (const s of [-1, 1]) {
    disk(bronze, 0, 0, s * .124, .803, .039, 10)
    box(bright, 0, 0, s * .141, .886, .886, .068, 0, PI / 4)
  }
  return finish()
}

function batch(T, root, geometry, material, capacity) {
  const mesh = new T.InstancedMesh(geometry, material, capacity)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  root.add(mesh)
  const xform = new T.Object3D(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3()
  return {
    mesh,
    reset() { mesh.count = 0 },
    place(x, y, z, size, a, b, c) {
      xform.position.set(x, y, z)
      xform.rotation.set(a, b, c)
      xform.scale.setScalar(size)
      xform.updateMatrix()
      mesh.setMatrixAt(mesh.count++, xform.matrix)
    },
    ray(x, y, z, dx, dy, dz, w) {
      xform.position.set(x, y, z)
      dir.set(dx, dy, dz)
      xform.scale.set(w, dir.length(), w)
      xform.quaternion.setFromUnitVectors(up, dir.normalize())
      xform.updateMatrix()
      mesh.setMatrixAt(mesh.count++, xform.matrix)
    },
    finish() {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
  }
}

// An incandescent pressure front over the precise contact area. Keep most
// energy in a decaying rim so neither the employee nor a safe lane is hidden.
function shock(T, root) {
  const material = new T.ShaderMaterial({
    transparent: true, blending: T.AdditiveBlending, depthWrite: false,
    uniforms: { age: { value: 0 } },
    vertexShader: `
      varying vec2 p, arena;
      void main() {
        p = position.xz;
        vec4 world = modelMatrix * instanceMatrix * vec4(position,1.);
        arena = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec2 p, arena;
      uniform float age;
      void main(){
        float r = length(p);
        float a = atan(p.y,p.x);
        float phase = 1. - pow(max(0.,1.-age*5.2), 3.);
        float grit = .5+.5*cos(24.*a+3.*sin(15.*a)+2.*cos(29.*a));
        float front = phase*.79+.18+.026*grit;
        float fade = (1.-smoothstep(.058,.31,age)) * (1.-smoothstep(14.92,15.6,length(arena)));
        float band = 2.6 * exp(-57.*abs(r-front));
        float inner = 1.15 * exp(-95.*abs(r-.76*front));
        float glow = max(0.,1.-r) * (.52+grit) * exp(-age*9.);
        float flash = 3.6 * exp(-age*33.-r*r*3.2);
        vec3 rgb = vec3(1.,.43,.055) * (band+glow+inner)
                 + vec3(1.,.84,.52) * flash;
        gl_FragColor = vec4(rgb, .73*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const wave = batch(T, root, new T.CircleGeometry(1, 56).rotateX(-PI/2), material, 7)
  wave.mesh.renderOrder = 2
  return wave
}

function flare(T, root) {
  const tint = new T.MeshBasicMaterial({
    color: new T.Color(4.2, 1.69, .36),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending
  })
  const rays = batch(T, root, new T.OctahedronGeometry(1).scale(1, .5, 1), tint, 384)
  rays.mesh.renderOrder = 3
  return rays
}

function blast(age, zone, wave, sparks, seed) {
  if (age < 0 || age > .36) return
  const { x, z, radius } = zone
  wave.mesh.material.uniforms.age.value = age
  wave.place(x, .067, z, radius, 0, 0, 0)
  const scale = radius / 3.55
  const count = seed === 0 ? 40 : 15
  for (let i = 0; i < count; ++i) {
    const a = TAU * (i / count + seed * .071) + .08 * cos(11 * i)
    const u = age / (.238 + .121 * sin(i * 4 + seed))
    if (u >= 1) continue
    const p = .2 + .74 * (1 - (1 - u) ** 2)
    const d = radius * p
    const y = (i % 3 ? .84 : 2.6) * (1 + .44 * cos(i * 13)) * scale
    const len = (.41 + 1.56 * (1 - u)) * scale
    sparks.ray(x + cos(a) * d, .14 + y * p, z + sin(a) * d,
      cos(a) * len, y * len / radius, sin(a) * len, (.092 - u * .086) * scale)
  }
}

// Six bouquets follow the tracked landing sites, even if the player is
// displaced during the swing. Gold coins scatter again on the delayed hit.
function payout(center, dst, n, u, age, coins, sparks) {
  const dx = dst.x - center.x, dz = dst.z - center.z
  const height = 1.05 + .33 * sin(n * 7)
  if (u >= 0 && u < 1) {
    const h = height * 4
    for (let j = 0; j < 4; ++j) {
      const t = sat(u - .035 * j)
      if (t <= 0) continue
      const sway = .067 * sin(t * PI) * (j ? sin(j * 6 + n) : 0)
      const y = .13 + (1 - t) * .57 + h * t * (1 - t) * (1 + .16 * j)
      coins.place(center.x + t * dx + dz * sway, y, center.z + t * dz - dx * sway,
        j ? .11 : .231, 11 * t + n * j, 7 * t + n, j + 12 * t)
    }
    for (let j = 0; j < 12; ++j) {
      const t = u - j * .031
      if (t <= 0) break
      const y = .13 + (1 - t) * .57 + h * t * (1 - t)
      sparks.ray(center.x + t * dx, y, center.z + t * dz,
        dx * .078, (h * (1 - 2 * t) - .57) * .078, dz * .078,
        .052 * (1 - j / 12))
    }
  }
  if (age < 0 || age > .74) return
  for (let i = 0; i < 9; ++i) {
    const k = i + n * 17, a = i * 2.39996 + n
    const t = age / (.57 + .149 * sin(4 * k))
    if (t >= 1) continue
    const d = (.58 + .455 * t + .24 * cos(k)) * dst.radius * t
    const y = (.95 + .74 * cos(k * 7)) * (1 - t) * (4 * t + .04)
    const size = (.084 + .05 * cos(k * 9)) * (1 - smooth(.67, 1, t))
    coins.place(dst.x + cos(a) * d, .08 + y, dst.z + sin(a) * d, size,
      14 * t + k, a - 17 * t, k + 9 * t)
  }
}

// Landing both beats pays twice. A fountain rises from only the occupied
// deposit, leaving the other exits unambiguous.
function bonus(zone, age, doubled, coins, sparks) {
  if (age < 0 || age > .76) return
  const count = doubled ? 24 : 12
  for (let i = 0; i < count; ++i) {
    const a = i * 2.39996
    const t = age / (.57 + .16 * cos(i * 3))
    if (t >= 1) continue
    const speed = .63 + .24 * sin(i * 17)
    const d = (.4 + 2.23 * t) * speed
    const x = zone.x + d * cos(a), z = zone.z + d * sin(a)
    const h = 1.43 + .52 * cos(i * 6.719) + (doubled ? 1 : 0)
    const y = .08 + (1 - t) * (.31 + 4 * h * t)
    const scale = (.104 + .028 * sin(i * 8)) * (1 - smooth(.7, 1, t))
    coins.place(x, y, z, scale, i + 18 * t, a + 11 * t, 13 * t)
    if (t < .42) {
      sparks.ray(x, y, z, speed * .17 * cos(a), (.27 - .58 * t) * h,
        speed * .17 * sin(a), .034 * (1 - t / .42))
    }
  }
}

export function make(T, group) {
  const metal = bullion(T), money = bullion(T)
  money.uniforms.heat.value = .21
  const silk = new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: .49, metalness: .13,
    emissive: 0x502500, transparent: true, depthWrite: false
  })
  const safe = new T.Mesh(vault(T), metal)
  const dial = new T.Mesh(wheel(T), metal)
  dial.position.z = 1.372
  safe.add(dial)
  const chute = new T.Mesh(canopy(T), silk)
  group.add(safe, chute)
  const coins = batch(T, group, coin(T), money, 96)
  const sparks = flare(T, group)
  const wave = shock(T, group)
  let deposit = -1

  return function update(f) {
    const { t, move, zones, strikes } = f
    const first = move.hits[0], second = move.hits[1]
    // The combat clock tolerates a small epsilon on impact. A freeze can
    // begin a fraction of a tick early, so prefer the emitted strike.
    const age = strikes.length ? max(0, t - first.at) : t - first.at
    const echo = strikes.length > 1 ? max(0, t - second.at) : t - second.at
    // On the last blow the combat clock hangs for a reaction shot. Let the
    // metal disintegrate in real time while the embers stay suspended.
    const metalAge = f.state.mode === 'victory' ? max(age, f.state.modeTime) : age
    const center = strikes[0] || zones[0]
    const remaining = strikes.length > 1 ? strikes : zones
    const landed = f.results?.[0] === 'hit'
    if (f.start || echo < 0) deposit = -1
    const start = smooth(.23, .42, t)
    safe.visible = chute.visible = wave.mesh.visible = coins.mesh.visible = sparks.mesh.visible = false
    if (!center || start <= 0) return
    sparks.reset()
    coins.reset()
    wave.reset()

    // At lock, cut the rigging. Let gravity take it for the last 0.33 s.
    const lock = first.lock ?? .17
    const fall = sat(1 + age / lock)
    const hold = smooth(.35, first.at - lock, t)
    const distance = hypot(center.x, center.z)
    const size = .86 + .14 * smooth(2, 8, distance)
    const scale = size * start * (1 + .063 * sin(start * PI))
    const pitch = -.105 * (1 - hold)
    const turn = Math.atan2(2.42, max(1.68, distance)) - .43 + .22 * (1 - hold)
    const roll = .084 * cos(t * 9) * (1 - hold)
    const y = (2.10 + hold * .15 + .14 * (1 - start)) * (1 - fall ** 2) + 1.18 * size
    const fadeOut = landed ? .135 : .089
    if (metalAge < fadeOut) {
      safe.visible = true
      const smash = smooth(-.018, .034, metalAge)
      safe.position.set(center.x, y * (1 - .17 * smash), center.z)
      safe.rotation.set(pitch, turn, roll)
      safe.scale.set(scale * (1 + .08 * smash), scale * (1 - .17 * smash), scale * (1 + .08 * smash))
      dial.rotation.z = (1 - hold) * TAU * 1.225
      metal.uniforms.sweep.value = -2.7 + 5.4 * smooth(.31, first.at - lock, t)
      metal.uniforms.heat.value = .54 * (1 - start) + .36 * exp(-abs(age + lock) * 26) + .45 * fall ** 8
      metal.uniforms.focusWorld.value.set(f.enemy.x, f.enemy.action === 'roll' ? .53 : .89, f.enemy.z)
      metal.uniforms.reveal.value = smooth(-.18, -.08, age)
      metal.uniforms.dissolve.value = smooth(-.004, fadeOut, metalAge)
    }
    if (fall < 1) {
      chute.visible = true
      chute.position.set(center.x, y + 3.8 * fall ** 2, center.z)
      chute.rotation.set(pitch, turn, roll + .39 * fall)
      chute.scale.set(scale * (1 - .7 * fall ** 2), scale * (1 + .17 * fall), scale * (1 - .72 * fall ** 2))
      silk.opacity = 1 - smooth(.19, .83, fall)
    }
    if (metalAge < .14) {
      // Gilt streaks leave a visual record of the fall. Never obscure the
      // fighter underneath the centre of the vault during the wind-up.
      const fade = 1 - smooth(.0, .14, metalAge)
      for (let i = 0; i < 20; ++i) {
        const a = i * TAU / 20, a2 = sin(i * 12)
        const d = (1.39 + .11 * a2 + .15 * fall) * size
        const length = (.09 + fall * fall * (2.6 + .66 * a2)) * fade
        const y0 = y + .38 + .3 * cos(i * 15 + t * 12)
        sparks.ray(center.x + d * cos(a), y0 + length * .5,
          center.z + d * sin(a), 0, length, 0, (.018 + .013 * fall) * scale * fade)
      }
    }
    if (echo < 0) blast(age, center, wave, sparks, 0)
    if (age >= 0) {
      if (landed) bonus(center, age, false, coins, sparks)
      const fraction = age / (second.at - first.at)
      if (deposit < 0 && f.results?.[1] === 'hit') {
        let closest = Infinity
        for (let i = 0; i < remaining.length; ++i) {
          const z = remaining[i]
          const distance = hypot(z.x - f.enemyX, z.z - f.enemyZ)
          if (z.index === 1 && distance < closest) {
            closest = distance
            deposit = i
          }
        }
      }
      if (remaining[deposit]) bonus(remaining[deposit], echo, landed, coins, sparks)
      let seed = 1
      for (const zone of remaining) {
        if (zone.index !== 1) continue
        payout(center, zone, seed, fraction, echo, coins, sparks)
        blast(echo, zone, wave, sparks, seed++)
      }
    }
    coins.finish()
    sparks.finish()
    wave.finish()
  }
}
