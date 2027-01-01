// Hostile Takeover. One gilded automaton, articulated down to the fingertip.
// A rigid palette keeps the hand, its knuckles and its inlays in one draw.
const {sin,cos,PI, min, max,abs} = Math;
const saturate = x => min(1,max(0,x));
const ramp = (a,b,t) => saturate((t-a)/(b-a));
const ease = (a,b,t) => { const u = ramp(a,b,t); return u*u*(3-2*u); };
const mix = (a,b,u) => a+(b-a)*u;

const gold=0, brass=1, plum=2, ivory=3, light=4;

function gauntlet(T, group) {
  const bones=[], digits=[], parts=[], positions=[], finishes=[];
  function joint(parent, x, y, z) {
    const bone = new T.Object3D();
    bone.slot = bones.length;
    bones.push(bone);
    bone.position.set(x,y,z);
    if(parent) parent.add(bone);
    return bone;
  }

  // Extruded, chamfered octagons and elliptical turned brass fittings.
  function loft(b,kind,rings) {
    const n = rings[0].length;
    function tri(a,c,d) {
      positions.push(...a,...c,...d);
      parts.push(b.slot,b.slot,b.slot);
      finishes.push(kind,kind,kind);
    }
    for(let j=0;j<rings.length-1;j++) {
      const p=rings[j], q=rings[j+1];
      for(let i=0;i<n;i++) {
        const h=(i+1)%n;
        tri(p[i],q[i],p[h]);
        tri(p[h],q[i],q[h]);
      }
    }
    const p=rings[0], q=rings[rings.length-1];
    for(let i=1;i<n-1;i++) {
      tri(p[0],p[i],p[i+1]);
      tri(q[0],q[i+1],q[i]);
    }
  }
  function plate(b,k,x,y,z,width,height,length,bevel=.016,rotation=0,taper=0) {
    const w=width*.5,h=height*.5,l=length*.5,s=sin(rotation),c=cos(rotation);
    const e=min(bevel,w*.35,h*.7,l*.35), a=min(w,l)*.34;
    function layer(d,v) {
      const u=w-d,r=l-d;
      return [[-u+a,-r],[u-a,-r],[u,-r+a],[u,r-a],
        [u-a,r],[-u+a,r],[-u,r-a],[-u,-r+a]].map(([dx,dz])=>{
          dx *= 1+taper*dz/l;
          return [x+dx*c+dz*s,y+v,z-dx*s+dz*c];
        });
    }
    loft(b,k,[layer(e,-h),layer(0,-h+e),layer(0,h-e),layer(e,h)]);
  }
  function spindle(b,k,x,y,z,w,h,d,alongZ=false,n=12) {
    const layer=(v,r)=>Array.from({length:n},(_,i)=>{
      const a=(i+.5)*PI*2/n;
      const u=cos(a)*w*r, f=sin(a)*h*r;
      return alongZ?[x+u,y-f,z+v*d]:[x+v*d,y+u,z-f];
    });
    loft(b,k,[layer(-1,.86),layer(-.82,1),layer(.82,1),layer(1,.86)]);
  }
  const wrist=joint(null,0,0,0);
  const armor=(...args)=>plate(wrist,...args);
  // Signet and engraved dorsal shield. The fingers point down local -Z.
  armor(brass,0,0,-.55,1.39,.46,1.39,.104,0,-.15);
  armor(gold,0,-.16,-.57,1.32,.31,1.23,.064,0,-.18);
  armor(gold,0,.16,-.61,1.42,.29,1.22,.065,0,-.14);
  armor(plum,0,.302,-.63,1.28,.06,1.03,.022,0,-.13);
  armor(brass,0,.34,-.625,.61,.11,.61,.024,PI/4);
  armor(gold,0,.406,-.625,.51,.075,.51,.03,PI/4);
  armor(plum,0,.451,-.625,.362,.034,.362,.016,PI/4);
  armor(light,0,.474,-.625,.259,.025,.259,.008,PI/4);
  for(const side of [-1,1]) {
    armor(gold,side*.61,.27,-.61,.132,.124,1.04,.03,-side*.146);
    for(let j=0;j<3;j++) {
      armor(j===1?ivory:gold,side*(.36+j*.042),.363,-.46-j*.15,.32,.06,.088,.014,side*.47);
    }
    // Palm creases and lateral keeper rails.
    armor(brass,side*.55,-.225,-.67,.15,.21,.88,.045,-side*.12);
    for(let j=0;j<3;j++) armor(light,side*.407,-.292,-.43-j*.134,.34,.018,.028,.006,side*.48);
  }
  armor(brass,0,-.294,-.6,.45,.112,.45,.01,PI/4);
  armor(light,0,-.366,-.6,.23,.041,.23,.004,PI/4);
  // Faceted bell cuff with three nested gold lips.
  const collar=(k,z,r,d)=>spindle(wrist,k,0,0,z,r,r*.75,d,true,20);
  collar(plum,.243,.578,.32);
  collar(gold,.018,.626,.094);
  collar(light,.125,.59,.025);
  collar(brass,.434,.677,.183);
  collar(gold,.52,.74,.121);
  collar(light,.586,.752,.037);
  collar(plum,.652,.658,.045);
  collar(brass,.701,.532,.025);
  collar(light,.734,.432,.027);
  for(let j=0;j<20;j++) {
    const a=PI*(j+.5)/10;
    spindle(wrist,j%5===0?light:gold,cos(a)*.559,sin(a)*.421,.257,.039,.038,.157,true,6);
  }
  const sizes=[
    [-.546, .020,-1.184,.347,.97, .31], // index, middle, ring, little
    [-.175, .036,-1.271,.354,1.06,.085],
    [ .203, .016,-1.214,.341,.977,-.15],
    [ .551,-.018,-1.09, .301,.81,-.42],
    [-.559,-.149,-.303,.407,1.005,1.14], // opposable thumb
  ];
  sizes.forEach(([x,y,z,width,size,spread],i)=>{
    let p=wrist;
    const links=[];
    const lengths=i===4?[.618,.478,.426]:[.612,.508,.391];
    for(let j=0;j<3;j++) {
      const b=joint(p,x,y,z), w=width*(1-j*.092), l=lengths[j]*size;
      links.push(b);
      // Pins, enamel bearings, shingled dorsal plates and the pale nail.
      spindle(b,brass,0,0,0,w*.481,w*.481,w*.49);
      spindle(b,gold,0,0,0,w*.341,w*.341,w*.54);
      spindle(b,light,0,0,0,w*.157,w*.157,w*.553,false,8);
      plate(b,gold,0,0,-l*.53,w*.909,w*.855,l*.906,.047,0,.08);
      plate(b,brass,0,w*.388,-l*.531,w*.833,w*.328,l*.863,.026,0,.1);
      plate(b,j===2?ivory:gold,0,w*.482,-l*.545,w*.847,w*.344,l*.78,.023,0,.085);
      if(j<2) {
        plate(b,light,0,w*.65,-l*.385,w*.526,.013,.031,.004);
        plate(b,brass,0,-w*.391,-l*.596,w*.727,.047,l*.45,.01);
      }
      x=0;y=0;z=-l;p=b;
    }
    digits.push({links,spread,tip:jointTip(p,z)});
  });
  function jointTip(p,z) {
    const o=new T.Object3D();
    p.add(o);o.position.z=z;
    return o;
  }

  const geom = new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('joint',new T.Float32BufferAttribute(parts,1));
  geom.setAttribute('finish',new T.Float32BufferAttribute(finishes,1));
  geom.computeVertexNormals();
  const uniforms={
    pose:{value:bones.map(b=>b.matrixWorld)},
    employee:{value:new T.Vector3()},
    fuse:{value:0}, power:{value:0},time:{value:0},
  };
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute float joint;
      attribute float finish;
      uniform mat4 pose[16];
      uniform vec3 employee;
      varying float kind;
      varying vec3 n,p,actor,eye,metal;
      void main(){
        mat4 bone = pose[int(joint+.5)];
        vec4 local = bone * vec4(position,1.);
        p = (modelMatrix * local).xyz;
        metal=position;
        n = normalize(mat3(modelMatrix) * mat3(bone) * normal);
        eye = (modelViewMatrix * local).xyz;
        actor = (modelViewMatrix * vec4(employee,1.)).xyz;
        kind = finish;
        gl_Position = projectionMatrix * vec4(eye,1.);
      }
    `,
    fragmentShader:`
      varying float kind;
      varying vec3 n,p,actor,eye,metal;
      uniform float fuse,power,time;
      void main() {
        // Leave the player a clear line of sight to the employee's silhouette.
        vec2 v = (eye.xy * (actor.z / eye.z) - actor.xy) * vec2(1.,.55);
        float mask = smoothstep(.36,.63,length(v)) + step(eye.z,actor.z-.12);
        float stripe=fract(dot(p,vec3(2.7,11.2,1.77))-time*5.);
        if(mask<stripe*.86) discard;
        // A lacquered reflection palette far brighter than the rest of the room.
        vec3 V=normalize(cameraPosition-p);
        vec3 N=normalize(n);
        // A shallow brushed finish, with a second crossed reflection
        // from the office windows. The streaks ride with each knuckle.
        float grain=dot(metal,vec3(192.,38.,-12.6));
        float brush=sin(grain)*.014*(1.-smoothstep(.12,2.,fwidth(grain)));
        vec3 R=reflect(-V,N);
        R.y+=.06*sin(1.91*metal.z+3.3*metal.x)+brush;
        float band=.7*R.y+.19*R.x-.19*R.z;
        float rim=pow(1.-max(0.,dot(N,V)),3.);
        float sun=dot(R,normalize(vec3(-.38,.16,-1.)));
        float bright= .25+.25*N.y+.23*R.y + .36*max(0.,-N.x);
        bright+= 1.22*smoothstep(-.16,-.069,band) - 1.14*smoothstep(.10,.15,band);
        float panes=abs(fract((R.x+.51*R.z)*5.+.5)-.5);
        bright*=1.-.42*(1.-smoothstep(.014,.044,panes));
        bright+=.64*(1.-smoothstep(.024,.058,abs(band-.38)));
        bright+= 2.22*smoothstep(.74,.98,sun)+.66*smoothstep(.51,.54,band);
        bright+= .39*pow(abs(R.x),14.)+.21*rim;
        vec3 c=mix(vec3(.110,.031,.009),vec3(1.339,.575,.091),max(.04,bright));
        c+=vec3(.33,.39,.44)*max(0.,bright-1.);
        if(kind>3.5) c=vec3(4.58,2.13,.35)*(1.+power*.42);
        else if(kind>2.5) c=vec3(1.26,.945,.525)*(.6+bright);
        else if(kind>1.5) c=vec3(.016,.006,.019)+vec3(.106,.056,.127)*max(.0,bright);
        else if(kind>.5) c*=vec3(.34,.214,.096);
        c += vec3(1.2,.523,.058)*rim*(.36+.46*power);
        c *= vec3(.758,.676,.616);
        c += vec3(1.,.55,.16)*(fuse+power*.032);
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const hand=new T.Mesh(geom,material);
  hand.frustumCulled=false;
  hand.name='Hostile Takeover • actuated signet';
  group.add(hand);
  return {wrist,digits,uniforms,hand};
}


// Use a single additive stroke buffer for the three control lines, five
// fingertip sweeps and the closing fan of claw marks across the floor.
function filaments(T, group) {
  const segments=28, count=16;
  const geo=new T.BufferGeometry(), idx=[];
  function attr(name) {
    const a=new T.BufferAttribute(new Float32Array((segments+1)*count*6),3);
    geo.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
    return a;
  }
  const pos=attr('position'), tangent=attr('tangentDir'), radiance=attr('radiance');
  for(let j=0;j<count;j++) for(let i=0;i<segments;i++) {
    const v=2*(j*(segments+1)+i);
    idx.push(v,v+1,v+2, v+1,v+3,v+2);
  }
  geo.setIndex(idx);
  const lines=new T.Mesh(geo,new T.ShaderMaterial({
    depthWrite:false,transparent:true,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:`
      attribute vec3 tangentDir;
      attribute vec3 radiance;
      varying vec2 line;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        vec3 v=mat3(modelViewMatrix)*tangentDir;
        vec2 offset=vec2(-v.y,v.x);
        eye.xy+=radiance.x*offset/max(length(offset),.00001);
        line=vec2(radiance.y,radiance.z);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec2 line;
      void main(){
        float d=abs(line.x);
        float aa=clamp(fwidth(line.x)*.4,.01,.5);
        float core=1.-smoothstep(max(0.,.075-aa),.12+aa,d);
        float glow=pow(max(0.,1.-d),4.);
        vec3 light=vec3(2.6,.72,.047)*glow + vec3(2.2,2.1,1.03)*core;
        gl_FragColor=vec4(light,line.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  lines.renderOrder=6;
  lines.frustumCulled=false;
  lines.name="Hostile Takeover • control lines";
  group.add(lines);
  const v=new T.Vector3(), from=v.clone(), to=v.clone(), tip=v.clone();
  const delta=v.clone(), point=v.clone(), lateral=v.clone(), vertical=v.clone();
  const launchTips=Array.from({length:5},()=>new T.Vector3());
  let strip=0, hasLaunch=false;
  function put(i,p,width,intensity) {
    const a=2*(strip*(segments+1)+i);
    for(let k=0;k<=1;k++) {
      const side=k?1:-1;
      pos.setXYZ(a+k,p.x,p.y,p.z);
      radiance.setXYZ(a+k,width*side,side,intensity);
    }
  }
  function endStrip() {
    for(let i=0;i<=segments;i++) {
      const a=2*(strip*(segments+1)+i);
      const l=i===0?a:a-2, r=i===segments?a:a+2;
      v.fromBufferAttribute(pos,r).sub(delta.fromBufferAttribute(pos,l));
      for(let k=0;k<=1;k++) tangent.setXYZ(a+k,v.x,v.y,v.z);
    }
    strip++;
  }
  return (f,wrist,digits,impact,captured,clock,volume)=>{
    const {t,move}=f, hit=move.hits[0], h=t-hit.at;
    const snap=ease(-.17,-.01,h);
    const tug=captured ? ease(.027,.21,h)*(1-ease(.24,.35,h)) : 0;
    strip=0;
    if(f.start) hasLaunch=false;
    lines.visible=volume>.01;
    if(!lines.visible) return;
    if(f.rig?.lHand) {
      f.rig.lHand.localToWorld(from.set(0,0,-.089));
      group.worldToLocal(from);
    } else from.set(1.21-.74*snap,2.06-.54*snap,-.47-.79*snap);
    to.set(0,0,.775).applyMatrix4(wrist.matrixWorld);
    v.subVectors(to,from).normalize();
    lateral.set(.021,1,.012).cross(v).normalize();
    vertical.crossVectors(v,lateral);
    for(let j=0;j<3;j++) {
      const phase=j*PI*2/3;
      to.set(sin(phase)*.236,cos(phase)*.16,.765).applyMatrix4(wrist.matrixWorld);
      for(let i=0;i<=segments;i++) {
        const u=i/segments, ribbon=sin(u*PI);
        const a=phase+clock*10-u*5.4;
        const r=(.023+.211*ribbon)*(1-.48*snap+.51*tug);
        point.lerpVectors(from,to,u);
        point.addScaledVector(lateral,sin(a)*r).addScaledVector(vertical,cos(a)*r);
        point.y+=ribbon*(-.533-.24*snap+.28*tug);
        point.x+=ribbon*.21;
        const spark=max(0,cos(11*u-19*clock+phase))**8;
        put(i,point,(.076+spark*.043)*volume,(.42+.51*spark)*volume);
      }
      endStrip();
    }
    // A flash from each fingernail on release, tracing the trajectory of
    // the hand as it travels from the high silhouette to the employee.
    if(h>-.28 && h<=-.17) {
      for(let i=0;i<5;i++) {
        group.localToWorld(launchTips[i].setFromMatrixPosition(digits[i].tip.matrixWorld));
      }
      hasLaunch=true;
    }
    const flight=ease(-.17,-.055,h)*(1-ease(.006,.196,h));
    if(flight>.002) for(let j=0;j<5;j++) {
      tip.setFromMatrixPosition(digits[j].tip.matrixWorld);
      const offset=j===4?-2.55:j-1;
      if(hasLaunch) group.worldToLocal(from.copy(launchTips[j]));
      else from.set(2.89+.39*offset,j===4?2.25:2.65-.20*abs(offset),-3.35+.25*abs(offset));
      for(let i=0;i<=segments;i++) {
        const u=i/segments;
        const k=mix(1-flight,1,u), lift=sin(PI*k);
        point.lerpVectors(from,tip,k);
        point.y+=lift*(.72+.13*offset);
        point.x+=lift*(.41+.15*offset);
        put(i,point,(.045+.21*u)*flight,.58*flight*u);
      }
      endStrip();
    }
    // A wide sweep must still read at the far edge of the grab, even on
    // a miss. Sheet across the area for one beat, then pull the gilding in.
    const area=f.strikes[0] || f.zones[0];
    if(h>-.14 && h<.31 && area) {
      const reach=hit.range;
      for(let j=0;j<8;j++) {
        const across=(j-3.5)/7;
        const a=area.yaw+hit.angle*across*.98;
        from.set(area.x-sin(a)*reach,.08,area.z-cos(a)*reach);
        const off=h-.018*abs(across);
        const close=ease(-.126,.069,off);
        const power=ease(-.129,-.015,off)*(1-ease(0,.235,off));
        const shrink=ease(.01,.286,off);
        for(let i=0;i<=segments;i++) {
          const u=i/segments, k=mix(shrink,close,u), lift=sin(PI*k);
          point.lerpVectors(from,impact,k);
          point.y=.076+.19*k+.61*lift*(.57+abs(across));
          point.x+=lift*across*.73;
          point.z-=lift*.21;
          put(i,point,.035+(.06+.241*power)*sin(u*PI),
            power*(.52+.23*sin(PI*u)));
        }
        endStrip();
      }
    }
    geo.setDrawRange(0,strip*segments*6);
    pos.needsUpdate=tangent.needsUpdate=radiance.needsUpdate=true;
  };
}


// Short glints track the five mechanical nails and the signet itself.
// The crest peaks at commitment. A successful grip lights it a second time.
function glints(T,group) {
  const geometry=new T.BufferGeometry();
  const center=new T.BufferAttribute(new Float32Array(6*4*3),3).setUsage(T.DynamicDrawUsage);
  const lens=new T.BufferAttribute(new Float32Array(6*4*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',center);
  geometry.setAttribute('lens',lens);
  const index=[];
  for(let i=0;i<24;i+=4) index.push(i,i+1,i+2,i+2,i+1,i+3);
  geometry.setIndex(index);
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    depthWrite:false, transparent:true, blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 lens;
      varying vec3 ray;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=lens.xy*lens.z;
        p.z+=.064;
        gl_Position=projectionMatrix*p;
        ray=vec3(lens.xy,lens.w);
      }`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec2 a=abs(ray.xy);
        float r=length(a);
        float star=max(0.,1.-a.x-a.y-45.*a.x*a.y);
        float bloom=exp2(-9.*r-7.*r*r);
        vec3 c=vec3(2.5,.89,.12)*bloom+vec3(3.71,2.46,1.37)*star*star;
        gl_FragColor=vec4(c,ray.z);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  mesh.frustumCulled=false;
  mesh.name='Hostile Takeover • tell';
  mesh.renderOrder=7;
  group.add(mesh);
  const p=new T.Vector3();
  return (f,wrist,digits,show,captured)=>{
    const h=f.t-f.move.windup;
    const lock=f.move.hits[0].lock??.17;
    const intro=ease(.24,.72,f.t);
    const commit=1-ease(.006,.089,abs(h+lock));
    const hit=captured?ease(-.006,.034,h)*(1-ease(.034,.18,h)):0;
    const delay=f.boss.delaying ? .34 : 0;
    const life=show && (h<.2 || captured) && !f.state?.reduceFX;
    mesh.visible=!!life;
    if(!life) return;
    for(let i=0;i<6;i++) {
      const signet=i===5;
      const shine=signet
        ? .076+.91*commit+.85*hit+delay
        : .37*(1-ease(0,.064,abs(h+lock+.24-i*.046)))+.32*commit;
      const radius=(signet?.85:.435)*(.53+shine*.56);
      if(signet) p.set(0,.494,-.625).applyMatrix4(wrist.matrixWorld);
      else p.set(0,.132,.12).applyMatrix4(digits[i].tip.matrixWorld);
      for(let j=0;j<4;j++) {
        const k=i*4+j;
        center.setXYZ(k,p.x,p.y,p.z);
        lens.setXYZW(k,(j%2)*2-1,j<2?-1:1,radius,shine*intro);
      }
    }
    center.needsUpdate=lens.needsUpdate=true;
  };
}

export function make(T,group) {
  const lens=glints(T,group);
  const threads=filaments(T,group);
  const {wrist,digits,uniforms,hand} = gauntlet(T,group);
  const grasp = new T.Vector3(), impact = new T.Vector3(), anchor = new T.Vector3();
  const impactWorld=new T.Vector3(), floorWorld=new T.Vector3(), floor=new T.Vector3();
  let captured = false, wide = 0;
  return function update(f) {
    const {t,move,enemyX,enemyZ}=f;
    const hit=move.hits[0], h=t-hit.at;
    const release=hit.at-(hit.lock??.17);
    const lift=ease(.24,release-.19,t);
    const snap=ease(release,hit.at+.005,t);
    const charge=ease(.27,release,t);
    if(f.start) { captured=false; wide=0; }
    if(h>=0 && (f.result==='hit' || f.enemy.pullTimer>0)) captured=true;
    // Somebody beside the chair or past its reach, by the margins of the hit
    // test, is missed. The fist then closes on the bare floor in front of them.
    const bearing=Math.atan2(enemyX,-enemyZ), reach=Math.hypot(enemyX,enemyZ);
    const beyond=reach>hit.range+.22;
    const missed=h<0 ? beyond || abs(bearing)>hit.angle*.5+.22/max(.3,reach) : f.result==='range';
    wide+=((missed && !captured ? 1 : 0)-wide)*(1-Math.exp(-(f.dt||0)*38));
    if(f.start || h<=0 || captured) {
      const angle=max(-hit.angle*.49,min(hit.angle*.49,bearing));
      const d=max(1.32,min(hit.range,reach));
      grasp.set(sin(angle)*d,.95+(captured?.36*sin(PI*saturate((f.enemy.pullTimer||0)/.3)):0),-cos(angle)*d);
      if(f.start || h<=0) {
        group.localToWorld(impactWorld.copy(grasp));
        const short=beyond ? hit.range-1.7 : 3.2;
        group.localToWorld(floorWorld.set(beyond ? sin(angle)*short : 0,.95,beyond ? -cos(angle)*short : -short));
      }
    }
    // Keep the trailing arc in the room as the chair turns on a miss.
    group.worldToLocal(impact.copy(impactWorld));
    if(!captured && wide>.001) impact.lerp(group.worldToLocal(floor.copy(floorWorld)),wide);
    if(!captured && (h>0 || wide>.001)) grasp.copy(impact);
    const recovery=min(move.duration-hit.at,.68);
    const withdraw=ease(captured?.285:.099,recovery-.06,h);
    const drop=captured?0:ease(.004,.187,h)*(1-ease(.187,.467,h));
    const releaseGrip=ease(captured?.227:.053,captured?.367:.286,h);
    const flinch=ease(-.01,.049,h)*(1-ease(.049,.19,h));
    const clench=ease(-.078,.061,h)*(1-releaseGrip);
    const spread=lift*(1-clench);
    const scale=ease(.24,.506,t)*(1-ease(recovery-.36-.118*drop,recovery-.046,h));
    const distance=Math.hypot(enemyX,enemyZ);
    const melee=1-ease(1.36,6.74,distance);
    const size=scale*(.733+.071*charge+snap*.319+.037*flinch-.068*melee*(1-snap));
    const flare = ease(-.068,0,h)*(1-ease(.01,.091,h));
    // The last impact holds for .14 s. Cut the projection on the same
    // frame as the reverse-angle portrait, before it can cover the face.
    const cut=f.state?.mode==='victory' && f.state.modeTime>=.14;
    hand.visible=size>.001 && !cut;

    uniforms.employee.value.set(enemyX,grasp.y,enemyZ);
    uniforms.time.value=t;
    // A held command stores another pulse of current. On a dodge it drains
    // through the cuff as the fist sags and the fingers reopen.
    const current=(f.boss.delay||0)/.225;
    uniforms.power.value=(charge+current*.25)*(1-withdraw)*(1-drop);
    uniforms.fuse.value=(1-scale)*1.21+flare*.121;
    const yaw=Math.atan2(-grasp.x,-grasp.z);
    wrist.rotation.set(mix(.45+(.105+.205*melee)*lift,.17-.178*flinch,snap)+withdraw*.38-drop*.22,
      mix(-.23+.451*charge,yaw+1.602,snap)-withdraw*.88,
      mix(.061+.23*lift,.203-.13*clench,snap)+withdraw*.33+drop*.42,'YXZ');
    wrist.scale.setScalar(size);
    // Offset from the socket inside the hooked fingers, so the caught actor
    // can move with the entire gauntlet during the retraction.
    anchor.set(.036,.734,1.46).multiplyScalar(size).applyQuaternion(wrist.quaternion).add(grasp);
    const rise=ease(.24,release-.042,t);
    wrist.position.set(.79+(2.82-1.32*melee)*ease(.24,release-.25,t),
      1.46+(.012+.548*melee)*rise,-.52-(1.16-.31*melee)*lift);
    wrist.position.lerp(anchor,snap);
    wrist.position.y+=.31*sin(snap*PI)-.24*drop;
    wrist.position.x+=.52*drop;
    wrist.position.lerp(anchor.set(1.06,1.58,-.66),withdraw);
    for(let i=0;i<5;i++){
      const {links,spread:arc}=digits[i];
      const thumb=i===4;
      const bend=(1-lift)*.82+clench*(captured?.754:.973)+.049*sin(11*t+i*.54)
        +.215*drop;
      if(thumb) {
        links[0].rotation.set(-.18-.437*bend,arc-.515*bend,.61+.677*bend,'YXZ');
        links[1].rotation.set(-.095-.65*bend,-.199-.63*bend,0);
        links[2].rotation.set(-.121-.571*bend,-.209-.451*bend,0);
      } else {
        links[0].rotation.set(.127*spread-.081-.91*bend,arc*(.183+spread),0,'YXZ');
        links[1].rotation.x=-.147-1.37*bend;
        links[2].rotation.x=-.094-.99*bend;
      }
    }
    wrist.updateMatrixWorld(true);
    threads(f,wrist,digits,impact,captured,t+(f.boss.delay||0),cut?0:scale);
    lens(f,wrist,digits,hand.visible,captured);
  };
}
