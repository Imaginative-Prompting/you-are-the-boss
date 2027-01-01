// Iris leaves an editable vector stroke between her planted steps. It
// follows actual travel, so a canceled lunge leaves an unfinished line.
import * as THREE from 'three';

export function build(r, p) {
  if (p.id !== 2) return;
  const ends = new THREE.Vector4();
  const alpha = {value: 0};
  const mat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, toneMapped:false,
    side:THREE.DoubleSide, forceSinglePass:true,
    uniforms:{ends:{value:ends}, alpha},
    vertexShader:`
      uniform vec4 ends;
      varying vec2 q;
      varying float span;
      void main() {
        vec2 delta = ends.zw - ends.xy;
        span = max(.01, length(delta));
        vec2 forward = delta / span;
        q = vec2(position.x, uv.y*(span + .68) - .34);
        vec2 world = ends.xy + forward*q.y + vec2(-forward.y,forward.x)*(q.x+.28);
        gl_Position = projectionMatrix * viewMatrix * vec4(world.x,.016,world.y,1.);
      }
    `,
    fragmentShader:`
      uniform float alpha;
      varying vec2 q;
      varying float span;
      float line(float d, float width) {
        float aa=clamp(fwidth(d)*.7,.006,.056);
        return 1.-smoothstep(width-aa,width+aa,abs(d));
      }
      void main() {
        float t=clamp(q.y/span,0.,1.);
        float bend=min(.27,.18*span);
        float off=4.*bend*t*(1.-t);
        float dist=length(vec2(q.x-off,q.y-span*t));
        float nib=line(dist,.025);
        float wash=line(dist,.112);
        // Fold at the midpoint. Each end has a square anchor and a round
        // control handle lying on the tangent of the quadratic curve.
        vec2 p=vec2(q.x,min(q.y,span-q.y));
        float square=max(abs(p.x),abs(p.y));
        float anchor=line(square-.10,.023);
        vec2 h=vec2(4.*bend,span)*min(.33,.82/span);
        float k=clamp(dot(p,h)/dot(h,h),0.,1.);
        float wire=line(length(p-k*h),.013);
        float knob=line(length(p-h),.064);
        float fill=1.-smoothstep(.05,.087,square);
        float opacity=max(max(anchor,knob),max(wire*.62,nib+.21*wash));
        vec3 ink=mix(vec3(.88,.019,.34),vec3(2.,.32,1.2),nib);
        ink=mix(ink,vec3(1.55,.92,1.44),max(knob,anchor));
        ink=mix(ink,vec3(.12,.008,.08),fill);
        gl_FragColor=vec4(ink,alpha*max(fill,opacity));
        #include <colorspace_fragment>
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
  mesh.renderOrder = 7;
  mesh.visible = mesh.frustumCulled = false;
  mesh.name = 'Editable path';
  r.effects.add(mesh);
  r.ink = {mesh, ends, alpha, strike:null, drawn:0};
}

export function animate(r, p, f) {
  const a = r.ink;
  if (!a) return;
  a.mesh.visible = false;
  if (f.fresh || f.state.mode !== 'fight') {
    a.strike = null;
    a.drawn = 0;
    return;
  }
  const e = f.enemy;
  const s = f.action === 'attack' && e.strike;
  const x = e.x, z = e.z;
  if (s && s.lunge > 1.5) {
    if (s !== a.strike) {
      a.strike = s;
      a.ends.set(x,z,x,z);
      a.drawn = 0;
    }
    if (f.t <= s.windup + .1) {
      a.ends.z = x;
      a.ends.w = z;
      a.drawn = Math.min(1, Math.hypot(x-a.ends.x,z-a.ends.y)*1.3);
    }
  }
  if (a.drawn <= .08) return;
  const fading = !s || f.t > s.windup;
  if (fading) a.drawn = Math.max(0,a.drawn-f.dt*1.65);
  a.alpha.value = a.drawn*.82;
  a.mesh.visible = true;
}
