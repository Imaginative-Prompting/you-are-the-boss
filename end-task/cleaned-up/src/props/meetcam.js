// THE EYE (s78): the conference camera on its stand. Through this lens the call learns how you fight.
// It follows the boss with little servo jerks, its tally light is red while it's live, and the monitor on its back shows the live picture.
// Smash it (any blow that breaks things, or roll into it hard): the call is blind for 20 s, nothing you do is learned, nobody can shout.
// Then it reboots, because it's leased.  G.meetcam = {x, z, down, smash()}
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const X = -9.6, Z = -11.7, DOWN = 20, HEADY = 2.62;
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g; g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const merge = a => { for (const g of a) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return mergeGeometries(a); };
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function label() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#101114'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#cfd2da'; g.font = "600 40px 'MeetUI','Segoe UI',sans-serif"; g.fillText('PANEFUL', 26, 62); g.fillStyle = '#8d909a'; g.font = "400 34px 'MeetUI','Segoe UI',sans-serif"; g.fillText('EyeContact 95', 232, 61);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export default {
  id: 'meetcam', name: 'EyeContact 95', solid: { x: X, z: Z, r: .62 },
  breaks: { hp: 1, kind: 'electronics', label: 'EyeContact 95 (leased)', price: 12400 },
  onBreak(G, dir, p) { this.P = p; G.meetcam.smash(1); return true; },   // true = it doesn't fall to pieces, it hangs there and reboots
  build(G) {
    const root = new THREE.Group(); root.name = 'meetcam'; root.position.set(X, 0, Z);
    const black = new THREE.MeshPhysicalMaterial({ color: 0x14151a, roughness: .38, metalness: .3, clearcoat: .7, clearcoatRoughness: .25 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb9bec8, roughness: .24, metalness: 1 });
    // ---- pedestal: a studio stand with three legs, so it reads as "camera" from across the room
    const st = [], bl = [];
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5, s = Math.sin(a), c = Math.cos(a); bl.push(at(new THREE.CylinderGeometry(.035, .05, 1.18, 10), 0, 0, 0, 0, 0, 0).rotateX(1.02).rotateY(a).translate(s * .5, .42, c * .5)); st.push(at(new THREE.CylinderGeometry(.075, .075, .05, 16), s * 1.0, .1, c * 1.0, 0, 0, Math.PI / 2)); st.push(at(new THREE.CylinderGeometry(.018, .018, .56, 8), 0, 0, 0).rotateX(1.35).rotateY(a).translate(s * .3, .3, c * .3)); }
    bl.push(at(new THREE.CylinderGeometry(.085, .1, 1.1, 20), 0, 1.15, 0)); st.push(at(new THREE.CylinderGeometry(.052, .052, 1.05, 20), 0, 2.05, 0)); st.push(at(new THREE.TorusGeometry(.3, .017, 8, 36), 0, 1.42, 0, Math.PI / 2)); for (let i = 0; i < 3; i++) st.push(at(new THREE.CylinderGeometry(.012, .012, .3, 6), 0, 0, .15, Math.PI / 2).rotateY(i * 2.094).translate(0, 1.42, 0));
    bl.push(at(new THREE.CylinderGeometry(.11, .13, .16, 20), 0, 1.72, 0));
    const pole = new THREE.Mesh(merge(bl), black), chrome = new THREE.Mesh(merge(st), steel); pole.castShadow = true; root.add(pole, chrome);
    // ---- head: gimbal > body, lens forward = +Z
    const neck = new THREE.Group(); neck.position.y = HEADY; root.add(neck);
    const head = new THREE.Group(); neck.add(head);
    const hb = [at(new RoundedBoxGeometry(.66, .5, .62, 4, .11), 0, .06, -.02), at(new THREE.CylinderGeometry(.25, .27, .3, 36), 0, .06, .4, Math.PI / 2), at(new THREE.BoxGeometry(.2, .1, .2), 0, -.22, 0), at(new RoundedBoxGeometry(.5, .06, .3, 2, .02), 0, .36, -.05)];
    const hs = [at(new THREE.TorusGeometry(.252, .022, 12, 48), 0, .06, .55), at(new THREE.TorusGeometry(.17, .012, 10, 40), 0, .06, .5), at(new THREE.CylinderGeometry(.03, .03, .78, 12), 0, .02, 0, 0, 0, Math.PI / 2), at(new THREE.CylinderGeometry(.045, .045, .05, 16), .16, .39, -.05)];
    const body = new THREE.Mesh(merge(hb), black), trim = new THREE.Mesh(merge(hs), steel); body.castShadow = true; head.add(body, trim);
    const lensM = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, iris: { value: .5 }, on: { value: 1 } },
      vertexShader: 'varying vec3 n;varying vec3 v;varying vec2 u;void main(){u=uv*2.-1.;vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec3 n;varying vec3 v;varying vec2 u;uniform float t,iris,on;
void main(){float r=length(u);float f=pow(1.-max(dot(n,v),0.),2.2);float a=atan(u.y,u.x);
 float bl=.5+.5*cos(a*7.+r*5.);float ir=smoothstep(iris-.02,iris+.03,r+.03*bl);
 vec3 c=mix(vec3(.004,.006,.012),vec3(.03,.035,.06)+vec3(.02,.025,.05)*bl,ir);
 c+=vec3(.25,.12,.55)*smoothstep(.16,.0,abs(r-.62+.12*v.x))*.55; c+=vec3(.05,.38,.5)*smoothstep(.12,.0,abs(r-.42-.18*v.y))*.5;
 vec2 h=u-vec2(-.34,.42);c+=vec3(1.1,1.15,1.3)*smoothstep(.2,.05,length(h*vec2(1.,1.5)));c+=vec3(.5,.55,.7)*smoothstep(.08,.0,length(u-vec2(.3,-.36)));
 c+=vec3(.35,.45,.8)*f;c+=vec3(1.6,.05,.03)*on*smoothstep(.09,.0,r)*(.7+.3*sin(t*5.));
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(.235, 40), lensM); lens.position.set(0, .06, .552); head.add(lens);
    const ledM = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .25, .15) }); const led = new THREE.Mesh(new THREE.SphereGeometry(.036, 14, 10), ledM); led.position.set(.16, .44, -.05); head.add(led);
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), color: new THREE.Color(1.6, .12, .08), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); glow.scale.setScalar(.7); glow.position.copy(led.position); head.add(glow);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(.46, .26), new THREE.MeshBasicMaterial({ color: 0x223044 })); scr.position.set(0, .1, -.338); scr.rotation.y = Math.PI; head.add(scr);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.4, .075), new THREE.MeshBasicMaterial({ map: label() })); tag.position.set(.336, .2, 0); tag.rotation.y = Math.PI / 2; head.add(tag); const tag2 = tag.clone(); tag2.position.x = -.336; tag2.rotation.y = -Math.PI / 2; head.add(tag2);
    // ---- glass on the floor after it was smashed
    const sh = [], rnd = () => Math.random(); for (let i = 0; i < 46; i++) { const r = .3 + rnd() * 1.5, a = rnd() * 6.28, s = .03 + rnd() * .09, g = new THREE.CircleGeometry(s, 3); sh.push(at(g, Math.sin(a) * r, .012 + rnd() * .02, Math.cos(a) * r, -Math.PI / 2 + (rnd() - .5) * .5, rnd() * 6, 0)); }
    const glass = new THREE.Mesh(merge(sh), new THREE.MeshPhysicalMaterial({ color: 0xaad4ff, roughness: .05, metalness: .2, transparent: true, opacity: .7, side: THREE.DoubleSide })); glass.visible = false; root.add(glass);
    const S = this.S = { root, neck, head, lensM, led, ledM, glow, scr, glass, yaw: 0, pitch: 0, tyaw: 0, tpitch: .1, step: 0, down: 0, boot: 0, v: 0, wob: 0, sparkT: 0, cool: 0 };
    neck.rotation.y = 0;
    G.meetcam = { x: X, z: Z, get down() { return S.down > 0; }, smash: p => smash(p) };
    const smash = (power = 1) => {
      if (S.down > 0 || S.boot > 0) return false; S.down = DOWN; S.v = 9 * power; S.wob = 1; glass.visible = true; S.sparkT = 0;
      G.learn?.blind(DOWN);
      for (const n of ['glass', 'sparks', 'debris']) G.fx.spawn(n, new THREE.Vector3(X, 2.6, Z + .3), { count: 40, n: 40, scale: 1 });
      G.sfx('glass_break', { pos: { x: X, y: 2, z: Z } }); G.shake(.3, .3);
      return true;
    };
    G.bus.on('runStart', () => { S.down = 0; S.boot = 0; glass.visible = false; });
    return root;
  },
  update(G, dt) {
    const S = this.S, b = G.boss; if (!S || !dt) return; const live = S.down <= 0 && S.boot <= 0; S.lensM.uniforms.t.value += dt;
    // the operator nobody hired: aims in small steps, like a cheap servo
    if (live && b && b.pos) {
      S.step -= dt; if (S.step <= 0) { S.step = .1 + Math.random() * .16; const e = G.emp, k = e && e.pos ? .3 : 0, x = b.pos.x * (1 - k) + (k ? e.pos.x * k : 0) - X, z = b.pos.z * (1 - k) + (k ? e.pos.z * k : 0) - Z; S.tyaw = Math.atan2(x, z); S.tpitch = Math.atan2(HEADY - 1.5, Math.max(1.5, Math.hypot(x, z))); }
      S.yaw += wrap(S.tyaw - S.yaw) * (1 - Math.exp(-9 * dt)); S.pitch = damp(S.pitch, S.tpitch, 8, dt); S.lensM.uniforms.iris.value = damp(S.lensM.uniforms.iris.value, .34 + .12 * Math.sin(S.lensM.uniforms.t.value * .9), 3, dt);
    }
    if (S.down > 0) {
      S.down -= dt; const t = DOWN - S.down; S.pitch = damp(S.pitch, 1.15 + Math.sin(t * 5.2) * .5 * Math.exp(-t * .9), 9, dt); S.yaw += S.v * dt; S.v *= Math.exp(-2.2 * dt);
      S.sparkT -= dt; if (S.sparkT <= 0 && t > .3) { S.sparkT = .8 + Math.random() * 2.2; G.fx.spawn('sparks', new THREE.Vector3(X, 2.5, Z + .2), { count: 10, n: 10, scale: .5 }); }
      const k = Math.random() < .06 ? 1 : 0; S.ledM.color.setRGB(k * 5, k * 2.4, 0); S.glow.material.opacity = k * .8; S.lensM.uniforms.on.value = 0; if (S.down <= 0) { S.boot = 1.6; G.sfx('servo', { pos: { x: X, y: 2, z: Z } }); }
    } else if (S.boot > 0) {
      S.boot -= dt; S.pitch = damp(S.pitch, -.25, 4, dt); const k = Math.sin(S.boot * 22) > 0 ? 1 : .1; S.ledM.color.setRGB(5 * k, 2.6 * k, .1); S.glow.material.opacity = k; S.glow.material.color.setRGB(1.5, .8, .1); if (S.boot <= 0) { S.glass.visible = false; const p = this.P, a = G.arena && G.arena.solids; if (p) { p.broken = false; p.hp = undefined; if (p.solid) { p.solid.broken = false; if (a && !p._away && !a.includes(p.solid)) a.push(p.solid); } } S.glow.material.color.setRGB(1.6, .12, .08); }
    } else { const deaf = G.wifiOff || (G.learn && G.learn.blindT > 0), k = deaf ? .12 : .75 + .25 * Math.sin(S.lensM.uniforms.t.value * 3.2); S.ledM.color.setRGB(6 * k, .25 * k, .15 * k); S.glow.material.opacity = k; S.lensM.uniforms.on.value = deaf ? 0 : 1; }
    S.neck.rotation.y = S.yaw; S.head.rotation.x = S.pitch;
    const lc = G.livecam; if (lc && lc.texture && S.scr.material.map !== lc.texture) { const m = S.scr.material, first = !m.map; m.map = lc.texture; if (first) { m.color.setRGB(1, 1, 1); m.needsUpdate = true; } } S.scr.visible = live;
  },
};
