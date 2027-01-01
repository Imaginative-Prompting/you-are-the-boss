// THE HALL OF FORMER COLLEAGUES: a hidden room behind the bookcase, drawn the way 1995 drew hidden rooms (a ray-cast portal, one draw call).
import * as THREE from 'three';
import { M, fit, canvasTex } from './secrets.js';

const W = 3.7, H = 4.7, DEEP = 26;
const PX = 0.5; // m
export function makeHall(X) {
  const { G, S } = X;
  const group = new THREE.Group(); const door = { x: 15.1, z: -13.45 };
  const root = new THREE.Group(); root.position.set(door.x, 0, door.z); group.add(root);

  // --- pixel art ----------------------------------------------------------------
  const palette = ['#c84b4b', '#4b7bc8', '#57a85b', '#c89a3c', '#8d5bc0', '#3fa7a7', '#c86a9e', '#8a8f98', '#b86b3a', '#5a6bd8', '#9ab83a', '#d8d2c0', '#384a6b'];
  const names = () => { const f = Object.entries(S.fired || {}).sort((a, b) => b[1] - a[1]); return f.length ? f : [['nobody', 0]]; };
  const nameOf = id => { const defs = G.employees || G.emps || (G.reg && G.reg.employees) || []; const d = (Array.isArray(defs) ? defs : Object.values(defs)).find(e => e && e.id === id); return d && d.name ? d.name : id.replace(/^\d+_/, '').toUpperCase(); };
  const face = (x, cx, cy, s, i, smile) => { // blocky face, s = pixel size
    const p = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(cx + a * s, cy + b * s, w * s, h * s); };
    const skin = ['#e0ac84', '#c98d62', '#8c5a3a', '#f0c8a4', '#a8714a'][i % 5], hair = ['#2a1c14', '#6b4423', '#d8b45a', '#111', '#8a8a8a', '#a33d1e'][(i * 7) % 6];
    p(-4, 6, 8, 5, palette[i % 13]); p(-1, 6, 2, 1, skin); p(-3, -3, 6, 8, skin); p(-3, -4, 6, 2, hair); p(-4, -3, 1, 4, hair); p(3, -3, 1, 4, hair);
    p(-2, 0, 1, 1, '#111'); p(1, 0, 1, 1, '#111'); if (i % 3 === 0) { p(-3, -1, 3, 1, '#222'); p(0, -1, 3, 1, '#222'); }
    if (smile) p(-1, 3, 2, 1, '#7a2a2a'); else { p(-1, 3, 2, 1, '#6b2f2f'); }
  };
  const brick = (x, w, h, a, b, c) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let j = 0; j < h / 8; j++) for (let i = -1; i < w / 16 + 1; i++) { x.fillStyle = (i * 7 + j * 13) % 5 ? b : c; x.fillRect(i * 16 + (j % 2) * 8 + 1, j * 8 + 1, 15, 7); } };
  const wall = canvasTex(512, 256, null, { pixel: true });
  const paintWall = () => wall.redraw((x, w, h) => {
    x.imageSmoothingEnabled = false; // two rows: top half = left wall, bottom half = right wall, each 512x128 for 16 m x 4.7 m
    const list = names();
    for (let row = 0; row < 2; row++) {
      x.save(); x.translate(0, row * 128); x.beginPath(); x.rect(0, 0, 512, 128); x.clip(); brick(x, 512, 128, '#16222c', row ? '#2c4a5c' : '#27465a', '#1f3848');
      x.fillStyle = '#0d141a'; x.fillRect(0, 118, 512, 10); x.fillStyle = '#6ad13a'; x.fillRect(0, 116, 512, 2);
      for (let i = 0; i < 6; i++) {
        const e = list[(i * 2 + row) % list.length], cx = 42 + i * 85; const k = Math.max(0, [...'x' + e[0]].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 3);
        x.fillStyle = '#8a6a1e'; x.fillRect(cx - 25, 22, 50, 62); x.fillStyle = '#e8c04a'; x.fillRect(cx - 24, 23, 48, 60); x.fillStyle = '#5c4210'; x.fillRect(cx - 21, 26, 42, 54);
        x.fillStyle = ['#3a5f7d', '#5b3a52', '#3d5b3f', '#6b5836'][k % 4]; x.fillRect(cx - 20, 27, 40, 52); x.save(); x.beginPath(); x.rect(cx - 20, 27, 40, 52); x.clip(); if (e[1]) face(x, cx, 49, 4, k, false); x.restore();
        x.fillStyle = '#e8c04a'; x.fillRect(cx - 27, 88, 54, 17); x.fillStyle = '#1a1206'; x.textAlign = 'center'; x.font = 'bold 8px "Courier New",monospace'; const nm = e[1] ? nameOf(e[0]).split(' ')[0].toUpperCase().slice(0, 10) : 'NOBODY'; x.fillText(nm, cx, 96); x.fillText(e[1] ? 'FIRED x' + e[1] : 'YET', cx, 103);
      } x.restore();
    }
  });
  const misc = canvasTex(256, 256, null, { pixel: true }); // [0..128,0..128]=end wall, [128..256]=floor path, bottom: 4 ghosts 64x96
  const paintMisc = () => misc.redraw((x, w, h) => {
    x.clearRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(0, 0, 128, 128); x.clip(); brick(x, 128, 128, '#2a1212', '#5b2420', '#481b1a'); x.restore();
    x.fillStyle = '#e8c04a'; x.fillRect(34, 22, 60, 68); x.fillStyle = '#0a0a0c'; x.fillRect(38, 26, 52, 60); x.fillStyle = '#6ad13a'; x.font = 'bold 9px "Courier New",monospace'; x.textAlign = 'center'; x.fillText('RESERVED', 64, 50); x.fillText('FOR', 64, 60); x.fillText('W.P.', 64, 70); x.fillStyle = '#e8c04a'; x.fillRect(30, 96, 68, 12); x.fillStyle = '#1a1206'; x.fillText('SOON', 64, 105);
    x.fillStyle = '#4a4f58'; x.fillRect(128, 0, 128, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#7b828e' : '#666d78'; x.fillRect(128 + i * 16, j * 16, 15, 15); }
    for (let i = 0; i < 4; i++) { const cx = 32 + i * 64; x.fillStyle = 'rgba(0,0,0,0)'; face(x, cx, 166, 5, i * 3 + 1, true); x.fillStyle = palette[(i * 3 + 1) % 13]; x.fillRect(cx - 20, 206, 40, 34); for (let k = 0; k < 4; k++) x.fillRect(cx - 20 + k * 11, 240, 7, 8 + (k % 2) * 6); x.fillStyle = '#fff'; x.fillRect(cx - 6, 212, 12, 15); x.fillStyle = '#b22'; x.fillRect(cx - 4, 215, 8, 2); }
  });
  paintWall(); paintMisc();

  const mat = new THREE.ShaderMaterial({
    uniforms: { tW: { value: wall }, tM: { value: misc }, t: { value: 0 }, open: { value: 0 }, near: { value: 0 }, cam: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vP; varying vec2 vUv; void main(){ vP=(vec4(position,1.)).xyz; vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `precision highp float; varying vec3 vP; varying vec2 vUv; uniform sampler2D tW,tM; uniform float t,open,near; uniform vec3 cam;
    const float W=${(W / 2).toFixed(3)}, H=${H.toFixed(2)}, D=${DEEP.toFixed(1)};
    float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      // chunky pixels: evaluate everything at the centre of a 5x5 block
      vec2 B=vec2(4.); vec2 dl=(floor(gl_FragCoord.xy/B)+.5)*B-gl_FragCoord.xy; vec3 p=vP+dFdx(vP)*dl.x+dFdy(vP)*dl.y;
      vec3 ro=cam, rd=normalize(p-cam); vec3 o=p; // enters at the portal plane z=0 and goes to -z
      float tx=(rd.x>0.?(W-o.x):(-W-o.x))/(abs(rd.x)<1e-4?1e-4:rd.x); float ty=(rd.y>0.?(H*.5-o.y):(-H*.5-o.y))/(abs(rd.y)<1e-4?1e-4:rd.y); float tz=(-D-o.z)/min(rd.z,-1e-4);
      float d=min(tx,min(ty,tz)); vec3 q=o+rd*d; vec3 c; float z=-q.z; float glow=0.;
      if(d==tz){ vec2 uv=vec2((q.x+W)/(2.*W),(q.y+H*.5)/H); c=texture2D(tM,vec2(uv.x*.5,.5+uv.y*.5)).rgb*1.6; }
      else if(d==tx){ float u=mod(z,16.)/16.; float v=(q.y+H*.5)/H; if(rd.x>0.) u=1.-u; c=texture2D(tW,vec2(u,v*.5+(rd.x>0.?0.:.5))).rgb; }
      else if(rd.y<0.){ // zig-zag path over the acid
        float path=sin(floor(z)*.9)*.75; vec2 g=vec2(q.x-path,z); if(abs(g.x)<.62||z<1.){ c=texture2D(tM,vec2(.5+fract(g.x*.5)*.5,.5+fract(z*.5)*.5)).rgb; }
        else { vec2 k=floor(vec2(q.x,z)*8.); float n=h1(k+floor(t*3.+h1(k)*3.)); float w=.5+.5*sin(k.x*.7+t*2.)*sin(k.y*.5-t*1.6); c=mix(vec3(.05,.35,.02),vec3(.45,1.3,.15),w*.7+n*.3); glow=.8; } }
      else { vec2 k=floor(vec2(q.x,z)*7.); float s=step(.965,h1(k)); c=vec3(.01,.012,.04)+s*vec3(.6,.7,1.)*(.5+.5*sin(t*3.+k.x)); glow=.6; }
      float dist=length(q-o); float fog=exp(-dist*.055); float band=floor(fog*14.)/14.; c*=mix(band,1.,glow*.6);
      // acid bounce light on the lower walls
      c+=vec3(.05,.22,.02)*exp(-(q.y+H*.5)*1.3)*(1.-glow)*(.7+.3*sin(t*2.3+z));
      // former colleagues (sprites), closest last
      for(int i=5;i>=0;i--){ float fi=float(i); float zz=3.+fi*3.6-near*1.6; float k=(-zz-o.z)/min(rd.z,-1e-4); if(k>0.&&k<d+.01){ vec3 s=o+rd*k; float cx=sin(fi*2.3+t*.35)*.95; float cy=-.85+sin(t*1.7+fi*1.9)*.14; vec2 u=vec2((s.x-cx)/1.15+.5,(s.y-cy)/1.95+.5); if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){ vec4 g=texture2D(tM,vec2((mod(fi,4.)+u.x)*.25,u.y*.47)); if(g.a>.5){ float f=floor(exp(-length(s-o)*.05)*14.)/14.; c=g.rgb*f*1.15+vec3(.02,.07,.02); } } } }
      c=floor(c*vec3(9.)+h1(floor(gl_FragCoord.xy/B))*.75)/9.; // 1995 palette with dither
      gl_FragColor=vec4(c*1.25,1.);
      #include <colorspace_fragment>
    }`
  });
  const portal = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); portal.position.set(0, H / 2, .02); portal.visible = false; root.add(portal);
  // acid light spilling over the carpet: a glow quad, not a real light (budget)
  const green = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 6).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform float k; void main(){ float y=u.y, w=.2+.3*(1.-y); float a=smoothstep(w+.14,w-.12,abs(u.x-.5))*pow(y,1.8); gl_FragColor=vec4(vec3(.16,.55,.07)*a*k,a*k); }' })); green.position.set(0, .03, 3.1); green.visible = false; root.add(green);

  // --- mahogany surround + bookcase ----------------------------------------------
  const frame = new THREE.Group(); root.add(frame);
  const bx = (w, h, d, x, y, z, n, o) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); const m = new THREE.Mesh(fit(g, n), M(n, o)); m.castShadow = m.receiveShadow = true; frame.add(m); return m; };
  bx(.34, H + .3, .62, -W / 2 - .17, (H + .3) / 2, .1, 'mahogany'); bx(.34, H + .3, .62, W / 2 + .17, (H + .3) / 2, .1, 'mahogany'); bx(W + 1, .42, .78, 0, H + .3, .1, 'mahogany'); bx(W + 1.15, .1, .9, 0, H + .56, .12, 'brass');
  const shelf = new THREE.Group(); root.add(shelf);
  { // carcass
    const add = (w, h, d, x, y, z, n) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); const m = new THREE.Mesh(fit(g, n), M(n)); m.castShadow = m.receiveShadow = true; shelf.add(m); };
    add(W, H, .06, 0, H / 2, .07, 'walnut'); for (let i = 0; i <= 5; i++) add(W, .07, .5, 0, .1 + i * (H - .16) / 5, .3, 'mahogany'); add(.07, H, .5, 0, H / 2, .3, 'mahogany');
  }
  const cols = [0x5b1a1a, 0x1c2f4d, 0x24432c, 0x6b4a1c, 0x2d2030, 0x7a6a4a, 0x101418, 0x8a2f24, 0x35506b]; const N = 210; const bg = new THREE.BoxGeometry(1, 1, 1); const books = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ roughness: .62 }), N); const o = new THREE.Object3D(); const cc = new THREE.Color(); let bi = 0; const bookRest = [];
  for (let s = 0; s < 5; s++) for (let half = 0; half < 2; half++) { let x = half ? .08 : -W / 2 + .06; const end = half ? W / 2 - .06 : -.08; while (x < end - .05 && bi < N) { const w = .055 + Math.random() * .085, h = .5 + Math.random() * .27; if (Math.random() < .07) { x += .16; continue; } o.position.set(x + w / 2, .14 + s * (H - .16) / 5 + h / 2, .33 + Math.random() * .04); o.rotation.set(0, 0, Math.random() < .08 ? .16 : 0); o.scale.set(w, h, .34); o.updateMatrix(); books.setMatrixAt(bi, o.matrix); books.setColorAt(bi, cc.setHex(cols[(Math.random() * cols.length) | 0]).multiplyScalar(.7 + Math.random() * .6)); bookRest.push(o.position.clone()); bi++; x += w + .006; } }
  books.count = bi; books.castShadow = true; shelf.add(books);
  // one book that does not belong: glowing green spine, slightly pulled out. Its title is the hint.
  const spine = canvasTex(64, 512, (x, w, h) => { x.fillStyle = '#0d2b12'; x.fillRect(0, 0, w, h); x.fillStyle = '#8dff5a'; x.save(); x.translate(w / 2, h / 2); x.rotate(-Math.PI / 2); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 34px Georgia,serif'; x.fillText('PEOPLE I LET GO', 0, 2); x.restore(); x.fillRect(0, 22, w, 5); x.fillRect(0, h - 27, w, 5); });
  const odd = new THREE.Mesh(new THREE.BoxGeometry(.13, .78, .38), new THREE.MeshStandardMaterial({ map: spine, emissive: 0x7dff4a, emissiveMap: spine, emissiveIntensity: .9, roughness: .5 })); odd.position.set(.72, .14 + 2 * (H - .16) / 5 + .39, .46); shelf.add(odd);
  const plaque = canvasTex(512, 96, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f0d58a'); g.addColorStop(.5, '#c79a3a'); g.addColorStop(1, '#8c6516'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#2a1a04'; x.textAlign = 'center'; x.font = 'bold 40px Georgia,serif'; x.fillText('THINK WEEK LIBRARY', w / 2, 46); x.font = 'italic 24px Georgia,serif'; x.fillText('Please do not disturb the shelf', w / 2, 80); });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .28), new THREE.MeshStandardMaterial({ map: plaque, metalness: .7, roughness: .35, emissive: 0xffffff, emissiveMap: plaque, emissiveIntensity: .12 })); pl.position.set(0, H + .3, .5); root.add(pl);

  // --- behaviour -------------------------------------------------------------------
  let hits = 0, open = 0, target = 0, tt = 0, shake = 0, wasIn = false, ghost = 0, opened = false;
  const hints = ['That shelf sounded hollow.', 'There is a draft behind the books. And typing.', ''];
  const fallBooks = n => { for (let k = 0; k < n; k++) { const i = (Math.random() * bi) | 0; const p = bookRest[i]; X.burst('paper', { x: door.x + p.x, y: p.y, z: door.z + .7 }, 2, { speed: 2.5, up: 1.5 }); o.position.set(0, -50, 0); o.scale.setScalar(.001); o.updateMatrix(); books.setMatrixAt(i, o.matrix); } books.instanceMatrix.needsUpdate = true; };
  const openIt = () => { if (opened) return; opened = true; paintWall(); target = 1; portal.visible = true; X.sfx('secret_open', { pos: { x: door.x, y: 2, z: door.z } }); try { G.shake && G.shake(.45, 1.4); G.slow && G.slow(.35, .9); } catch (e) { } const first = X.find('hall', 'Hall of Former Colleagues'); X.emit('secret', { id: 'hall_open', door }); X.say('chat', first ? 'Is there a second office behind his office??' : 'He opened the hallway again. Nobody look at the hallway.'); };
  X.addItem({ id: 'hall', pos: { x: door.x, z: door.z }, r: 1.7, cool: 1.1, hit(p) { if (opened) return; hits += p > .6 ? 1 : .5; shake = .5; fallBooks(16); X.sfx('secret_thud', { pos: { x: door.x, y: 2, z: door.z }, rate: .8 + hits * .1 }); if (hits >= 3) openIt(); else if (hints[Math.floor(hits) - 1]) X.say('boss', hints[Math.floor(hits) - 1]); } });
  root.userData.block = true;
  return {
    group, door, blocks: [root], open: openIt, get isOpen() { return open > .9; },
    onFired() { paintWall(); }, onState(to) { if (to === 'title') { opened = false; hits = 0; target = 0; } },
    update(dt, g) {
      tt += dt; if (open !== target) { open += Math.sign(target - open) * Math.min(Math.abs(target - open), dt * .55); const k = open * open * (3 - 2 * open); shelf.position.y = -k * (H + .15); shelf.visible = k < .995; portal.visible = k > 0; if (target && Math.random() < .5) X.fx('dust', { x: door.x + (Math.random() - .5) * W, y: .1, z: door.z + .7 }); }
      if (shake > 0) { shake -= dt; shelf.position.x = Math.sin(tt * 70) * .03 * Math.max(0, shake); shelf.rotation.z = Math.sin(tt * 55) * .008 * Math.max(0, shake); }
      odd.material.emissiveIntensity = .55 + .45 * Math.sin(tt * 2.2);
      green.visible = open > .01; green.material.uniforms.k.value = open * (1 + Math.sin(tt * 5) * .12 + Math.sin(tt * 13) * .07);
      if (portal.visible && g.camera) { mat.uniforms.t.value = tt; portal.updateWorldMatrix(true, false); mat.uniforms.cam.value.copy(g.camera.getWorldPosition(mat.uniforms.cam.value)); portal.worldToLocal(mat.uniforms.cam.value); const b = g.boss && (g.boss.pos || g.boss.position || g.boss); const near = b ? THREE.MathUtils.clamp(1 - (Math.hypot(b.x - door.x, b.z - door.z) - 2) / 7, 0, 1) : 0; ghost += (near - ghost) * Math.min(1, dt * 1.5); mat.uniforms.near.value = ghost; if (near > .85 && !wasIn && open > .9) { wasIn = true; X.say('boss', 'I remember all of them. I had it automated.'); } }
    }
  };
}
