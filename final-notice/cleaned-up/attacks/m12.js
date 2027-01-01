// HALO EFFECT • The Cloud's clock becomes a rotary cutter.
// Twelve hour gems, sixty minute marks and thirty-six company feathers.
// Each pulse follows its own locked origin, including the hole in the second cut.
const TAU = Math.PI * 2;
const { sin, cos, min, max } = Math;
const smooth = (a,b,x) => {
  const u = max(0,min(1,(x-a)/(b-a)));
  return u*u*(3-2*u);
};

// Linear HDR. The cutting edge is the only part at white heat during a tell.
const ink = [.014,.015,.037], plum = [.105,.03,.052], brass = [.48,.138,.024];
const gold = [1.24,.54,.1], cream = [1.73,1.2,.55], edge = [3.1,2.13,.92];
const ember = [2.2,.55,.035], dark = [0,0,0];

function lathe(T, light) {
  // Polar vertices. The shader deploys the teeth and fits the dial into
  // the attack's annulus, reversing the cut on the middle beat.
  const position=[], tint=[], part=[];
  let layer = 0;
  function tri(a,b,c,u,v=u,w=v) {
    position.push(...a,...b,...c);
    tint.push(...u,...v,...w);
    part.push(layer,layer,layer);
  }
  function quad(a,b,c,d,u,v=u,w=v,x=u) {
    tri(a,b,c,u,v,w);
    tri(c,d,a,w,x,u);
  }
  function rim(profile,count=120) {
    for (let i=0;i<count;i++) {
      const a=TAU*i/count, b=TAU*(i+1)/count;
      for (let j=1;j<profile.length;j++) {
        const [r,h,c] = profile[j-1], [R,H,C] = profile[j];
        quad([a,h,r],[a,H,R],[b,H,R],[b,h,r],c,C);
      }
    }
  }

  if (!light) {
    // Engraved indigo dial inside an independently rotating fluted bezel.
    rim([
      [.508,0,cream],[.517,.01,brass],[.543,.01,ink],[.55,.04,edge],
      [.56,.065,brass],[.57,.072,plum],[.656,.072,ink],[.669,.065,gold],
      [.674,.053,edge],[.682,-.02,brass],[.682,-.095,ink]
    ]);
    for (let i=0;i<60;i++) {
      const a=TAU*i/60;
      if(i%5) {
        quad([a-.008,.076,.604],[a-.008,.076,.649],
             [a+.008,.076,.649],[a+.008,.076,.604],brass,cream);
      } else {
        const inner=[a,.08,.524], outer=[a,.08,.677], peak=[a,.185,.614];
        const l=[a-.052,.08,.614], r=[a+.052,.08,.614];
        tri(inner,l,peak,gold,brass,cream);
        tri(outer,l,peak,edge,gold,cream);
        tri(inner,r,peak,brass,ink,gold);
        tri(outer,r,peak,cream,brass,gold);
      }
    }
    layer=1;
    rim([
      [.686,.015,ink],[.692,.054,cream],[.702,.08,gold],[.718,.08,ink],
      [.726,.055,edge],[.733,.018,gold],[.733,-.09,brass]
    ]);
    for (let i=0;i<36;i++) {
      // Negative part numbers keep a tooth intact as the clock breaks.
      layer=-1-i;
      const a=TAU*i/36, reach=[1,.943,.889][i%3];
      // A swept metal quill. Four bevel facets run from the root to the tip.
      const row = (u) => {
        const w=.147*(1-u*u), m=a+.08-.17*u*u, r=.724+(reach-.724)*u;
        const y=-.018+u*.10;
        return [[m-w*.51,y,r],[m-w*.41,y+.028*(1-u),r],
                [m+w*.16,y+.122*(1-u),r],[m+w*.39,y+.045*(1-u),r],[m+w*.49,y,r]];
      };
      const tones=[brass,plum,gold,cream,edge];
      let p=row(0);
      for (let k=1;k<=5;k++) {
        const q=row(k*.2);
        for(let j=0;j<4;j++)
          quad(p[j],p[j+1],q[j+1],q[j],tones[j],tones[j+1],
               k===5?edge:tones[j+1],k===5?cream:tones[j]);
        p=q;
      }
    }
  } else {
    // Warm spill and the white-hot path traced by the leading tips.
    layer=2;
    rim([[.42,-.08,dark],[.64,-.075,[.44,.19,.025]],[.77,-.05,ember],[.92,.04,dark]]);
    layer=3;
    rim([[.79,.01,dark],[.963,.056,[.84,.23,.02]],
         [.992,.081,edge],[.998,.079,cream],[1.034,.04,dark]]);
    // Thin ribbons staggered in threes behind each leading tooth.
    for (let i=0;i<12;i++) {
      const a=TAU*i/12-.09;
      for (let j=0;j<3;j++) {
        const r=1-j*.057;
        const point=(u,side)=>[a-u*.51,.08+(j-1)*u*u*.31,r+side*.007*(1-u)];
        for (let k=0;k<10;k++) {
          const u=k/10,v=(k+1)/10;
          const c=[2.9*(1-u),1.8*(1-u),.7*(1-u)], d=[2.9*(1-v),1.8*(1-v),.7*(1-v)];
          quad(point(u,-1),point(u,1),point(v,1),point(v,-1),c,c,d,d);
        }
      }
    }
    // The hour hands sweep the *whole* disc. On the middle pulse the
    // shader parks them inside the dial so that the safe centre stays dark.
    layer=4;
    rim([[.04,-.11,dark],[.34,-.07,[.24,.066,.014]],[.528,.02,dark]],72);
    for(let i=0;i<12;i++) {
      const a=TAU*i/12, start=[a,-.04,.076], tip=[a,.05,.543];
      const l=[a-.048,.01,.438], r=[a+.048,.01,.438];
      tri(start,l,tip,dark,ember,cream);
      tri(start,r,tip,dark,cream,edge);
      for(const sign of [-1,1]) {
        const b=a+sign*.095;
        tri([b-.009,.01,.524],[b+.009,.01,.524],[a+sign*.045,0,.19],gold,cream,dark);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,3));
  g.setAttribute('part',new T.Float32BufferAttribute(part,1));
  return g;
}

const vertexShader = `
  attribute vec3 tint;
  attribute float part;
  uniform vec4 dial;    // angle, outside, inside, direction
  uniform vec4 power;   // opacity, deploy, contact, speed
  uniform vec3 result;  // bearing of employee at impact, hit +1 / roll -1
  uniform vec3 flight;  // age, filing lifetime, breakup
  varying vec4 vTint;
  void main() {
    float blade = step(0.5,abs(part))*(1.-step(3.5,part));
    float tooth = clamp((position.z-.732)/.268,0.,1.);
    float a = position.x + mix(-.54,1.,blade)*dial.x;
    a -= tooth*(1.-power.y)*.14;
    float r = position.z - tooth*(1.-power.y)*.168;
    float u = dial.z > .001 ? max(0.,(r-.5)*2.) : r;
    float radius = mix(dial.z,dial.y,u);
    float h = position.y + tooth*(1.-power.y)*.34;
    // A successful final cut unlocks the feather pins one by one. Their
    // outer edges lift as the teeth peel off the dying clock.
    if(part<0. && flight.z>0.) {
      float pin=fract(-part*.618034);
      float free=flight.z*(1.-.36*pin);
      float spin=free*(.12+.91*pin);
      float lever=(r-.724)*(dial.y-dial.z);
      radius+=free*(.24+.8*pin)-lever*(1.-cos(spin));
      h+=lever*sin(spin)+free*.29;
      a+=free*(pin-.33)*.23;
    }
    vec2 bearing=vec2(sin(a)*dial.w,cos(a));
    vec3 p = vec3(bearing.x*radius,h,bearing.y*radius);
    vec4 mv = modelViewMatrix*vec4(p,1.);
    float spec = pow(.5+.5*cos(a*4.-dial.x*.93),8.);
    vec3 color = tint*(.64+spec*.84+.21*power.w);
    color += (spec*.12+power.z*.5*min(tint.x,1.))*vec3(1.,.55,.15);
    float alpha = power.x;
    if (part > 1.5) {
      color = tint*(part>2.5 ? power.w*.46+power.z*.5 : .055+power.z*.16);
      if(part>3.5 && dial.z>.001) alpha=0.;
    }
    // The metal parts around a perfect roll and flares where it connected.
    float cut=smoothstep(.925,.99,dot(bearing,result.xy))*result.z;
    alpha *= 1.+min(cut,0.)*.94;
    color *= 1.+max(cut,0.)*vec3(.44,.86,1.55);
    // A close camera must never be surrounded by a solid gold wall.
    alpha *= smoothstep(.6,2.7,-mv.z);
    vTint=vec4(color,alpha);
    gl_Position=projectionMatrix*mv;
  }`;
const fragmentShader = `
  varying vec4 vTint;
  void main(){
    gl_FragColor=vTint;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// When the cutter releases, it flings its hot minute marks off along
// the tangent. Their trajectories are independent of the render step.
function filings(T) {
  const g=new T.InstancedBufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, .77,-1,0, 1,0,0, .77,1,0
  ],3));
  g.setIndex([0,1,2,2,3,0]);
  const seeds=[];
  for(let i=0;i<192;i++) {
    seeds.push(TAU*i/192,(i*.754878+.233)%1,(i*.56984+.17)%1,(i*.324718+.86)%1);
  }
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4));
  g.instanceCount=192;
  return g;
}
const sparkVertex = `
  attribute vec4 seed;
  uniform vec4 dial;
  uniform vec3 result;
  uniform vec3 flight;
  varying vec4 vTint;
  void main(){
    float t=flight.x-.036*seed.w;
    float age=t/(flight.y*(.61+.39*seed.z));
    if(age<0. || age>=1.) {
      gl_Position=vec4(2.,2.,2.,1.);
      vTint=vec4(0.);
      return;
    }
    float a=seed.x+.19*seed.y;
    vec2 radial=vec2(sin(a)*dial.w,cos(a));
    vec2 tangent=vec2(cos(a)*dial.w,-sin(a));
    float radius=mix(dial.z,dial.y,.55+.44*seed.y);
    vec2 q=radial*(1.8+2.6*seed.z)+tangent*(4.+5.*seed.w);
    float h=1.1+6.*seed.z;
    vec3 p=vec3(radial.x*radius,.49,radial.y*radius)+vec3(q.x,h-t*13.,q.y)*t;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    vec2 vel=mat3(modelViewMatrix)[1].xy*(h-t*26.)
      +mat3(modelViewMatrix)[0].xy*q.x+mat3(modelViewMatrix)[2].xy*q.y;
    vec2 side=normalize(vec2(vel.y,-vel.x)+.0001);
    float size=.007+.019*seed.w*seed.w;
    mv.xy-=vel*(1.-position.x)*(.037+.044*seed.y)*(1.-.6*age);
    mv.xy+=side*position.y*max(-mv.z*.00073,size*(1.-age));
    float connected=smoothstep(.88,.99,dot(radial,result.xy))*result.z;
    float alpha=smoothstep(.0,.026,t)*(1.-smoothstep(.37,.99,age));
    alpha*=smoothstep(.75,3.,-mv.z)*(.72+connected*.66);
    vec3 spark=mix(vec3(1.8,.33,.02),vec3(4.2,2.8,1.37),seed.z*position.x);
    vTint=vec4(spark,alpha*position.x);
    gl_Position=projectionMatrix*mv;
  }`;

function clock(T,group,geo,lightGeo,sparkGeo) {
  const uniforms={
    dial:{value:new T.Vector4()},power:{value:new T.Vector4()},
    result:{value:new T.Vector3()},flight:{value:new T.Vector3()}
  };
  function add(geometry, additive, shader=vertexShader) {
    const material=new T.ShaderMaterial({
      vertexShader:shader,fragmentShader,uniforms,
      transparent:true,depthWrite:false,side:T.DoubleSide,
      blending:additive?T.AdditiveBlending:T.NormalBlending
    });
    material.forceSinglePass=true;
    const mesh=new T.Mesh(geometry,material);
    mesh.frustumCulled=false;
    mesh.renderOrder=additive?6:5;
    group.add(mesh);
    return mesh;
  }
  const solid=add(geo,false), spill=add(lightGeo,true), sparks=add(sparkGeo,true,sparkVertex);
  return {solid,spill,sparks,dial:uniforms.dial.value,power:uniforms.power.value,
    result:uniforms.result.value,flight:uniforms.flight.value};
}

export function make(T,group) {
  const geo=lathe(T,false), lightGeo=lathe(T,true), sparkGeo=filings(T);
  const clocks=Array.from({length:3},()=>clock(T,group,geo,lightGeo,sparkGeo));
  return function update(f) {
    for (let i=0;i<3;i++) {
      const {solid,spill,sparks,dial,power,result,flight}=clocks[i];
      const h=f.move.hits[i], age=f.t-h.at;
      if(f.start || age<0) result.set(0,0,0);
      // The killing pulse gets to finish in slow motion, but the employee
      // is already down. Unspent blades must never arrive after a KO.
      if(f.state.mode==='victory' && !f.strikes.some(z=>z.index===i)) {
        solid.visible=spill.visible=sparks.visible=false;
        continue;
      }
      const start=i===0 ? .24 : f.move.hits[i-1].at+.045;
      const final=i===2 || (f.state.mode==='victory' && i===f.strikes.at(-1)?.index);
      const tail=final ? .33 : .20;
      const life=final ? .47 : .37;
      solid.visible=spill.visible=f.t>start && age<tail;
      sparks.visible=age>0 && age<life+.036;
      if(!solid.visible && !sparks.visible) continue;
      const zone=(age<0?f.zones:f.strikes).find(z=>z.index===i);
      const range=zone?.range??h.range, inner=zone?.inner??h.inner??0;
      const lift=smooth(start,h.at-.16,f.t);
      const release=smooth(-.17,0,age);
      const flash=smooth(-.04,0,age)*(1-smooth(.012,.083,age));
      const fade=smooth(start,start+.115,f.t)*(1-smooth(.045,tail,age));
      const speed=smooth(-.20,-.015,age)*(1-smooth(.07,tail,age));
      const ready=inner?inner+1.65:(i===2?3.35:2.74);
      const wind=inner+.82+(ready-inner-.82)*lift;
      const radius=wind+(range-wind)*release;
      const spin=(f.t-start)*1.4+lift*.68+release*.75+max(age,0)*5;
      const y=.89+.31*lift-.65*release-.32*smooth(.02,tail,age);
      solid.position.set(zone?.x??0,y,zone?.z??0);
      spill.position.copy(solid.position);
      sparks.position.set(solid.position.x,0,solid.position.z);
      const yaw=zone?.yaw??0;
      solid.rotation.y=spill.rotation.y=sparks.rotation.y=yaw;
      const verdict=f.results?.[i];
      if(age>=0 && !result.z && (verdict==='hit'||verdict==='roll')) {
        const a=Math.atan2(f.enemyX-solid.position.x,f.enemyZ-solid.position.z)-yaw;
        result.set(sin(a),cos(a),verdict==='hit'?1:-1);
      }
      dial.set(spin,radius,inner,i===1?-1:1);
      power.set(fade,smooth(.06,.98,lift),flash,speed);
      flight.set(age,life,final && result.z>0 ? smooth(.04,.262,age) : 0);
    }
  };
}
