// Pip. The second panic roll shakes loose the notes on the clipboard.
// World-space vertices keep the paper on the floor when the employee moves.
import * as T from 'three';

const count = 12;
const origin = new T.Vector3();
const {sin,cos,min,max} = Math;
const fract = n => n-Math.floor(n);

export function build(r,p) {
  if (p.id !== 0) return;
  // One gently curved page and a contact shadow in the same draw.
  const points = [-1,-1,1, 1,-1,1, 1,1,1, -1,1,1];
  const indices = [0,1,2,0,2,3];
  for(let j=0;j<=4;j++){
    const i=points.length/3, y=j*.5-1;
    points.push(-1,y,0, 1,y,0);
    if(j) indices.push(i-2,i-1,i, i,i-1,i+1);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setIndex(indices);
  const data = key => {
    const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
    g.setAttribute(key,a.setUsage(T.DynamicDrawUsage));
    return a;
  };
  const center=data('center'), spin=data('spin');
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    vertexShader:`
      attribute vec4 center, spin;
      varying vec3 uvp, ink;
      varying float opacity;
      mat2 turn(float x) {
        float c=cos(x), s=sin(x);
        return mat2(c,s,-s,c);
      }
      void main(){
        uvp=position;
        vec3 wp=center.xyz;
        float air=smoothstep(.025,.28,wp.y);
        float phase=spin.x;
        opacity=spin.w;
        vec2 q=position.xy*center.w;
        if(position.z>.5) {
          wp.xz+=q*(1.8+wp.y);
          opacity*=.42*(1.-smoothstep(.04,.85,wp.y));
          wp.y=.012;
          ink=vec3(.008,.006,.024);
        } else {
          float bend=.06+.35*air;
          vec3 page=vec3(q.x,center.w*bend*position.y*position.y,q.y);
          page.yz=turn(air*(.35+phase))*page.yz;
          page.xy=turn(air*.86*sin(phase*.8))*page.xy;
          page.xz=turn(spin.y)*page.xz;
          wp+=page;
          wp.y=max(wp.y,.022);
          vec3 color=mix(vec3(1.35,1.,.11),vec3(.16,1.03,.84),spin.z);
          ink=color*mix(.63,1.,abs(cos(phase*air)));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      varying vec3 uvp,ink;
      varying float opacity;
      void main(){
        vec2 p=uvp.xy;
        vec3 rgb=ink;
        float a=opacity;
        if(uvp.z>.5) a*=1.-smoothstep(.1,1.,dot(p,p));
        else {
          // Folded corner, adhesive strip and a hastily drawn exclamation.
          if(p.x+p.y>1.78) discard;
          float corner=smoothstep(1.48,1.51,p.x+p.y);
          rgb=mix(rgb*(1.-.19*step(.68,p.y)),.64*rgb+.31,corner);
          float aa=clamp(fwidth(p.x),.035,.24);
          float pen=length(p-vec2(.025,clamp(p.y,-.06,.51)));
          pen=min(pen,length(p-vec2(-.04,-.46)));
          rgb*=mix(.19,1.,smoothstep(.11-aa,.12+aa,pen));
        }
        gl_FragColor=vec4(rgb,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(g,mat);
  mesh.frustumCulled=mesh.visible=false;
  mesh.name='Urgent reminders';
  mesh.renderOrder=6;
  r.effects.add(mesh);
  r.stickies={mesh,center,spin,last:-10,cursor:0,pool:Array.from({length:count},()=>({life:0}))};
}

function spill(s,r,e) {
  r.weapon.localToWorld(origin.set(0,.1,-.72));
  for (let i=0;i<5;i++) {
    const n=s.cursor++;
    const a=n*2.39996;
    const paper=s.pool[n%count];
    const speed=1.2+fract(7.33*n)*1.55;
    Object.assign(paper,{
      x:origin.x,y:max(.5,origin.y),z:origin.z,
      vx:speed*cos(a)+.75*(e.rollX||0),vz:speed*sin(a)+.75*(e.rollZ||0),
      vy:1.4+1.75*fract(n*.455),theta:a,twist:a*.17,
      tint:n%3===1?1:0, width:.088+.026*fract(.77*n), life:2.32+.7*fract(.267*n)
    });
  }
}
export function animate(r,p,f) {
  const s=r.stickies;
  if(!s)return;
  if(f.fresh || f.state.mode!=='fight') {
    s.mesh.visible=false;
    s.last=-10;
    s.cursor=0;
    for(const a of s.pool)a.life=0;
    if(f.state.mode!=='fight')return;
  }
  if(f.action==='roll') {
    const start=(f.state.fightTime??f.time)-f.t;
    const delta=start-s.last;
    if(delta>.2) {
      if(delta<.8) spill(s,r,f.enemy);
      s.last=start;
    }
  }
  let shown=0;
  const dt=min(.1,f.dt||0);
  for(const a of s.pool){
    if(a.life<=0)continue;
    a.life-=dt;
    if(a.life<=0)continue;
    if(a.y>.025) {
      const drag=Math.exp(-1.73*dt);
      a.vx*=drag;
      a.vz*=drag;
      a.theta+=dt*(6+2.3*cos(a.twist));
      a.twist+=dt*3.7;
      a.vy=max(-1.16+.32*cos(a.theta),a.vy-9.81*dt);
      a.y=max(.024,a.y+a.vy*dt);
      a.x+=dt*(a.vx+sin(a.theta)*.68);
      a.z+=dt*(a.vz+cos(a.theta*.93)*.72);
    }
    s.center.setXYZW(shown,a.x,a.y,a.z,a.width);
    s.spin.setXYZW(shown,a.theta,a.twist,a.tint,min(1,a.life*2.8));
    shown++;
  }
  s.mesh.visible=shown>0;
  s.mesh.geometry.instanceCount=shown;
  if(shown) s.center.needsUpdate=s.spin.needsUpdate=true;
}
