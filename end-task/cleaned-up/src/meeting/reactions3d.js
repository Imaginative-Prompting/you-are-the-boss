// Reactions that rise over the call on the wall screen - and, on big moments, fly out of it into the room (s77)
//   G.chat.react(who, emoji, n=1)   from that person's webcam tile   ·   G.chat.burst(emoji, n)   out of the screen
import { emojiAtlas } from './emoji.js';
const N = 90;
export function createReactions3D(G) {
  const T = G.THREE; if (!T || G.headless) return null;
  const at = emojiAtlas(T, 128), g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(N * 4), B = new Float32Array(N * 3), a = new T.InstancedBufferAttribute(A, 4), b = new T.InstancedBufferAttribute(B, 3); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = 0;
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { map: { value: at.texture }, grid: { value: new T.Vector2(at.cols, at.rows) } },
    vertexShader: `attribute vec4 iA; attribute vec3 iB; varying vec2 vU; varying float vA; uniform vec2 grid;
      void main(){ float c=cos(iB.z),s=sin(iB.z); vec2 p=mat2(c,s,-s,c)*position.xy*iA.w; vec4 m=viewMatrix*vec4(iA.xyz,1.); m.xy+=p; gl_Position=projectionMatrix*m;
      float row=floor(iB.x/grid.x+.001), col=floor(iB.x-row*grid.x+.5); vec2 u=position.xy*.5+.5; vU=vec2((col+u.x)/grid.x, 1.-(row+1.-u.y)/grid.y); vA=iB.y; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying float vA; void main(){ vec4 t=texture2D(map,vU); float al=t.a*vA; if(al<.01) discard; gl_FragColor=vec4(t.rgb/max(t.a,.001)*step(.001,t.a)*.92, al); }`,
  });
  at.texture.premultiplyAlpha = true; const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.name = 'reactions'; G.scene.add(mesh);
  const P = []; const v = new T.Vector3();
  const wallOf = () => G.meeting?.wall;
  function tilePos(id) { // centre of that person's webcam on the wall, in the world
    const M = G.meeting, w = wallOf(); if (!M || !w) return null; const i = M.people.findIndex(p => p.id === id), n = M.people.length; if (i < 0) return null;
    const m = w.children.find(c => c.geometry?.attributes?.position?.count === n * 4 && c.geometry.index?.count === n * 6 && n > 1); if (!m) return null; const p = m.geometry.attributes.position, k = i * 4; v.set((p.getX(k) + p.getX(k + 2)) / 2, (p.getY(k) + p.getY(k + 2)) / 2, .1).add(w.position); return v;
  }
  const add = o => { if (P.length >= N) P.shift(); P.push(o); };
  const r = (x, y) => x + Math.random() * (y - x);
  G.chat.react = (who, name = 'like', n = 1) => {
    const c = at.index(name), w = wallOf(); for (let i = 0; i < Math.min(n, 8); i++) { const t = tilePos(who); const x = t ? t.x + r(-.5, .5) : (w ? w.position.x : 0) + r(-6.4, 3.2), y = t ? t.y - .1 : 1.5, z = w ? w.position.z + .25 : -13.4; add({ c, x, y, z, vx: r(-.12, .12), vy: r(1.25, 1.9), vz: r(.02, .3), s: r(.24, .34), t: -i * .13 - r(0, .1), life: r(2.3, 3.1), sw: r(.1, .3), ph: r(0, 6), rot: r(-.25, .25), g: 0 }); }
  };
  G.chat.burst = (name = 'like', n = 14, o = {}) => {
    const w = wallOf(), wx = w ? w.position.x : 0, z = w ? w.position.z + .3 : -13.4; const names = Array.isArray(name) ? name : [name];
    for (let i = 0; i < Math.min(n, 40); i++) add({ c: at.index(names[i % names.length]), x: wx + r(-8, 9), y: r(1.6, 5.6), z, vx: r(-.7, .7), vy: r(1.1, 2.6), vz: r(1.6, 5.2), s: r(.2, .42), t: -r(0, o.spread ?? .7), life: r(2.4, 3.8), sw: r(.1, .4), ph: r(0, 6), rot: r(-.5, .5), g: .35, drag: .9 });
  };
  // never in front of the fight: they fade before they reach the lens, and between the lens and the two who fight
  const clear = (x, y, z, s) => {
    const c = G.camera.position, cx = x - c.x, cy = y - c.y, cz = z - c.z; let k = Math.min(1, Math.max(0, (Math.hypot(cx, cy, cz) - s - 3) / 2.5));
    for (let i = 0; i < 2 && k > 0; i++) {
      const q = i ? G.emp?.pos : G.boss?.pos; if (!q) continue; const lx = q.x - c.x, ly = 1.3 - c.y, lz = q.z - c.z, t = (cx * lx + cy * ly + cz * lz) / (lx * lx + ly * ly + lz * lz || 1); if (t <= 0 || t >= 1.05) continue;
      k = Math.min(k, Math.max(0, (Math.hypot(cx - lx * t, cy - ly * t, cz - lz * t) - s - .6) / 1.2));
    }
    return k;
  };
  const off = [];
  return {
    update(dt) {
      let k = 0; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t < 0) continue; if (p.t > p.life) { P.splice(i, 1); continue; } if (p.drag) { const d = Math.exp(-dt * p.drag); p.vx *= d; p.vz *= d; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y > 8.6) { p.y = 8.6; } if (p.y < 2.4 && p.z > -12) p.y = 2.4; }
      for (const p of P) { if (p.t < 0) continue; const q = p.t / p.life, pop = p.t < .22 ? 1.25 * Math.sin(p.t / .22 * 1.9) : 1 + .06 * Math.sin(p.t * 6 + p.ph), o4 = k * 4, o3 = k * 3; A[o4] = p.x + Math.sin(p.t * 2.2 + p.ph) * p.sw; A[o4 + 1] = p.y; A[o4 + 2] = p.z; A[o4 + 3] = p.s * Math.max(.01, pop); B[o3] = p.c; B[o3 + 1] = (q > .72 ? 1 - (q - .72) / .28 : 1) * clear(A[o4], p.y, p.z, p.s); B[o3 + 2] = p.rot + Math.sin(p.t * 1.7 + p.ph) * .14; k++; }
      g.instanceCount = k; mesh.visible = k > 0; if (k) { a.needsUpdate = b.needsUpdate = true; }
    },
  };
}
