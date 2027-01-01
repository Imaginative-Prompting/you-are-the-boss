// Air and glass in the boardroom. Each layer uses one draw.
// The particles and light shafts are in world space, including on the call.
import * as T from 'three';
import { SUN } from '../arena/sky.js';

const BAY = Math.PI / 8;

function material(uniforms,vertexShader,fragmentShader,options={}) {
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    toneMapped:false, uniforms, vertexShader, fragmentShader, ...options
  });
}

function ribbons() {
  const points=[],uv=[],properties=[],indices=[];
  return {
    add(x,y,z,...props) {
      const base=points.length/3;
      for(let i=0;i<4;i++) {
        points.push(x,y,z);
        uv.push(i%2?1:-1,i>=2?1:-1);
        properties.push(...props);
      }
      indices.push(base,base+1,base+2,base+2,base+1,base+3);
    },
    finish() {
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setAttribute('parameters',new T.Float32BufferAttribute(properties,properties.length*3/points.length));
      g.setIndex(indices);
      return g;
    }
  };
}

// Project a small bundle through each window, missing the lift, piers, and
// glazing bars. Perpendicular to the light and the view, each soft section
// approximates integrated scattering without depth copies or full-screen fog.
function sunlight(u,random) {
  const rays=ribbons();
  for(let i=5;i<=12;i++) {
    if(i===8) continue;
    for(const pane of [-1,0,1]) {
      if((i===7 && pane===1)||(i===9 && pane===-1)) continue;
      const a=(i+pane/3)*BAY;
      const x=18.66*Math.sin(a), z=18.66*Math.cos(a);
      const incidence=(x*SUN.x+z*SUN.z)/19;
      if(incidence<.25) continue;
      const length=incidence*(15+random()*10);
      const y=3.9+random()*4.55;
      const energy=.045+random()*.042;
      rays.add(x,y,z,length,.8+random()*.64,energy);
      rays.add(x,y-.29,z,length*.86,.18+random()*.21,energy*.51);
      // Lower beams break across the trees and the perimeter desks.
      if(i>=7 && i<12 && pane!==0) {
        const low=2.76+.45*Math.sin(i*6.3+pane*2.9);
        rays.add(x,low,z,length*.73,.74,energy*.53);
      }
      if(random()>.48) rays.add(x,y+2.6,z,length*.84,1.03,energy*.62);
    }
  }
  const mat=material(u,/*glsl*/`
    uniform vec3 sun;
    attribute vec3 parameters;
    varying vec2 tile;
    varying vec3 pos;
    varying float energy;
    void main() {
      vec3 n=cross(sun,cameraPosition-position);
      float distanceToRay=max(length(n),.001);
      // Trim the near-transparent tails and taper the ribbon as the
      // camera crosses the ray. It otherwise fills the screen edge-on.
      float t=.4075*(1.+uv.y);
      float taper=smoothstep(.22,2.35,distanceToRay);
      tile=vec2(uv.x,t);
      pos=position-sun*t*parameters.x+
          n/distanceToRay*uv.x*parameters.y*(1.+.85*t)*.835*sqrt(taper);
      energy=parameters.z*taper;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }
  `,/*glsl*/`
    uniform vec3 sun;
    uniform float phase,shafts;
    varying vec2 tile;
    varying vec3 pos;
    varying float energy;
    void main() {
      vec3 dir=pos-cameraPosition;
      float depth=length(dir);
      float forward=max(dot(sun,dir)/max(.01,depth),0.);
      float phaseFn=.28+.72*(forward*forward)*(forward*forward);
      float width=max(0.,1.-tile.x*tile.x);
      float life=(1.-tile.y)*(1.-smoothstep(.52,.815,tile.y))*smoothstep(0.,.24,tile.y);
      float opacity=energy*shafts*width*width*life*phaseFn;
      opacity*=smoothstep(.4,4.5,depth)*smoothstep(.06,1.25,pos.y);
      vec3 color=mix(vec3(1.,.49,.18),vec3(.76,.22,.21),phase);
      gl_FragColor=vec4(color,opacity);
      #include <colorspace_fragment>
    }
  `,{side:T.DoubleSide,forceSinglePass:true});
  const mesh=new T.Mesh(rays.finish(),mat);
  mesh.name='Latticed sunlight';
  mesh.renderOrder=-85;
  return mesh;
}

// A pressure front lifts dust outward from a blow. In The Cloud gravity
// changes sign and the glints become luminous little ascending lozenges.
function suspended(u,random) {
  const points=[],tags=[];
  for(let i=0;i<1480;i++) {
    const r=Math.sqrt(random())*17.8, a=2*Math.PI*random();
    points.push(r*Math.sin(a),random()*9.2,r*Math.cos(a));
    tags.push(random(),random(),random());
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('tag',new T.Float32BufferAttribute(tags,3));
  const mat=material(u,/*glsl*/`
    uniform float time,phase,lift,resolution;
    uniform vec3 sun;
    uniform vec4 wave[3], charge;
    attribute vec3 tag;
    varying vec3 color;
    varying float visibility;
    void main() {
      float flutter=time*(.38+.27*tag.y)+tag.x*44.;
      vec3 center=position;
      center.y=mod(position.y+(lift*.94-time*.066)*(.52+tag.z),9.2);
      center.xz+=vec2(sin(flutter),cos(flutter*.54+position.x))*.34;
      // A held branch winds the nearest flecks inward. The moment of
      // commitment unwinds them, just before the radial pressure wave.
      vec3 offset=center-charge.xyz;
      float pull=charge.w*(1.-smoothstep(1.,6.5,length(offset)));
      vec3 p=center+pull*(vec3(offset.z,.32,-offset.x)*.42-offset*.32);
      float shine=pull*.54;
      for(int i=0;i<3;i++) {
        vec3 v=p-vec3(wave[i].x,1.,wave[i].y);
        float r=max(length(v),.02);
        float front=abs(r-12.5*wave[i].z);
        float kick=(1.-smoothstep(.1,3.4,front))*wave[i].w;
        p+=(v/r+vec3(0.,.42,0.))*kick*.56;
        shine+=kick;
      }
      vec4 eye=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*eye;
      float depth=max(-eye.z,.05);
      float facing=max(0.,dot(normalize(p-cameraPosition),sun));
      float spark=pow(max(.0,sin(2.1*flutter+tag.z*83.)),24.);
      float gold=pow(tag.y,5.);
      float forward=.4+.6*pow(facing,3.);
      float focus=smoothstep(.85,2.1,depth)*(1.-smoothstep(14.,30.,depth));
      float silhouette=smoothstep(.12,1.,center.y)*(1.-smoothstep(8.,9.2,center.y));
      float scale=(.027+.027*gold+.025*phase+.018*shine)*.5*projectionMatrix[1][1];
      float footprint=resolution*scale/depth;
      gl_PointSize=clamp(footprint,2.,22.);
      float peak=(.075+.36*gold+.32*spark+shine*.8)*forward+phase*(.18+.2*gold);
      visibility=peak*focus*silhouette*min(1.,footprint*.52);
      color=mix(vec3(1.48,.95,.46),vec3(1.,.75,.57),tag.z);
      color=mix(color,vec3(2.35,1.14,.32),phase);
    }
  `,/*glsl*/`
    uniform float phase;
    varying vec3 color;
    varying float visibility;
    void main() {
      vec2 p=abs(gl_PointCoord*2.-1.);
      float disk=max(0.,1.-dot(p,p));
      float diamond=max(0.,1.-p.x*1.84-p.y);
      float core=mix(disk*disk,diamond*(1.5+.52*diamond)+.13*disk*disk,phase);
      gl_FragColor=vec4(color,core*visibility);
      #include <colorspace_fragment>
    }
  `);
  const motes=new T.Points(g,mat);
  motes.onBeforeRender=renderer=>{
    u.resolution.value=renderer.getRenderTarget()?.height || renderer.domElement.height;
  };
  motes.name='Airborne gold';
  motes.renderOrder=4;
  return motes;
}

// Analytic sun coverage. Evaluate at draw time so photo mode and the live
// broadcast get independent flare and eclipse positions, even on a pause.
const smooth=T.MathUtils.smoothstep;
const disk=new T.Vector4();
function exposure(camera,state) {
  disk.set(SUN.x,SUN.y,SUN.z,0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  if(disk.w<.01) return 0;
  const axis=Math.max(Math.abs(disk.x/disk.w),Math.abs(disk.y/disk.w));
  const onScreen=1-smooth(axis,.94,1.05);
  if(!onScreen) return 0;
  const c=camera.position;
  const slope=SUN.x**2+SUN.z**2;
  const k=c.x*SUN.x+c.z*SUN.z;
  const discriminant=k*k-slope*(c.x*c.x+c.z*c.z-19*19);
  if(discriminant<0) return 0;
  const t=(Math.sqrt(discriminant)-k)/slope;
  if(t<.05) return 0;
  const x=c.x+t*SUN.x,y=c.y+t*SUN.y,z=c.z+t*SUN.z;
  const aperture=.044*t;
  const theta=Math.atan2(x,z)+Math.PI*2;
  const bay=Math.floor(theta/BAY);
  const tangent=(theta/BAY-bay-.5)*19*BAY;
  const shift=(bay%8===0 ? .95 : bay%8===7 ? -.95 : 0)*(1-smooth(y,6.8,9.44));
  // Fraction of the disc behind an edge or a glazing bar.
  function shadow(offset,radius) {
    const d=Math.abs(offset);
    return smooth(radius-d,-aperture,aperture)-smooth(-radius-d,-aperture,aperture);
  }
  let amount=onScreen*smooth(y,.3-aperture,.3+aperture)*(1-smooth(y,12.4-aperture,12.4+aperture));
  amount*=1-shadow(tangent-shift,.265);
  amount*=1-shadow(Math.abs(tangent)-19*BAY/3,.051);
  amount*=1-shadow(y-9.44,.115);
  if(z<-14) {
    const liftT=(-16.3-c.z)/SUN.z;
    if(liftT>0) {
      const dx=Math.abs(c.x+SUN.x*liftT),dy=c.y+SUN.y*liftT;
      const silhouette=dx<2.5?7.4-.25*dx*dx:5.6;
      amount*=1-(1-smooth(dx,4.04-aperture,4.04+aperture))*(1-smooth(dy,silhouette-aperture,silhouette+aperture));
    }
  }
  // Quickly attenuate the off-axis ghosts as the sun crosses a silhouette.
  function eclipsed(actor,h,r) {
    if(!actor) return;
    const ax=actor.x-c.x,ay=h-c.y,az=actor.z-c.z;
    const d=ax*SUN.x+ay*SUN.y+az*SUN.z;
    if(d<=0 || d>t) return;
    const radius=.044*d+.05;
    amount*=smooth(Math.sqrt(Math.max(0,ax*ax+ay*ay+az*az-d*d)),r-radius,r+radius);
  }
  eclipsed(state.boss,state.phase===2?2.2:1.41,state.phase===2?1.25:.83);
  eclipsed(state.enemy,1.1,.56);
  return amount;
}

function optics(u,ctx) {
  const g=ribbons();
  // Along the optical axis, several faint internal reflections of the iris.
  // axis position, width, height, shape, intensity, red, green, blue.
  g.add(1,.7,.7,0,.39,1,.49);
  g.add(1,1.36,.038,1,.57,1,.5);
  g.add(1,.61,.016,1,.6,1,.83);
  g.add(.71,.022,.022,2,.065,1,.68);
  g.add(.60,.064,.064,2,.018,1,.39);
  g.add(.46,.011,.011,2,.058,.61,.66);
  g.add(.415,.035,.035,2,.033,.31,.66);
  g.add(-.36,.092,.092,2,.019,.24,.48);
  g.add(-.72,.042,.042,2,.027,.91,.49);
  g.add(-1.25,.28,.28,3,.021,1,.41);
  const mat=material(u,/*glsl*/`
    attribute vec4 parameters;
    varying vec2 local;
    varying vec4 style;
    uniform vec3 projected;
    void main() {
      local=uv;
      style=parameters;
      if(projected.z<=0.) {
        gl_Position=vec4(2.,2.,0.,1.);
        return;
      }
      float invAspect=projectionMatrix[0][0]/projectionMatrix[1][1];
      vec2 p=projected.xy*position.x+uv*position.yz*vec2(invAspect,1.);
      gl_Position=vec4(p,0.,1.);
    }
  `,/*glsl*/`
    varying vec2 local;
    varying vec4 style;
    uniform vec3 projected;
    uniform float phase;
    void main() {
      vec2 p=abs(local);
      float intensity;
      if(style.x<.5) {
        float rr=dot(p,p);
        intensity=max(0.,1.-rr)/(1.+rr*24.);
      } else if(style.x<1.5) {
        float a=1.-p.x;
        intensity=a*a*(1.-p.y)/(1.+p.y*28.);
      } else {
        float iris=max(p.x,dot(vec2(.5,.866025),p));
        float radius=mix(iris,length(p),.47);
        float edge=smoothstep(.66,.84,radius);
        intensity=(1.-smoothstep(.84,.91,radius))*(style.x>2.5?edge:.45+.55*edge);
      }
      vec3 color=vec3(style.zw,1.12-style.z);
      color=mix(color,vec3(1.,.29,.095),phase*.42);
      gl_FragColor=vec4(color,intensity*style.y*projected.z);
      #include <colorspace_fragment>
    }
  `,{depthTest:false});
  const mesh=new T.Mesh(g.finish(),mat);
  mesh.name='Solar corona and iris ghosts';
  mesh.renderOrder=260;
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const value=exposure(camera,ctx.state)*(ctx.state.reduceFX ? .44 : 1);
    const projected=u.projected.value;
    if(value>0) projected.set(disk.x/disk.w,disk.y/disk.w,value);
    else projected.set(0,0,0);
  };
  return mesh;
}

// The opening camera catches a specular reflection on the curved visor.
// In the call it lands on the consonant at the end of "PDF".
function visorGlint(ctx) {
  const pulse={value:0}, center={value:new T.Vector3()};
  const mat=material({pulse,center},/*glsl*/`
    uniform float pulse;
    uniform vec3 center;
    varying vec2 p;
    void main() {
      p=position.xy;
      vec4 v=viewMatrix*vec4(center,1.);
      v.xy+=p*vec2(.29,.068)*(.62+.38*pulse);
      gl_Position=projectionMatrix*v;
    }
  `,/*glsl*/`
    uniform float pulse;
    varying vec2 p;
    void main() {
      vec2 d=abs(p);
      float r=length(d*vec2(4.26,1.));
      float glow=max(0.,1.-r)/(1.+r*r*33.);
      float horizontal=pow(1.-d.x,2.)*exp(-d.y*46.);
      float vertical=pow(1.-d.y,3.)*exp(-d.x*174.);
      vec3 light=vec3(3.4,1.81,.36)*glow;
      light+=vec3(3.,2.43,1.72)*(horizontal+.72*vertical);
      gl_FragColor=vec4(light,pulse);
      #include <colorspace_fragment>
    }
  `,{depthTest:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  mesh.renderOrder=261;
  mesh.visible=false;
  mesh.name='Executive polish';
  function update() {
    const {mode,modeTime,reduceFX}=ctx.state;
    const head=ctx.bossRig?.head;
    mesh.visible=false;
    if(!head || reduceFX || (mode!=='menu' && mode!=='intro')) return;
    const t=mode==='menu' ? (modeTime%10.2-2.3)/.37 : (modeTime-4.68)/.25;
    if(t<=-1 || t>=1) return;
    pulse.value=smooth(t,-1,0)*(1-smooth(t,0,1));
    const a=.45+t*.23;
    const x=Math.sin(a);
    center.value.set(-.104*x,.105+.012*x*x,-.132*Math.cos(a)*(1+.24*x*x))
      .applyMatrix4(head.matrixWorld);
    mesh.visible=true;
  }
  return {mesh,update};
}

export function init(ctx) {
  let seed=248138;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const waves=Array.from({length:3},()=>new T.Vector4(0,0,10,0));
  const u={
    sun:{value:SUN},time:{value:0},lift:{value:0},phase:{value:ctx.state.phase===2?1:0},
    resolution:{value:1080},wave:{value:waves},projected:{value:new T.Vector3()},
    shafts:{value:4.3},charge:{value:new T.Vector4(0,0,0,0)}
  };
  const glint=visorGlint(ctx);
  const layers=[sunlight(u,random),suspended(u,random),optics(u,ctx),glint.mesh];
  for(const layer of layers) {
    layer.frustumCulled=false;
    layer.matrixAutoUpdate=false;
    ctx.scene.add(layer);
  }
  let latest=0;
  function pressure(x,z,energy) {
    if(!Number.isFinite(x+z)) return;
    waves[latest].set(x,z,0,ctx.state.reduceFX?energy*.44:energy);
    latest=(latest+1)%waves.length;
  }
  const remove=[
    ctx.on('strike',({x,z,index,phase})=>pressure(x,z,index ? .44 : phase===2 ? .96 : .78)),
    ctx.on('phase',()=>{
      const b=ctx.state.boss;
      if(b) pressure(b.x,b.z,1.84);
    }),
    ctx.on('duel',()=>{
      for(const w of waves) w.set(0,0,10,0);
      u.phase.value=ctx.state.phase===2?1:0;
      u.charge.value.w=0;
    })
  ];
  return {
    update(dt) {
      if(ctx.state.paused) return;
      glint.update();
      u.time.value+=dt;
      u.phase.value=T.MathUtils.damp(u.phase.value,ctx.state.phase===2?1:0,5,dt);
      u.lift.value+=dt*u.phase.value;
      const {boss,mode,phase,reduceFX}=ctx.state;
      const pulling=mode==='fight' && boss?.move && !boss.released && !reduceFX;
      const target=pulling ? (boss.charge||0) : 0;
      const field=u.charge.value;
      const strength=T.MathUtils.damp(field.w,target,target>0?4.2:14,dt);
      if (boss) field.set(boss.x,phase===2?2.4:1.35,boss.z,strength);
      const intensity=mode==='fight'?3.75:5.3;
      u.shafts.value=reduceFX?2.4:intensity;
      for(const w of waves) {
        w.z+=dt;
        w.w*=Math.exp(-1.23*dt);
      }
    },
    dispose() {
      for(const unsubscribe of remove) unsubscribe?.();
      for(const layer of layers) {
        layer.removeFromParent();
        layer.material.dispose();
        layer.geometry.dispose();
      }
    }
  };
}

