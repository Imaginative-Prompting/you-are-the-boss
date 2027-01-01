// THE CLOUD • an orrery winds itself down to a point, then opens into a sun.
// Time is normalized to the cut. Replaying, skipping and scrubbing the reveal
// produce the same picture without keeping any particle state between duels.
import * as T from 'three';

const TAU = 2 * Math.PI;
const {cos, sin} = Math;
const glsl = /* glsl */`
  uniform float t;
  uniform float strength;
  uniform float overtime;
  uniform float midnight;
  const float tau = 6.28318530718;
  const vec3 brass = vec3(1., .37, .052);
  const vec3 gold = vec3(1., .595, .18);
  const vec3 ivory = vec3(1., .835, .59);
  float sat(float a) {return clamp(a, 0., 1.);}
  float windowed(float a,float b,float c,float d,float x){
    return smoothstep(a,b,x)*(1.-smoothstep(c,d,x));
  }
  mat2 rot(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
  }
`;
const output = /* glsl */`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
`;
const tint = /* glsl */`
  varying vec3 radiance;
  void main(){
    gl_FragColor = vec4(radiance, 1.);
    ${output}
  }
`;

// Stroke and inlay geometry. Position.z carries the light level, allowing
// a soft gold edge and a bright filament in the same draw as the dial.
function inlays() {
  const verts = [], teeth = [], layers = [];
  let layer = 0;
  function point(x,y,value) {
    verts.push(x,y,value);
    return layers.push(layer)-1;
  }
  function connect(a,b,c,d) {teeth.push(a,b,c,c,b,d)}
  function arc(r,w,v,from=0,sweep=TAU,fade=v) {
    let prev;
    const count = Math.max(2,Math.ceil(128*sweep/TAU));
    for(let i=0; i<=count; i++){
      const a=from+i*sweep/count, c=cos(a), s=sin(a);
      const id=point(c*r,s*r,v);
      point(c*(r+w),s*(r+w),fade);
      if(i) connect(prev,prev+1,id,id+1);
      prev=id;
    }
  }
  function blade(a,r,l,width,v,wTip=width,fade=v,skew=0) {
    const c=cos(a), s=sin(a);
    const vert=(r,h,v)=>point(r*c-h*s,r*s+h*c,v);
    connect(vert(r,width,v),vert(r,-width,v),
            vert(r+l,skew+wTip,fade),vert(r+l,skew-wTip,fade));
  }
  // The twelve indices of Voss's eternal working day.
  for(const [r,w,v] of [[1,.018,1.7],[1.2,.04,1],[1.27,.01,2],
      [2.14,.016,1.45],[2.33,.016,2],[3.3,.045,1.2],[3.41,.014,2.4]]) arc(r,w,v);
  arc(3.36,.37,.45,0,TAU,0);
  arc(1.21,-.46,.52,0,TAU,0);
  for(let i=0;i<12;i++) {
    const a=TAU*i/12;
    for(let k=0;k<5;k++)
      blade(a+k*TAU/60,2.16,k?.07:.17,k?.012:.036,k?.85:3);
    blade(a,1.32,.74,.05,1.2,.0,.35);
    blade(a,2.37,.36,.0,2.7,.09);
    blade(a,2.73,.44,.09,2.7,0);
    for(const s of [-1,1]) for(let k=0;k<3;k++)
      blade(a+s*(.073+k*.038),2.44+k*.065,.32,.034,1.8,.01,1.,s*.22);
    arc(3.18,.02,.92,a+.054,TAU/12-.108);
    blade(a,3.32,.52,.04,4.,0,.1);
  }
  // Three counter-rotating tracks peel off the floor.
  for(layer=1;layer<=3;layer++){
    arc(1,.009,2.35);
    arc(1.035,.005,1.35);
    arc(1,-.1,.29,0,TAU,0);
    for(let i=0;i<6;i++) {
      const a=TAU*i/6;
      arc(.945,.028,1.28,a+.09,TAU/6-.18);
      blade(a,.88,.095,0,3,.04);
      blade(a,.975,.145,.04,3,0);
      for(let k=1;k<6;k++) blade(a+k*TAU/36,1.04,k===3?.067:.033,.007,2.);
    }
  }
  // Two variable-width expansion waves skim the floor after the cut.
  for(layer=4;layer<=5;layer++){
    arc(1,-.19,1.25,0,TAU,0);
    arc(1,.014,4.1);
    arc(1.014,.064,.8,0,TAU,0);
    arc(.92,.004,2.1);
    arc(.938,.004,1.35);
  }
  // Each wing carries one fan of alternating broad and fine rays.
  layer=6;
  for(const sign of [-1,1]) for(let i=0;i<3;i++){
    const a=TAU/4+sign*(.435+.472*i);
    for(let k=-4;k<=4;k++){
      const angle=a+k*.051, length=4.55+i*1.22-.315*Math.abs(k);
      blade(angle,.67,length,.012,k%2?.38:.57,.021,0);
      blade(angle,.67,length,.018,k===0?.27:.106,.136,0);
    }
  }
  // On Overtime the hour and minute hands accelerate to midnight.
  for(layer=7;layer<=8;layer++){
    const len=layer===7?1.84:2.72, w=layer===7?.129:.073;
    blade(0,.16,len-.17,w*.62,1.47,w,.53);
    blade(0,len-.01,.42,w,1.6,0,3.2);
    blade(0,-.62,len+.52,.019,2.7,.014);
    blade(0,-.68,.31,0,3.3,.096);
    blade(0,-.37,.25,.096,3.3,0);
    arc(.19,.078,2.57,0,TAU,2.15);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('layer', new T.Float32BufferAttribute(layers,1));
  geo.setIndex(teeth);
  return geo;
}
const inlayMotion = /* glsl */`
  attribute float layer;
  varying vec3 radiance;
  void main(){
    vec3 p=vec3(position.x,.023,position.y);
    float v=position.z;
    if(layer<.5) {
      float life = windowed(.045,.28,.68,.915,t);
      float radius=mix(.27,1.,smoothstep(.02,.31,t))+.32*smoothstep(.5,.75,t);
      float rotation=t*1.68+smoothstep(.24,.5,t)*.64;
      p.xz=rot(mix(rotation,midnight,overtime))*p.xz*radius;
      v*=life*(.76+1.36*windowed(.28,.48,.52,.66,t));
    } else if (layer<3.5) {
      float u=smoothstep(.21+.021*layer,.49,t);
      float wind=windowed(.205,.279,.482,.505,t);
      float lift = smoothstep(.235,.456,t);
      float radius = mix(1.+layer*.855,.145,smoothstep(.391,.501,t));
      float turn = mod(layer,2.)*2.-1.;
      p.xz = rot(turn*(1.24*t+2.52*u+layer))*p.xz*radius;
      p.yz = rot(lift*(layer-1.85)*.82)*p.yz;
      p.xz = rot(-4.7*t+layer*1.29)*p.xz;
      p.y += lift*(1.8+.48*(layer-2.))+.03*layer;
      v*=wind*(.82+u);
    } else if(layer<5.5) {
      float u=sat((t-.50-(layer-4.)*.079)*3.95);
      p.xz*=.61+10.*(1.-(1.-u)*(1.-u));
      v*=windowed(0.,.095,.26,.98,u)*(layer<4.5?1.:.36);
    } else if(layer<6.5) {
      float u=smoothstep(.55,.718,t);
      p=vec3(p.xz*vec2(.23+.77*u,.53+.47*u),1.15);
      p.y+=1.83;
      v*=windowed(.53,.665,.716,.896,t);
    } else {
      float remaining=1.-smoothstep(.118,.463,t);
      float angle=midnight-remaining*(layer<7.5?1.84:8.79);
      p.xz=rot(angle)*p.xz*overtime;
      p.y+=.06;
      v*=windowed(.115,.234,.49,.502,t)*overtime;
    }
    radiance=mix(brass,ivory,sat(v*.145))*v;
    if(layer>5.5 && layer<6.5) radiance=mix(vec3(.31,.386,1.),ivory,sat(v*.93))*v;
    if(overtime>.5) {
      float cool=layer<.5?smoothstep(1.65,2.43,length(position.xy)):step(1.5,layer);
      vec3 pearl=mix(vec3(.173,.228,1.),vec3(.97,.981,1.),sat(v*.195));
      radiance=mix(radiance,pearl*v,cool);
    }
    radiance*=strength;
    gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;

// Shared corner convention for all camera-facing ribbons and billboards.
function ribbons(count, next) {
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([
    -1,-1,0, 1,-1,0, -1,1,0, 1,1,0
  ],3));
  geo.setIndex([0,1,2,2,1,3]);
  geo.setAttribute('seed',new T.InstancedBufferAttribute(
    Float32Array.from({length:count*4},next),4));
  geo.instanceCount=count;
  return geo;
}
const pillars = /* glsl */`
  attribute vec4 seed;
  varying vec2 tile;
  varying vec3 radiance;
  void main(){
    tile=position.xy;
    float life=windowed(.244,.31,.469,.51,t);
    float u = smoothstep(.264+seed.z*.08,.468,t);
    float a=seed.x*tau+u*.5;
    float radius=(1.18+2.11*seed.w)*mix(1.,.083,smoothstep(.385,.494,t));
    vec3 p=vec3(cos(a)*radius,.026,sin(a)*radius);
    float h=(.68+seed.y*6.2)*u;
    p.y+=h*(tile.y*.5+.5);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    eye.x+=tile.x*(.015+.15*pow(seed.z,3.));
    gl_Position=projectionMatrix*eye;
    vec3 base=mix(gold,vec3(.38,.61,1.),overtime*step(.45,seed.w));
    radiance=mix(base,ivory,seed.y*seed.y)*life*u*strength;
  }
`;
const shafts = /* glsl */`
  varying vec2 tile;
  varying vec3 radiance;
  void main() {
    float taper=1.-abs(tile.x);
    float fade=.5-.5*tile.y;
    float beam=(.26*taper*taper+1.7*pow(taper,16.))*fade*fade;
    gl_FragColor=vec4(radiance*beam,1.);
    ${output}
  }
`;

// Orbiting flecks are pulled in first; a second set flies out along curved
// trajectories during the reveal. Stretch each in the direction of motion.
const swarm = /* glsl */`
  attribute vec4 seed;
  varying vec2 tile;
  varying vec3 radiance;
  vec3 orbit(float x) {
    float u = smoothstep(.17,.48,x);
    float a=seed.x*tau+u*(2.+seed.y*2.2)+x*2.;
    float r=(.7+4.*seed.z*seed.z)*(1.-.939*smoothstep(.36,.5,x));
    float h=(seed.w-.19)*3.8+x*2.4;
    h=mix(h,2.,smoothstep(.406,.511,x));
    return vec3(cos(a)*r,h,sin(a)*r);
  }
  vec3 burst(float x) {
    float u=max(x-.494,0.);
    float a=seed.x*tau+u*seed.y;
    float r=.5+(2.+seed.z*7.)*(1.-exp(-12.*u));
    float h=2.07+(seed.w-.32)*4.75*(1.-exp(-11.*u))-9.*u*u;
    return vec3(cos(a)*r,h,sin(a)*r);
  }
  void main(){
    tile=position.xy;
    bool before=t<.5;
    vec3 now=before?orbit(t):burst(t);
    vec3 then=before?orbit(t-.005):burst(t-.005);
    vec4 eye=modelViewMatrix*vec4(now,1.);
    vec3 vector=mat3(modelViewMatrix)*(now-then);
    float size=(.006+.017*seed.y*seed.y);
    float life=before?windowed(.01,.15,.491,.502,t):windowed(.5,.513,.61+seed.y*.16,.91,t);
    if(before) life*=mix(.31,1.,smoothstep(.21,.31,t));
    life*=smoothstep(.7,1.7,-eye.z)*smoothstep(0.,.22,now.y);
    vec2 dy=vector.xy+vec2(.0001,.0001);
    vec2 axis=normalize(dy);
    eye.xy+=tile.y*(dy*.64+axis*size)+tile.x*vec2(axis.y,-axis.x)*size;
    vec3 base=mix(gold,vec3(.28,.42,1.),overtime*step(.46,seed.x));
    radiance=mix(base,ivory,seed.w)*life*(1.64+2.9*seed.z)*strength;
    gl_Position=projectionMatrix*eye;
  }
`;
const sparks = /* glsl */`
  varying vec2 tile;
  varying vec3 radiance;
  void main(){
    float q=max(0.,1.-dot(tile,tile));
    gl_FragColor=vec4(q*q*radiance,1.);
    ${output}
  }
`;

// The heart glint echoes the last sweep of light across Voss's eyewear.
const ignition=/* glsl */`
  uniform vec3 visor;
  varying vec2 tile;
  varying float intensity;
  void main(){
    tile=position.xy;
    bool closeup=t<.28;
    float flash=closeup?windowed(.21,.241,.244,.275,t):windowed(.345,.497,.501,.545,t);
    intensity=flash*flash*(closeup?.43:1.)*strength*strength;
    vec4 eye=modelViewMatrix*vec4(closeup?visor:vec3(0.,2.12,-.51),1.);
    eye.xy+=tile*(closeup?vec2(.314,.061):vec2(3.25,2.35));
    gl_Position=projectionMatrix*eye;
  }
`;
const flare=/* glsl */`
  varying vec2 tile;
  varying float intensity;
  void main(){
    vec2 p=abs(tile);
    float falloff=max(0.,1.-dot(p,p));
    float d=length(p*vec2(1.388,1.));
    float light=(.023/(.003+d*d)+.27/(.022+22.*p.y)
        +.052/(.009+16.*p.x))*falloff*falloff*intensity;
    gl_FragColor=vec4(mix(vec3(1.,.411,.053),vec3(1.,.832,.59),min(light*.14,1.))*light,1.);
    ${output}
  }
`;

// Camera-facing penumbra just behind the wings. The scene stays visible
// through the veil, including the window tracery and the last sunset.
const eclipse=/* glsl */`
  varying vec2 tile;
  varying float opacity;
  void main(){
    float grow=smoothstep(.514,.682,t);
    tile=position.xy;
    opacity=windowed(.509,.618,.802,.896,t);
    vec4 eye=modelViewMatrix*vec4(0.,2.19,0.,1.);
    eye.xy+=tile*(2.8+4.73*grow);
    eye.z-=1.52;
    gl_Position=projectionMatrix*eye;
  }
`;
const penumbra=/* glsl */`
  uniform float t;
  uniform float overtime;
  uniform float strength;
  varying vec2 tile;
  varying float opacity;
  void main(){
    float d=dot(tile,tile);
    float rim=smoothstep(.0,.72,d);
    float alpha=(1.-smoothstep(.095,.98,d))*.872;
    vec3 color=mix(vec3(.018,.012,.064),vec3(.047,.056,.165),rim);
    if(overtime>.5) {
      // A cold corona makes one last crescent as the shadow crosses it.
      float r=sqrt(d);
      float occult=1.-smoothstep(.52,.701,t);
      float moon=length(tile+vec2(.11,-.03)*occult);
      float penumbra=1.-smoothstep(.274,.298,r);
      float crescent=penumbra*smoothstep(.269,.281,moon);
      float delta=r-.28;
      float corona=.000146/(.00019+delta*delta);
      color=mix(color*.46,vec3(.003,.002,.019),penumbra);
      color+=vec3(.242,.363,1.)*(1.57*corona+1.83*crescent)*strength;
      color+=vec3(.85,.97,1.)*(1.-smoothstep(.001,.005,abs(delta)))*2.7*strength;
      alpha=mix(alpha,1.,penumbra);
    }
    gl_FragColor=vec4(color,opacity*alpha);
    ${output}
  }
`;

// The wing stop sheds folded, gold-edged nibs. Bake the two reflective
// faces separately so that each one catches light as the sliver tumbles.
function feathers(count,next){
  const geo=ribbons(count,next);
  const verts=[], indices=[];
  for(const side of [-1,1]){
    const base=verts.length/3;
    verts.push(-.5,0,0, -.27,.144*side,-.061, .17,.09*side,-.044,
                .5,0,0, -.27,0,.01, .17,0,.009);
    for(const i of [0,1,4, 4,1,2, 4,2,5, 5,2,3]) indices.push(base+i);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setIndex(indices);
  return geo;
}
const featherFlight=/* glsl */`
  attribute vec4 seed;
  varying vec3 radiance;
  void main(){
    float side=seed.x<.5?-1.:1.;
    float elevation=fract(seed.x*2.)*2.-1.;
    float u=max(0.,(t-.655-.041*seed.w)*4.6);
    float progress=1.-exp(-2.8*u);
    float flight=windowed(0.,.082,.61,.92,u)*(1.-smoothstep(.854,.898,t));
    vec3 p=vec3(side*(1.64+.57*seed.z),2.19+elevation*.72,.22);
    p.x+=side*progress*(1.51+2.27*seed.y);
    p.y+=(elevation*1.9+1.)*progress-1.62*u*u;
    p.z+=(seed.z-.51)*progress*4.2;
    float roll=seed.w*tau+u*(6.34+seed.y*3.);
    vec3 q=position*(.122+.231*seed.z)*flight;
    q.yz=rot(roll)*q.yz;
    q.xy=rot(elevation*.78+sin(roll*.6)*.83-u*.7)*q.xy;
    q.x*=side;
    float halfFace=sign(position.y);
    float spec=max(0.,cos(roll+halfFace*.43));
    radiance=mix(brass,gold,seed.z)*(.275+spec*spec*.9);
    radiance+=ivory*(2.9*pow(spec,17.)+.39*(1.-abs(halfFace)));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);
  }
`;

export function init(ctx) {
  const root = new T.Group();
  root.name = 'THE CLOUD • upload';
  root.visible = false;
  ctx.scene.add(root);
  let s=379012;
  const next=()=>((s=Math.imul(1664525,s)+1013904223)>>>0)/4294967296;
  const clock={value:0}, strength={value:1};
  const overtime={value:0}, midnight={value:0};
  function layer(name, geometry, vertex, fragment, start, end) {
    const material=new T.ShaderMaterial({
      uniforms:{t:clock,strength,overtime,midnight}, vertexShader:glsl+vertex, fragmentShader:fragment,
      side:T.DoubleSide, transparent:true, depthWrite:false,
      forceSinglePass:true, blending:T.AdditiveBlending,
    });
    const mesh=new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.renderOrder=25;
    mesh.frustumCulled=false;
    mesh.userData.start=start;
    mesh.userData.end=end;
    root.add(mesh);
    return mesh;
  }
  layer('Orrery', inlays(), inlayMotion, tint, .04,.916);
  layer('Uplink', ribbons(100,next), pillars, shafts, .244,.51);
  layer('Data', ribbons(493,next), swarm, sparks, .01,.91);
  const glint=layer('Ignition', ribbons(1,next), ignition, flare, .345,.545);
  const point=new T.Vector3();
  glint.material.uniforms.visor={value:point};
  const shade=layer('Penumbra', ribbons(1,next), eclipse, penumbra, .509,.896);
  shade.material.blending=T.NormalBlending;
  shade.renderOrder=22;
  const nibs=layer('Nib flight', feathers(68,next), featherFlight, tint, .655,.898);
  nibs.material.blending=T.NormalBlending;
  nibs.renderOrder=26;
  return {
    update(){
      const {state}=ctx;
      if(state.paused) return;
      root.visible=state.mode==='transform' && !!state.boss;
      if(!root.visible) return;
      const t=clock.value=state.modeTime/(state.modeDuration||5);
      strength.value=state.reduceFX ? .55 : 1;
      overtime.value=state.roster?.[state.index]?.variant?.id==='overtime' ? 1 : 0;
      if(overtime.value && ctx.camera){
        const c=ctx.camera.position;
        midnight.value=state.boss.yaw+Math.atan2(state.boss.z-c.z,state.boss.x-c.x);
      }
      root.position.set(state.boss.x,0,state.boss.z);
      root.rotation.y=state.boss.yaw;
      for(const m of root.children) m.visible=t>m.userData.start && t<m.userData.end;
      if(t>.21 && t<.275 && state.modeDuration>3 && !state.reduceFX && ctx.bossRig?.head) {
        const x=.042+(.242-t)*.79;
        point.set(x,.1,-.139+3.6*x*x);
        root.worldToLocal(ctx.bossRig.head.localToWorld(point));
        glint.visible=true;
      }
    },
    dispose(){
      root.removeFromParent();
      for(const m of root.children){m.geometry.dispose(); m.material.dispose();}
    }
  };
}
