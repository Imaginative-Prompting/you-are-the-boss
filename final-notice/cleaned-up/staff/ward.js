// The founder's seal. Six glass wedges share one draw and one virtual
// engraving. They separate at the strike only when the blade actually blocks.
import * as T from 'three';
import { emblemContours } from '../arena/emblem.js';

const TAU = 2 * Math.PI;
const clamp = t => Math.min(1, Math.max(0, t));

// Convert the four convex pieces of the half-emblem into inward edge planes.
// The mirrored half uses the same planes. No image or offscreen pass.
const planes = [];
for (const contour of emblemContours.slice(0,4)) {
  const polygon = contour.map(([x,y])=>new T.Vector2((x-50)*.01,(30-y)*.01));
  for (let j=0;j<4;j++) {
    const a = polygon[j], b = polygon[(j+1)%4];
    const n = new T.Vector2(b.y-a.y,a.x-b.x).normalize();
    planes.push(new T.Vector3(n.x,n.y,-n.dot(a)));
  }
}

export function build(r) {
  const pos = [];
  for (let i=0;i<6;i++) {
    const a = TAU*(i+.5)/6;
    pos.push(0,0,a);
    for (const edge of [a-TAU/12,a+TAU/12])
      pos.push(1.33*Math.cos(edge),1.33*Math.sin(edge),a);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const uniforms = {
    crest:{value:planes}, center:{value:new T.Vector3()},
    right:{value:new T.Vector3()}, up:{value:new T.Vector3()},
    age:{value:0}, burst:{value:0}
  };
  const material = new T.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, toneMapped:false,
    side:T.DoubleSide, forceSinglePass:true,
    vertexShader:`
      uniform vec3 center, right, up;
      uniform float age, burst;
      varying vec2 p;
      void main() {
        p = position.xy;
        float a = position.z;
        vec2 normal = vec2(cos(a),sin(a));
        vec2 tangent = vec2(-normal.y,normal.x);
        vec2 local = p - normal*.54;
        float spread = (1.-pow(1.-burst,1.75));
        float rotation = burst*(2.2 + 1.4*cos(a*2.));
        vec2 j = vec2(cos(rotation)*dot(local,normal),dot(local,tangent));
        j.x += .54 + spread*(.49+.11*sin(a*2.));
        vec2 xy = normal*j.x + tangent*(j.y+spread*.14);
        xy.y -= burst*burst*.4;
        float z = sin(rotation)*dot(local,normal)+.24*sin(3.*a)*spread;
        float span = .61*(.47+.53*smoothstep(0.,.085,age))*(1.-.24*burst);
        vec3 pos = center + span*(xy.x*right+xy.y*up+z*cross(right,up));
        gl_Position = projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`
      uniform vec3 crest[16];
      uniform float age, burst;
      varying vec2 p;
      float line(float d, float w, float aa) {
        return 1.-smoothstep(w,w+aa,abs(d));
      }
      void main() {
        float r = length(p);
        float aa = clamp(fwidth(r),.003,.041);
        if (r>1.13) discard;
        vec3 st = vec3(-abs(p.x),p.y,1.);
        float mark = -1.;
        for(int k=0;k<16;k+=4) {
          vec4 edges=vec4(dot(crest[k],st),dot(crest[k+1],st),
                          dot(crest[k+2],st),dot(crest[k+3],st));
          mark=max(mark,min(min(edges.x,edges.y),min(edges.z,edges.w)));
        }
        float emblem = smoothstep(-aa,aa,mark);
        float a = atan(p.y,p.x+.00001);
        float face = 1.-smoothstep(.76,.94,r);
        float rim = line(r-.83,.018,aa)+line(r-.62,.008,aa);
        float bevel = max(0.,1.-abs(r-.83)*6.);
        float ticks = smoothstep(.19,.71,cos(30.*(a+age*.81)));
        float trim = line(r-.712,.022,aa)*ticks;
        float gem = abs(fract(6.*a/6.2831853+.5)-.5);
        float gold = max(line(r-.961,.009,aa)*smoothstep(.11,.16,gem),
                         1.-smoothstep(.078,.082+aa,abs(r-.961)+1.47*gem));
        vec3 cyan = vec3(.04,1.16,1.45);
        vec3 gilt = vec3(1.74,.91,.24);
        float glint = pow(max(0.,cos(2.*a+age*9.)),8.);
        float fracture = smoothstep(0.,.07,burst)*(1.-smoothstep(.08,.55,burst));
        vec3 ink = vec3(.006,.038,.091) + cyan*(rim + .27*bevel*bevel);
        ink += gilt*(gold+.62*trim);
        ink += cyan*emblem*(.88+.3*p.y) + .89*glint*rim + fracture*vec3(.45,.85,1.);
        float alpha = clamp(.29*face+.29*bevel+rim+trim+gold+.63*emblem,0.,1.);
        alpha *= 1.-smoothstep(.11,.94,burst);
        gl_FragColor = vec4(ink,alpha);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new T.Mesh(geometry,material);
  mesh.name = 'Noel • co-founder seal';
  mesh.visible = mesh.frustumCulled = false;
  mesh.renderOrder = 12;
  r.effects.add(mesh);
  r.ward = {mesh, uniforms, brokenAt:null, last:-1};
}

export function animate(r,p,f) {
  const {enemy:e,t} = f;
  const w = r.ward;
  if (!w) return;
  const {mesh,uniforms:u} = w;
  const guarding = f.action==='attack' && e.strike?.style==='guard';
  const active = guarding && e.parry && e.stamina>=24;
  if (f.fresh || t<w.last || !guarding || active) w.brokenAt = null;
  w.last = t;
  if (guarding && e.riposte && w.brokenAt===null) w.brokenAt=t;
  const broken = w.brokenAt!==null;
  const fraction = broken ? clamp((t-w.brokenAt)/.245) : 0;
  mesh.visible = active || (broken && fraction < .94);
  if (!mesh.visible) return;
  u.age.value = t;
  u.burst.value = fraction;
  // Anchor to the planted stance. Once the shield breaks, leave the
  // splinters at the point of contact while Noel advances through them.
  if (!broken || !fraction) {
    const x=Math.sin(e.yaw), z=Math.cos(e.yaw);
    u.center.value.set(e.x-.84*x,1.09,e.z-.84*z);
    u.right.value.set(-z,0,x);
    u.up.value.set(.36*x,.933,.36*z);
  }
}
