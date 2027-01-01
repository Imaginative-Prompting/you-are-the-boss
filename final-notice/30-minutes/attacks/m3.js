import { makeBadge } from './badge.js'

// Recall. The silk knot opens into a whip, drawing the employee back to the office.
// Surface coordinates are measured from the tip so that its embroidery stays put
// as the CEO feeds out more silk.
const TAU = Math.PI * 2
const clamp = n => Math.max(0, Math.min(1, n))
function ease(a,b,t) {
  const f = clamp((t-a)/(b-a))
  return f*f*(3-2*f)
}
const silkVertex = `
  varying vec2 vUv;
  varying vec3 vEye;
  varying vec3 vNormal;
  void main(){
    vUv = uv;
    vec4 view = modelViewMatrix * vec4(position,1.);
    vEye = -view.xyz;
    vNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * view;
  }`
const silkFragment = `
  varying vec2 vUv;
  varying vec3 vEye;
  varying vec3 vNormal;
  uniform float flare,clockTime,light;
  // Anisotropic sheen across the folds, brass trim and a woven triple chevron.
  float stroke(float q,float width){
    float a=max(fwidth(q),.001);
    return 1.-smoothstep(width-a,width+a,abs(q));
  }
  void main(){
    float x=abs(vUv.x);
    float y=vUv.y;
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(vEye);
    float glint=abs(dot(n,normalize(vec3(.35,.85,.74))));
    float f=pow(1.-abs(dot(eye,n)),2.);
    float shine= .15 + .4*glint + 1.8*pow(glint,12.) + f;
    vec3 plum=vec3(.048,.001,.022) + vec3(.21,.013,.043)*shine;
    vec3 amber=vec3(1.,.5,.081);
    vec3 gold=amber*(.57+shine)+vec3(.34,.27,.16)*pow(glint,12.);
    // Broad diagonals with a gold selvedge. The blade terminates with the
    // same three chevrons as the miniature tie on the physical suit.
    float slant=y-.166*x;
    float chevron=max(max(stroke(slant-.35,.044),stroke(slant-.53,.032)),stroke(slant-.69,.024));
    float point=abs(y-.19)+x*.19;
    float pin=max(stroke(y-1.83,.038),stroke(abs(y-1.83)+x*.234,.094));
    float stripe=max(chevron,max(pin,stroke(point,.111)));
    float thread=max(stroke(x-.948,.047),stroke(x-.81,.018));
    float diag=fract((y+.32*vUv.x)*1.47);
    float bar=stroke(diag-.50,.125)*smoothstep(.75,1.,y);
    float piping=stroke(diag-.258,.022)*smoothstep(.75,1.,y);
    vec3 body=mix(plum,gold*.66,bar);
    vec3 c=mix(body,gold,clamp(thread+stripe+piping,0.,1.));
    c+=amber*(.54+light*.5)*thread;
    float tip=exp(-7.*y);
    c+=vec3(2.28,1.21,.41)*flare*(thread*.54+stripe*.18+tip*.42);
    c+=vec3(.021,.001,.009)*light;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

// A ruled surface with a crease down its centre. Parallel transport keeps the
// two hems from switching sides as the ribbon turns in on itself.
function ribbon(T,parent,N,M,material,order=0) {
  const geo = new T.BufferGeometry(), count=(N+1)*(M+1)
  const xyz = new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  const norm = new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
  const ix=[]
  for(let i=0; i<N; i++)for(let k=0; k<M; k++) {
    const p=i*(M+1)+k
    ix.push(p,p+1,p+M+1,p+1,p+M+2,p+M+1)
  }
  geo.setAttribute('position',xyz)
  geo.setAttribute('normal',norm)
  geo.setAttribute('uv',uv)
  geo.setIndex(ix)
  const mesh=new T.Mesh(geo, material)
  mesh.frustumCulled=false
  mesh.renderOrder=order
  parent.add(mesh)
  const nodes=Array.from({length:N+1},()=>new T.Vector3())
  const tangent=new T.Vector3(), side=new T.Vector3(), across=new T.Vector3()
  const normal=new T.Vector3(), point=new T.Vector3(), n=new T.Vector3()
  function bend(width,twist) {
    let d=0
    for(let i=N;i>=0;i--) {
      const u=i/N, axis=nodes[i]
      if(i<N) d+=axis.distanceTo(nodes[i+1])
      tangent.subVectors(nodes[Math.min(i+1,N)],nodes[Math.max(i-1,0)]).normalize()
      if(i===N) {
        side.set(.28,.4,1).cross(tangent)
        if(side.lengthSq()<.02) side.set(0,1,0)
      }
      side.addScaledVector(tangent,-tangent.dot(side)).normalize()
      across.copy(side).applyAxisAngle(tangent,twist(u,d))
      normal.crossVectors(across,tangent)
      const w = width(u,d)
      for(let k=0;k<=M;k++){
        const a=k*2/M-1, v=i*(M+1)+k
        point.copy(axis).addScaledVector(across,a*w).addScaledVector(normal,-a*a*w*.27)
        n.copy(normal).addScaledVector(across,.54*a).normalize()
        xyz.setXYZ(v,point.x,point.y,point.z)
        norm.setXYZ(v,n.x,n.y,n.z)
        uv.setXY(v,a,d)
      }
    }
    xyz.needsUpdate=norm.needsUpdate=uv.needsUpdate=true
  }
  return {mesh,bend,nodes}
}

// The thread comes off its spool when thrown and is pulled taut on contact.
// View-space extrusion keeps all three golden fibres readable even when the
// camera is looking down the straightened ribbon from behind the actor.
function embroidery(T,group,uniforms,N){
  const geometry=new T.BufferGeometry(),count=3*(N+1)*2
  const attr=(name,n)=>{
    const a=new T.BufferAttribute(new Float32Array(count*n),n)
    geometry.setAttribute(name,a)
    return a
  }
  const xyz=attr('position',3).setUsage(T.DynamicDrawUsage)
  const tangent=attr('along',3).setUsage(T.DynamicDrawUsage)
  const uvs=attr('stitch',3), idx=[]
  for(let j=0;j<3;j++)for(let k=0;k<=N;k++){
    const i=2*(j*(N+1)+k)
    uvs.setXYZ(i,-1,k/N,j)
    uvs.setXYZ(i+1,1,k/N,j)
    if(k<N)idx.push(i,i+1,i+2,i+1,i+3,i+2)
  }
  geometry.setIndex(idx)
  const filament=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 along,stitch;
      varying vec3 v;
      uniform float light,flare;
      void main(){
        v=stitch;
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec2 t=(modelViewMatrix*vec4(along,0.)).xy;
        vec2 side=normalize(vec2(-t.y,t.x)+vec2(.00001));
        p.xy+=side*v.x*(.018+.007*light+.02*flare);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform float light,clockTime,flare,fade;
      void main(){
        float mid=smoothstep(0.,.13,v.y)*smoothstep(0.,.09,1.-v.y);
        float w=abs(v.x);
        float profile=.22*exp(-4.*w)+.92*exp(-84.*w*w);
        float direction=clockTime*19.+v.z*2.1;
        float intensity=.66+.27*sin(v.y*13.-direction)+.62*pow(abs(sin(v.y*21.-direction)),20.);
        vec3 tint=mix(vec3(1.1,.38,.042),vec3(1.12,.79,.31),light);
        vec3 c=tint*(1.5+2.1*light+1.6*flare);
        gl_FragColor=vec4(c,min(1.,profile*mid*fade*intensity*.62));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,filament)
  mesh.frustumCulled=false
  mesh.renderOrder=11
  group.add(mesh)
  const dir=new T.Vector3(), r=new T.Vector3(), axis=new T.Vector3()
  const path=Array.from({length:N+1},()=>new T.Vector3())
  return (nodes,t,scale,advance)=>{
    mesh.visible=scale>.02
    if(!mesh.visible)return
    for(let j=0;j<3;j++){
      for(let k=0;k<=N;k++){
        const u=k/N
        dir.subVectors(nodes[Math.min(N,k+1)],nodes[Math.max(0,k-1)]).normalize()
        if(!k) r.set(0,1,0)
        r.addScaledVector(dir,-dir.dot(r)).normalize()
        axis.crossVectors(dir,r)
        const az=5.6*u+u*u*5.4+TAU*j/3-advance
        const d=scale*Math.sin(Math.PI*u)*(.42+.08*Math.cos(18*t+j+u*9))
        path[k].copy(nodes[k]).addScaledVector(r,Math.cos(az)*d).addScaledVector(axis,Math.sin(az)*d)
      }
      for(let k=0;k<=N;k++){
        const i=2*(j*(N+1)+k),p=path[k]
        dir.subVectors(path[Math.min(N,k+1)],path[Math.max(0,k-1)]).normalize()
        xyz.setXYZ(i,p.x,p.y,p.z)
        xyz.setXYZ(i+1,p.x,p.y,p.z)
        tangent.setXYZ(i,dir.x,dir.y,dir.z)
        tangent.setXYZ(i+1,dir.x,dir.y,dir.z)
      }
    }
    xyz.needsUpdate=tangent.needsUpdate=true
  }
}

// Tiny glints fly off the same knot that marks the last instant of tracking.
function glints(T,group,uniforms) {
  const n=18, g=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
  const scale=new T.BufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',xyz)
  g.setAttribute('size',scale)
  const m=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float size;
      varying float head;
      void main() {
        vec4 p=modelViewMatrix*vec4(position,1.);
        head=step(.18,size);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(1350.*size/max(.6,-p.z),1.,255.);
      }`,
    fragmentShader:`
      uniform float flare,fade,light;
      varying float head;
      void main(){
        vec2 q=abs(2.*gl_PointCoord-1.);
        float d=q.x+q.y;
        float crossFlare=exp(-33.*q.x-5.4*q.y)+exp(-41.*q.y-3.6*q.x);
        float point=exp(-d*(4.7+12.*head));
        float halo=head*.23*exp(-length(q)*6.);
        float power=min(1.,point*1.7+halo+crossFlare*(.15+head*.55));
        vec3 c=vec3(2.4,1.38,.37)*(1.+1.2*flare+.22*light);
        gl_FragColor=vec4(c,fade*power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const sparks=new T.Points(g,m)
  sparks.frustumCulled=false
  sparks.renderOrder=12
  group.add(sparks)
  return (t,nodes,power,grip,caught)=>{
    const tip=nodes.at(-1)
    xyz.setXYZ(0,tip.x,tip.y,tip.z)
    scale.setX(0,(.18+power*.52+grip*.49)*(caught ? .69 : 1))
    for(let j=1;j<n;j++){
      const u=(j*.618034+t*1.19)%1
      const i=Math.floor((nodes.length-1)*u)
      const p=nodes[i]
      const a=j*13.73+t*9.4
      const spread=(.12+((j*47)%13)/19)*Math.sin(Math.PI*u)*(caught ? .73 : 1)
      xyz.setXYZ(j,p.x+Math.sin(a)*spread,p.y+Math.cos(a)*spread,p.z+Math.sin(a*1.6)*spread*.72)
      scale.setX(j,.011+(.016+.039*power)*Math.abs(Math.sin(j*23.2+t*10.7)))
    }
    xyz.needsUpdate=scale.needsUpdate=true
  }
}

// Return to Office. The letter from Reply All travels down the tie. Only a
// successful conversion turns the letter over and claims the employee badge.
function mail(T,group) {
  const {mesh:pass,issue}=makeBadge(T,group)
  const stamp=new T.Mesh(new T.PlaneGeometry(.54,.36),new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      void main(){
        vec2 q=abs(p);
        float edge=max(q.x,q.y);
        float seam=abs(p.y+.18-q.x);
        float paper=step(.045,seam)*max(step(.15,p.y),step(.036,abs(p.y-.08+q.x)));
        vec3 c=mix(vec3(.23,.041,.053),vec3(1.6,1.03,.43),paper);
        if(p.y>q.x-.16)c=vec3(2.1,1.75,1.14);
        if(edge>.89)c=vec3(.71,.25,.035);
        if(edge>.951)c=vec3(3.45,2.,.58);
        float d=q.x*1.5+abs(p.y+.09);
        if(d<.348)c=vec3(.24,.009,.052);
        if(d<.175)c=vec3(2.6,1.62,.51);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }))
  group.add(stamp)
  pass.visible=stamp.visible=false
  let issued=-1
  return (f,silk,tail,age,coil,caught)=>{
    const hasLetter=!!f.boss.combo && f.t>.17
    stamp.visible=hasLetter && !caught && age<.12
    pass.visible=hasLetter && caught && coil>.02
    if(stamp.visible){
      const ride=.18+.75*ease(-.45,.02,age)
      const node=silk.nodes[Math.round(ride*(silk.nodes.length-1))]
      stamp.position.copy(node)
      stamp.position.x+=.18
      stamp.position.y+=.13
      stamp.position.z+=.14
      const tilt=ease(-.091,.007,age)
      stamp.rotation.set(-.56+.2*Math.cos(11*f.t),.56+tilt*1.02,.31*Math.cos(f.t*21)+tilt*.65,'YXZ')
      stamp.scale.setScalar(ease(.17,.3,f.t)*(1-ease(.01,.12,age)))
    }
    if(pass.visible){
      const index=f.state.index|0
      if(index!==issued){issue(index);issued=index}
      pass.position.copy(tail.nodes[18])
      pass.position.x+=.12
      pass.position.y-=.045
      pass.position.z+=.11
      const flip=ease(-.018,.085,age)
      pass.scale.setScalar((.85+.28*flip)*coil)
      pass.rotation.set(-.56+.12*Math.sin(age*27),.79-(1-flip)*1.42,.23*Math.sin(age*35),'YXZ')
    }
  }
}

export function make(T,group) {
  const V=T.Vector3
  const uniforms={fade:{value:0},light:{value:0},flare:{value:0},clockTime:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,vertexShader:silkVertex,fragmentShader:silkFragment,
    side:T.DoubleSide
  })
  const N=88, silk=ribbon(T,group,N,6,material)
  const loops=ribbon(T,group,40,4,material)
  const tail=ribbon(T,group,24,6,material)
  const thread=embroidery(T,group,uniforms,N), sparks=glints(T,group,uniforms)
  const deliver=mail(T,group)
  const start=new V(), aim=new V(), wrist=new V(), waist=new V()
  const curl=new T.CatmullRomCurve3([
    start,new V(.58,1.26,-.78),new V(1.48,1.17,-.47),
    new V(2,1.42,.13),new V(2.10,2.29,.67),
    new V(1.37,3.16,.44),new V(.51,3.27,-.39),
    new V(.33,3.15,-1.61),new V(.35,2.74,-2.47)
  ])
  let caught=false,releaseTime=0
  return function update(f) {
    const {t,move,enemy,enemyX,enemyZ}=f
    const range=move.hits[0].range, age=t-move.windup
    if(f.start||age<0) caught=false
    if(f.start) releaseTime=0
    if(f.boss.held) releaseTime=t
    if(f.result==='hit' || (age>=0 && enemy.pullTimer>0)) caught=true
    const grip=ease(.065,.232,releaseTime)*(1-ease(releaseTime,releaseTime+.11,t))
    const lift=Math.sin(Math.PI*clamp((enemy.pullTimer||0)/.3))*.36
    if(caught && f.staffRig?.body) {
      f.staffRig.body.localToWorld(waist.set(0,.052,0))
      group.worldToLocal(waist)
    } else waist.set(enemyX,1.03+lift,enemyZ)
    const launch=ease(-.17,0,age)
    const grow=ease(.015,move.windup-.20,t)
    const retract=ease(.047,move.recovery-.035,age)
    const fade=ease(0,.11,t)*(1-ease(move.recovery-.118,move.recovery-.02,age))
    const impact=ease(-.056,.005,age)*(1-ease(.005,.076,age))
    const snap=ease(-.23,-.17,age)*(1-ease(-.17,-.09,age))
    const light=ease(-.33,-.08,age)*(1-ease(.1,.36,age))
    uniforms.fade.value=fade
    uniforms.clockTime.value=t
    uniforms.flare.value=impact+snap*.75
    uniforms.light.value=light
    if(f.rig?.chest) {
      f.rig.chest.localToWorld(start.set(0,.36,-.175))
      group.worldToLocal(start)
    } else start.set(0,1.6-launch*.13,-.28-launch*.28)
    const ext = caught ? 1 : 1-retract
    if(caught) aim.set(waist.x,waist.y,waist.z+.34)
    else {
      const lane=f.strikes[0] || f.zones[0]
      const angle=lane?.yaw||0
      aim.set((lane?.x||0)-Math.sin(angle)*range,1.07,(lane?.z||0)-Math.cos(angle)*range)
    }
    aim.lerpVectors(start,aim,ext)
    const slack=(.29+.38*(1-launch))*launch*(caught ? 1-.82*ease(0,.185,age) : 1)
    const recoil=caught?0:Math.sin(Math.PI*retract)
    const dodge = f.result==='roll' ? ease(-.02,.06,age)*(1-ease(.06,.25,age)) : 0
    for(let i=0; i<=N; i++) {
      const u=i/N, p=silk.nodes[i]
      curl.getPoint(u*grow,p)
      p.x += Math.sin(t*18+5*u)*u*.16
      p.y += Math.sin(t*22-6*u)*u*.12
      // Holding instead of tapping gathers the tip in the left hand.
      // This is the exact socket where Hostile Takeover grows out of it.
      if(grip>0){
        wrist.set(.79,1.46,-.52).lerp(start,1-u)
        wrist.y-=.19*Math.sin(Math.PI*u)
        p.lerp(wrist,grip)
      }
      const forward=ease(-.18+.038*u,-.021+.021*u,age)
      p.x += (start.x+(aim.x-start.x)*u-p.x)*forward
      p.y += (start.y+(aim.y-start.y)*u-p.y)*forward
      p.z += (start.z+(aim.z-start.z)*u-p.z)*forward
      // If a roll succeeded, the silk sails over their tucked shoulders.
      const clearance=clamp(1-Math.abs(p.z-enemyZ)/3.8)
      p.y+=.78*dodge*clearance*clearance*ease(0,.23,u)
      const w=Math.sin(u*Math.PI)
      p.x += w*slack*Math.sin(9*u-t*19)*1.5+recoil*Math.sin(5*u)*1.7
      p.y += w*slack*Math.cos(9*u-t*19)+recoil*(Math.sin(6*u-2)+1)*.64*ease(0,.23,u)
    }
    silk.mesh.visible=fade>.01
    if(silk.mesh.visible) silk.bend(
      (u,d)=>fade*(.092+u*u*(.208+.204*launch))*(.006+.994*clamp(d/(.3+.21*launch)))*(caught ? .64 : 1),
      (u,d)=>Math.sin(d*1.32+t*13)*.54+d*.17*(1-launch*.84)
    )
    const strength=fade*(.65+light*1.15+recoil*.45)*(caught ? .46 : 1)*(1-.85*grip)
    thread(silk.nodes,t,strength,t*12+launch*3)
    sparks(t,silk.nodes,Math.max(impact,snap),grip,caught)
    const coil=ease(-.042,.039,age)*(1-ease(.245,.356,age))
    loops.mesh.visible=caught&&coil>.01
    tail.mesh.visible=loops.mesh.visible
    if(loops.mesh.visible) {
      for(let i=0;i<=40;i++) {
        const u=i/40, az=u*TAU*2.15, r=.395+(1-coil)*.42
        loops.nodes[i].set(waist.x+r*Math.sin(az),waist.y-.17+u*.365,waist.z+r*Math.cos(az))
      }
      loops.bend((u,d)=>.088*coil,()=>0)
      // The knot slips on the final tug, leaving the pointed blade hanging
      // loose on the outside of the hip. The actor's centre stays unobstructed.
      for(let i=0;i<=24;i++){
        const u=i/24
        tail.nodes[i].copy(loops.nodes[40])
        tail.nodes[i].x+=.54*Math.sin(u*1.42)+.093*u*u*Math.sin(31*t-8*u)
        tail.nodes[i].y+=.204*Math.sin(u*3.2)-.85*u*u
        tail.nodes[i].z+=.48*u+.087*u*Math.sin(t*33+6.5*u)
      }
      tail.bend((u,d)=>coil*(.075+.164*u)*clamp(d/.228),u=>-.3+.34*Math.sin(3*u-14*t))
    }
    deliver(f,silk,tail,age,coil,caught)
  }
}
