import * as THREE from 'three';

// One transparent draw, visible only when an opaque foreground object lies
// closer than the nearest surface of the employee. No extra render target.
export function build(r) {
  const parts = [];
  function part(joint, x, y, z, sx, sy, sz) {
    if (!joint) return;
    const alongZ = sz > sy && sz > sx;
    const shape = alongZ
      ? new THREE.Matrix4().makeRotationX(-Math.PI/2).scale(new THREE.Vector3(sx, sz, sy))
      : new THREE.Matrix4().makeScale(sx, sy, sz);
    const axial = Math.min(.93, Math.max(0, 1 - sx / (alongZ ? sz : sy)));
    parts.push({joint, shape: shape.setPosition(x, y, z), axial});
  }

  part(r.hips, 0, .03, 0, .207, .155, .126);
  part(r.chest, 0, .19, 0, .26, .317, .142);
  part(r.neck, 0, .035, 0, .078, .13, .077);
  part(r.head, 0, .143, -.01, .13, .168, .134);
  for (const side of ['R', 'L']) {
    part(r['thigh' + side], 0, -.211, 0, .101, .287, .098);
    part(r['shin' + side], 0, -.202, 0, .076, .27, .081);
    part(r['foot' + side], 0, -.036, -.07, .072, .063, .144);
    part(r['arm' + side], 0, -.142, 0, .093, .225, .09);
    part(r['fore' + side], 0, -.139, 0, .074, .193, .073);
    part(r['hand' + side], 0, -.087, 0, .058, .102, .074);
  }
  if (r.weapon && r.tip) {
    const reach = -r.tip.position.z;
    part(r.weapon, 0, 0, -.45 * reach, .039, .049, reach * .55);
  }
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.SphereGeometry(1, 10, 7));
  geometry.instanceCount = parts.length;
  geometry.setAttribute('axial', new THREE.InstancedBufferAttribute(
    Float32Array.from(parts, part => part.axial), 1));
  const joints = parts.map(() => new THREE.Matrix4());
  const uniforms = {
    joints: {value: joints}, threshold: {value: -1},
    light: {value: new THREE.Color(0xd5ebff)}, intensity: {value: 1},
    elapsed: {value: 0}, roll: {value: 0},
  };
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: true, depthWrite: false,
    depthFunc: THREE.GreaterDepth, toneMapped: false,
    vertexShader: `
      uniform mat4 joints[${parts.length}];
      uniform float threshold;
      attribute float axial;
      varying float edge;
      void main() {
        mat4 joint = joints[gl_InstanceID];
        vec3 a = joint[0].xyz, b = joint[1].xyz, c = joint[2].xyz;
        // Shape long bones as rounded cylinders, keeping the head round.
        vec3 body = position;
        body.y = mix(position.y, sign(position.y), axial);
        vec4 point = joint * vec4(body, 1.0);
        vec3 n = normalize(a * normal.x / dot(a,a) +
                           b * normal.y / (dot(b,b)*(1.0-axial)) +
                           c * normal.z / dot(c,c));
        float fresnel = 1.0 - abs(dot(n, normalize(point.xyz)));
        edge = fresnel * fresnel;
        gl_Position = projectionMatrix * point;
        // Retain perspective of the animated bones but test a common depth.
        // This keeps a raised arm from revealing the torso behind it.
        vec4 plane = projectionMatrix * vec4(0.0, 0.0, threshold, 1.0);
        gl_Position.z = plane.z * gl_Position.w / plane.w;
      }`,
    fragmentShader: `
      uniform vec3 light;
      uniform float intensity, elapsed, roll;
      varying float edge;
      void main() {
        float scan = 0.5 + 0.5 * cos(gl_FragCoord.y * 1.571 - elapsed * 4.0);
        // A dark interior survives a bright occluder, such as the stamp.
        // The blue rim remains visible against dark wings and chair leather.
        vec3 core = mix(light * .25, vec3(.004,.011,.037), roll);
        vec3 color = mix(core, light, smoothstep(.025, .31, edge));
        gl_FragColor = vec4(color, intensity * (.26 + .08*scan + edge*.33));
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Occluded employee';
  mesh.userData.dynamic = true;
  mesh.renderOrder = 70;
  mesh.frustumCulled = false;
  mesh.visible = false;
  r.effects.add(mesh);
  r.silhouette = mesh;

  // Called after world matrices and the lock camera are final, including
  // when a second camera films the fight for the meeting.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (r.silhouettePhoto?.active) {
      // Pausing suspends actor updates. Clip the aid at the lens while the
      // photo camera orbits, and restore it upon returning to the duel.
      uniforms.threshold.value = -.5 * camera.near;
      material.uniformsNeedUpdate = true;
      return;
    }
    const view = camera.matrixWorldInverse;
    let nearest = -Infinity;
    for (let i = 0; i < parts.length; i++) {
      const {joint, shape, axial} = parts[i];
      const m = joints[i].multiplyMatrices(view, joint.matrixWorld).multiply(shape).elements;
      const cap = Math.hypot(m[2], m[6] * (1 - axial), m[10]);
      nearest = Math.max(nearest, m[14] + Math.abs(m[6]) * axial + cap);
    }
    if (r.tip?.isObject3D) {
      const p = r.tip.matrixWorld.elements, v = view.elements;
      nearest = Math.max(nearest, v[2]*p[12] + v[6]*p[13] + v[10]*p[14] + v[14]);
    }
    uniforms.threshold.value = Math.min(-camera.near - .01, nearest + .13);
    material.uniformsNeedUpdate = true;
  };
}

export function animate(r, p, f) {
  const mesh = r.silhouette;
  if (!mesh) return;
  r.silhouettePhoto = f.ctx?.photo;
  mesh.visible = f.state.mode === 'fight' && f.ctx?.occlusionSilhouette !== false;
  if (!mesh.visible) return;
  const u = mesh.material.uniforms;
  const attack = f.action === 'attack';
  const roll = f.action === 'roll';
  u.light.value.setHex(attack ? 0xff3030 : roll ? 0x3ae6ff : f.action === 'heal' ? 0x35ffe4 : 0xd5ebff);
  u.intensity.value = attack ? 1.4 : roll ? 1.72 : 1;
  u.roll.value = roll ? 1 : 0;
  u.elapsed.value = f.time;
}
