// When a counter lands, Dex loses the better part of a bucket of range balls.
// These are cosmetic. They cannot hurt the chair or affect the combat clock.
import * as T from 'three';

const count = 12, radius = .054;
const fract = n => n - Math.floor(n);

export function build(r) {
  // A single instanced pair of quads draws a ball and its soft contact shadow.
  // Coordinates are world-space so the effect stays put as the actor rolls.
  const g = new T.InstancedBufferGeometry();
  const center = new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const spin = new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  g.setAttribute('centerSize',center.setUsage(T.DynamicDrawUsage));
  g.setAttribute('spin',spin.setUsage(T.DynamicDrawUsage));
  g.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0,
    -1,-1,1, 1,-1,1, 1,1,1, -1,1,1
  ],3));
  g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      attribute vec4 centerSize;
      attribute vec3 spin;
      varying vec3 v, stripe;
      varying float shade;
      void main(){
        v=position;
        vec3 c=centerSize.xyz;
        float size=centerSize.w;
        stripe=mat3(viewMatrix)*spin;
        shade=.75/(1.+6.*c.y);
        vec4 eye;
        if (v.z < .5) {
          vec2 offset=position.xy*size*(2.4+c.y*2.);
          eye=viewMatrix*vec4(c.x+offset.x,.012,c.z-offset.y,1.);
        } else {
          eye=viewMatrix*vec4(c,1.);
          eye.xy+=position.xy*size;
        }
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 v, stripe;
      varying float shade;
      void main(){
        float r2=dot(v.xy,v.xy);
        if(r2>=1.) discard;
        if(v.z<.5) {
          gl_FragColor=vec4(.008,.004,.012,shade*(1.-r2)*(1.-r2));
        } else {
          vec3 n=vec3(v.xy,sqrt(1.-r2));
          float light=dot(n,normalize(vec3(-.45,.78,.38)));
          float f=dot(n,stripe);
          float aa=min(.24,max(.016,fwidth(f)));
          float band=1.-smoothstep(.10-aa,.10+aa,abs(f));
          vec3 albedo=mix(vec3(1.,.985,.926),vec3(1.,.23,.055),band);
          vec3 col=albedo*(vec3(.27,.29,.4)+max(0.,light)*1.23);
          col+=vec3(1.,.82,.61)*pow(max(light,0.),20.)*.7;
          col+=vec3(.79,.58,.3)*pow(1.-n.z,2.);
          gl_FragColor=vec4(col,1.-smoothstep(.83,1.,r2));
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=mesh.visible=false;
  mesh.renderOrder=8;
  mesh.name='Mulligan';
  r.effects.add(mesh);
  r.balls={
    mesh,center,spin,was:null,hp:0,cursor:0,
    pool:Array.from({length:count},()=>({life:0}))
  };
}

function spill(s, e, amount) {
  for (let i=0; i<amount; i++) {
    const n=++s.cursor;
    const p=s.pool[n%count];
    const a=2.39996*n + e.yaw;
    const speed=1.8+fract(.347*n)*2.6;
    p.x=e.x+.28*Math.cos(a);
    p.y=.97+.09*Math.cos(13*n);
    p.z=e.z+.28*Math.sin(a);
    p.vx=speed*Math.cos(a)+(e.knockX||0)*1.5;
    p.vz=speed*Math.sin(a)+(e.knockZ||0)*1.5;
    p.vy=1.6+fract(.793*n)*2.55;
    p.life=2.8+fract(.17*n);
    p.spin=a;
  }
}

function bounce(p,b,dt) {
  p.x+=dt*p.vx;
  p.z+=dt*p.vz;
  p.vy-=11.4*dt;
  p.y+=dt*p.vy;
  if(p.y<radius) {
    p.y=radius;
    p.vy=p.vy<-.55 ? -p.vy*.59 : 0;
    const drag=p.vy?.86:1-dt*1.65;
    p.vx*=drag;
    p.vz*=drag;
  }
  // The rubber casters punt loose balls aside as the chair rolls over them.
  if(b && p.y<.23) {
    const dx=p.x-b.x,dz=p.z-b.z,d=Math.hypot(dx,dz);
    if(d<.78 && d>.001) {
      const push=((b.vx-p.vx)*dx+(b.vz-p.vz)*dz)/d;
      p.x=b.x+.78*dx/d;
      p.z=b.z+.78*dz/d;
      if(push>0) {
        p.vx+=1.48*push*dx/d;
        p.vz+=1.48*push*dz/d;
        p.vy=Math.max(p.vy,Math.min(1.8,.36*push));
      }
    }
  }
  p.spin+=dt*Math.hypot(p.vx,p.vz)/(p.y<=radius?radius:.24);
}

export function animate(r,p,f) {
  const s=r.balls, e=f.enemy;
  if(f.fresh || f.action==='seated') {
    for (const ball of s.pool) ball.life=0;
    s.hp=e.hp;
    s.was=null;
    s.cursor=0;
  }
  if(e.hp<s.hp && (s.was==='attack' || !e.hp)) spill(s,e,e.hp?5:9);
  s.was=f.action;
  s.hp=e.hp;
  let shown=0;
  const dt=Math.min(f.dt||0,.1)*(f.action==='dead'?.72:1);
  for (const ball of s.pool) {
    if(ball.life<=0) continue;
    ball.life-=dt;
    if(ball.life<=0) continue;
    for(let left=dt;left>0;left-=1/90) bounce(ball,f.boss,Math.min(left,1/90));
    const size=radius*Math.min(1,ball.life*3);
    s.center.setXYZW(shown,ball.x,ball.y,ball.z,size);
    s.spin.setXYZ(shown,.8*Math.cos(ball.spin),.8*Math.sin(ball.spin),.6);
    shown++;
  }
  s.mesh.visible=shown>0;
  s.mesh.geometry.instanceCount=shown;
  if(shown) s.center.needsUpdate=s.spin.needsUpdate=true;
}
