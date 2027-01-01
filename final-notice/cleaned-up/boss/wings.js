// THE CLOUD • Articulated six-vane turbine. All six wings share a skeleton,
// with one skinned draw for the metalwork and one for the hot filaments.
import * as T from 'three';

const tau = Math.PI * 2;
const smooth = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x-a)/(b-a)));
  return u*u*(3-2*u);
};
const palettes = {
  ink: 0x151629, plum: 0x512641, shade: 0x361f25, steel: 0x594660, rose: 0xaa5a2c,
  brass: 0xd58b37, gold: 0xffbc56, sun: 0xffdf94, pearl: 0xffefd0, ember: 0xff9224, hot: 0xffedc1
};
const colors = Object.fromEntries(Object.entries(palettes).map(([k,hex])=>[k,new T.Color(hex)]));

// Planform at full extension. Right and left assemblies share these templates.
// Positions are measured from the root of the drive shaft in metres.
const patterns = [
  {
    wrist:[.56,.47,.1], width:.111, height:.18,
    tips:[[1.13,1.52],[1.59,1.46],[1.88,1.26],[2.02,1.04],[1.99,.80],[1.76,.59]]
  }, {
    wrist:[.73,.035,.18], width:.13, height:0,
    tips:[[2.58,.42],[2.55,.14],[2.40,-.11],[2.16,-.32],[1.87,-.48],[1.49,-.52]]
  }, {
    wrist:[.54,-.34,.035], width:.115, height:-.205,
    tips:[[2.03,-.955],[1.84,-1.16],[1.57,-1.36],[1.24,-1.44],[.89,-1.41]]
  }
];

// Quads are kept planar and hard edged to give the metallic inlay a cut facet.
function surface() {
  const xyz=[], rgb=[], joints=[], weights=[], faces=[];
  function vert(point,color,index) {
    xyz.push(point[0],point[1],point[2]);
    rgb.push(color.r,color.g,color.b);
    joints.push(index,0,0,0);
    weights.push(1,0,0,0);
  }
  function panel(a,b,c,d,color,index) {
    const n=xyz.length/3;
    const col=colors[color];
    vert(a,col,index);
    vert(b,col,index);
    vert(c,col,index);
    vert(d,col,index);
    faces.push(n,n+1,n+2,n,n+2,n+3);
  }
  function geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints,4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights,4));
    g.setIndex(faces);
    g.computeVertexNormals();
    return g;
  }
  return {panel,geometry};
}

function workshop() {
  const metal=surface(), filaments=surface(), bones=[], roots=[];

  function part(side, parent, at, name, angle=0) {
    const bone = new T.Bone();
    const index=bones.push(bone)-1;
    const [x,y,z]=at;
    bone.name = name;
    bone.position.set(side*x,y,z);
    if(parent) parent.bone.add(bone);
    else roots.push(bone);
    const origin=parent ? [x+parent.origin[0], y+parent.origin[1], z+parent.origin[2]] : [x,y,z];
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const point=(u,v,w)=>[side*(origin[0]+u*cos-v*sin),origin[1]+u*sin+v*cos,origin[2]+w];
    function quad(a,b,c,d,color,face=1) {
      const batch=(color==='hot'||color==='ember') ? filaments : metal;
      if (side*face>0) batch.panel(a,b,c,d,color,index);
      else batch.panel(a,d,c,b,color,index);
    }
    return {bone,origin,point,quad};
  }

  function assemble(material,litMaterial) {
    const solid=new T.SkinnedMesh(metal.geometry(),material);
    const hot=new T.SkinnedMesh(filaments.geometry(),litMaterial);
    solid.name='Six wings • Gilded drive assembly';
    hot.name='Six wings • Fibre optics';
    solid.add(...roots);
    solid.updateMatrixWorld(true);
    const skeleton=new T.Skeleton(bones);
    for(const mesh of [solid,hot]) {
      mesh.bind(skeleton,new T.Matrix4());
      mesh.frustumCulled=false;
      mesh.userData.dynamic=true;
      // The arms extend conventionally to 2.6 m from the shoulder.
      mesh.boundingSphere = new T.Sphere(new T.Vector3(),4);
    }
    return [solid,hot];
  }
  return {part,assemble};
}

// Swept bevel cross-sections. Solid through the centre, polished on both sides.
// Each row gives longitudinal position, half-width, curve and relief.
function blade(part, profile, rails, front, inset=0) {
  const {point,quad}=part;
  for(const face of [-1,1]) {
    let prev;
    for(let i=0;i<profile.length;i++){
      const [x,w,bend,h]=profile[i];
      const ring=rails.map(([f,z])=>point(x,bend+f*w,face*(inset+z*h)));
      if(prev) {
        const palette=typeof front[0]==='string'?front:front[i-1];
        for(let j=0;j<rails.length-1;j++) {
          quad(prev[j],ring[j],ring[j+1],prev[j+1],palette[j],face);
        }
      }
      prev=ring;
    }
  }
}

// Every primary is a fountain pen with a bifurcated tip, an inset breather
// shaped like the company seal and a plum enamel sleeve over the reservoir.
function vanes(part,length,width,number,tier) {
  const l=length,w=width;
  const arc=(number-2)*-.17*w;
  const ridge=[
    [-1,0],[-.80,.46],[-.22,.94],[-.105,1],[.105,1],[.22,.94],[.78,.60],[1,0]
  ];
  const profile=[
    [-.045,.32*w,0,.014],[.19*l,.86*w,0,.033],[.39*l,.81*w,arc*.32,.034],
    [.62*l,w,arc*.73,.03],[.695*l,.89*w,arc*.84,.027],
    [.934*l,.22*w,arc,.011],[l,.01*w,arc,.002]
  ];
  const root=['brass','rose','brass','ink','gold','ink','sun'];
  const body=['sun',number%2?'brass':'gold','rose','ember','pearl','brass','pearl'];
  const nib=['sun','gold','sun','ink','pearl','brass','pearl'];
  const tip=['pearl','sun','gold','hot','sun','sun','pearl'];
  blade(part,profile,ridge,[root,root,body,nib,nib,tip]);

  // Second, stepped armour layer over the base of each flight feather.
  const edge=[[-1,0],[-.73,.72],[-.27,1],[.34,1],[.81,.64],[1,0]];
  const plateLen=l*(.43+.055*(number%2));
  const plate=[
    [-.09,.42*w,0,.012],[plateLen*.38,.89*w,.015,.026],
    [plateLen*.67,.79*w,.01,.032],[plateLen,.04*w,arc*.4,.009]
  ];
  blade(part,plate,edge,[
    ['rose','ink','steel','plum','sun'],
    ['gold','shade','plum','ink','pearl'],
    ['sun','rose','gold','brass','sun']
  ],.029);

  const {point,quad}=part;
  for(const face of [-1,1]) {
    // The punched slit in the nib is framed with two sloping bevels.
    const frame=(r,z)=>{
      const size=r*w;
      const p=(u,v)=>point(l*.62+u*size,arc*(.73+u*size/l*1.57)+v*size,face*(z-u*size*.024/l));
      return [p(-1,0),p(0,-.59),p(1,0),p(0,.59)];
    };
    const edge=frame(.66,.0305);
    const rim=frame(.47,.038);
    const glass=frame(.35,.034);
    for(let i=0;i<4;i++) {
      const n=(i+1)%4;
      quad(edge[i],edge[n],rim[n],rim[i],['rose','sun','pearl','gold'][i],face);
      quad(rim[i],rim[n],glass[n],glass[i],i%2?'shade':'ink',face);
    }
    quad(...glass,'ink',face);
    quad(...frame(.195,.0348),'hot',face);
    // Three punched contact pads repeat the corporate seal.
    for(let i=0;i<3;i++){
      const x=plateLen*(.40+i*.09), ww=.019-.002*i;
      const z=face*(.029+.026+.006*(x/plateLen-.38)/.29+.00075);
      const p=(u,v,d)=>point(x+u,v+.012,z+face*d);
      quad(p(0,-ww,0),p(.017,-ww,.0005),p(.032,ww,.0006),p(.015,ww,0),
        i===0&&tier===1?'hot':'gold',face);
    }
  }
}

function strut(part,length,depth) {
  const rails=[[-1,0],[-.84,.7],[-.62,.85],[-.38,.86],[-.29,.96],
    [-.18,.96],[.38,.96],[.7,.92],[.84,.86],[1,0]];
  const profile=[[-.07,.092,0,.072],[.18*length,.165,.04,.09],
    [.51*length,.13,.078,.075],[.84*length,.16,.046,.08],[length,.13,0,.08]];
  const cap=['rose','gold','brass','ink','gold','plum','shade','pearl','rose'];
  const arm=['sun','ink','plum','rose','hot','ink','gold','sun','brass'];
  const point=(x,y,z)=>part.point(x,y,z+depth*x/length);
  blade({point,quad:part.quad},profile,rails,[cap,arm,arm,cap]);
}

function bearing(part,radius) {
  const {point,quad}=part;
  const rings=[
    [1,0],[1,.40],[.93,.58],[.82,.62],[.74,.55],[.7,.57],[.63,.66],
    [.55,.66],[.50,.61],[.42,.61],[.35,.72],[.07,.79]
  ];
  const band=['ink','brass','sun','rose','shade','ink','ember','brass','ink','sun','hot'];
  for(const face of [-1,1]) {
    const n=16;
    let prev;
    for(let i=0;i<=n;i++) {
      const angle=tau*i/n;
      const co=Math.cos(angle)*radius,si=Math.sin(angle)*radius;
      const ring=rings.map(([r,h])=>point(r*co,r*si,face*radius*h));
      if(prev) {
        for(let j=0;j<band.length;j++) {
          let col=band[j];
          if(j===2&&i%2)col='gold';
          if(j===6&&i%4===0)col='ink';
          quad(prev[j],ring[j],ring[j+1],prev[j+1],col,face);
        }
      }
      prev=ring;
    }
    // Luminous rivet through the bearing centre.
    const diamond=(x,y,z)=>point(x*radius,y*radius,face*z*radius);
    quad(diamond(-.26,0,.8),diamond(0,-.34,.8),diamond(.26,0,.8),diamond(0,.34,.8),'hot',face);
  }
}

// On each axle three raised brass sectors revolve over the illuminated ring.
// They accelerate under load, then coast down when the motors lose power.
function governor(part,radius) {
  const {point,quad}=part;
  for(const face of [-1,1]) {
    const p=(angle,rad,z)=>point(radius*rad*Math.cos(angle),radius*rad*Math.sin(angle),face*z*radius);
    for(let i=0;i<3;i++) {
      const base=i*tau/3;
      for(let k=0;k<4;k++){
        const a=base+k*.354,b=a+.354;
        const inside=k===0?.49:.47;
        quad(p(a,.73,.67),p(b,.73,.67),p(b,.64,.74),p(a,.64,.74),'sun',face);
        quad(p(a,.64,.74),p(b,.64,.74),p(b,inside,.74),p(a,inside,.74),k===0?'rose':'ink',face);
        quad(p(a,inside,.74),p(b,inside,.74),p(b,.43,.685),p(a,.43,.685),'gold',face);
      }
      quad(p(base,.62,.75),p(base+.15,.62,.75),p(base+.21,.5,.75),p(base+.06,.5,.75),'pearl',face);
    }
  }
}

// Projection into the same vertical plane as the fighter, measured in metres.
// A patterned dissolve is strictly local: only the pixels between this camera
// and the opponent are cut out. Other views keep the intact physical wings.
function protectSightline(assembly,wiring) {
  const target={value:new T.Vector4(0,0,0,0)};
  let ctx;
  function track(_renderer,_scene,camera) {
    const enemy = ctx?.state.enemy;
    if(enemy && ctx.staffRoot?.visible && camera===ctx.camera && ctx.state.mode==='fight' && !ctx.photo?.active) {
      target.value.set(enemy.x,.95,enemy.z,1);
    } else {
      target.value.w=0;
    }
  }
  for(const mesh of [assembly,wiring]) {
    mesh.onBeforeRender=track;
    const material=mesh.material;
    material.customProgramCacheKey=()=>'seraph-wing-sightline';
    material.onBeforeCompile=shader=>{
      shader.uniforms.rivalFocus=target;
      const fields='uniform vec4 rivalFocus; varying vec4 wingPlane;\n';
      shader.vertexShader=fields+shader.vertexShader.replace(
        '#include <project_vertex>',`
        #include <project_vertex>
        vec3 rival=(viewMatrix*vec4(rivalFocus.xyz,1.)).xyz;
        wingPlane=vec4(mvPosition.xy*rival.z-rival.xy*mvPosition.z,
                       mvPosition.z,mvPosition.z-rival.z);`
      );
      shader.fragmentShader=fields+shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        if (rivalFocus.w>.5 && wingPlane.w>-.28) {
          vec2 dist=abs(wingPlane.xy/wingPlane.z);
          dist.y=max(0.,dist.y-.51);
          float cover=(1.-smoothstep(.35,.74,length(dist)))*smoothstep(-.28,.1,wingPlane.w);
          vec2 cell=floor(gl_FragCoord.xy);
          float dotMask=fract(dot(cell,vec2(.4375,.1875)));
          if (cover>dotMask) discard;
        }`
      );
    };
  }
  return context=>{ ctx=context; };
}

function mountWing(work,side,tier,tipsOut) {
  const {wrist,width,tips,height}=patterns[tier];
  const [a,b,c]=wrist;
  const name=(side>0?'L':'R')+' • vane '+(tier+1);
  const shoulder = work.part(side,null,[.46,.15+height,.32],name,Math.atan2(b,a));
  strut(shoulder,Math.hypot(a,b),c);
  const knuckle = work.part(side,shoulder,wrist,name+' • iris');
  bearing(knuckle,width*1.66);
  const spindle=work.part(side,knuckle,[0,0,0],name+' • clutch');
  governor(spindle,width*1.66);
  const nibs=[];
  const fingers=tips.map(([x,y],i)=>{
    const f=i/(tips.length-1)-.5;
    const offx=-f*.16, offy=-f*.27;
    const dx=x-a-offx,dy=y-b-offy;
    const finger=work.part(side,knuckle,[offx,offy,-.096*f],
      name+' • quill '+i, Math.atan2(dy,dx));
    const span=Math.hypot(dx,dy), size=width*(1.08-.05*i);
    vanes(finger,span,size,i,tier);
    const focus=finger.point(span,(2-i)*.17*size,0);
    const nib=new T.Vector3(focus[0]-side*finger.origin[0],focus[1]-finger.origin[1],focus[2]-finger.origin[2]);
    nibs.push(nib);
    if(i===1) {
      const tip=new T.Object3D();
      tip.name=name+' • Iridium point';
      tip.position.copy(nib);
      finger.bone.add(tip);
      tipsOut.push(tip);
    }
    return finger.bone;
  });
  return {side,tier,shoulder:shoulder.bone,knuckle:knuckle.bone,clutch:spindle.bone,fingers,nibs};
}

// The lower fan skims the floor in a bank. Solve each rigid pen's minimum
// pitch in the wrist's coordinate system so it can slide without stretching.
function floorConstraint() {
  const rotation=new T.Quaternion(), up=new T.Vector3(), offset=new T.Vector3(), axis=new T.Vector3();
  const arc=x=>Math.asin(Math.min(1,Math.max(-1,x)));
  return (torso,{shoulder,knuckle,fingers,nibs})=>{
    const scale=shoulder.scale.x;
    rotation.copy(torso.quaternion).multiply(shoulder.quaternion);
    const shoulderY=torso.position.y+offset.copy(shoulder.position).applyQuaternion(torso.quaternion).y;
    const hingeY=shoulderY+scale*offset.copy(knuckle.position).applyQuaternion(rotation).y;
    rotation.multiply(knuckle.quaternion).invert();
    up.set(0,1,0).applyQuaternion(rotation);
    for(let i=0;i<fingers.length;i++) {
      const finger=fingers[i];
      offset.copy(nibs[i]).applyQuaternion(finger.quaternion);
      const rise=up.dot(offset);
      const y=hingeY+(up.dot(finger.position)+rise)*scale;
      if(y>=.20)continue;
      const correction=(y<=-.04 ? .08-y : (.20-y)**2/.48)/scale;
      const radius=offset.length();
      const angle=arc((rise+correction)/radius)-arc(rise/radius);
      axis.crossVectors(offset,up).normalize();
      finger.quaternion.premultiply(rotation.setFromAxisAngle(axis,angle));
    }
  };
}

export function build(rig,m) {
  const work=workshop(), wings=[];
  rig.wingtips=[];
  for(const side of [-1,1]) for(let tier=0;tier<3;tier++) {
    wings.push(mountWing(work,side,tier,rig.wingtips));
  }
  rig.splitTips=[rig.wingtips[1],rig.wingtips[4]];
  const metal=m.gold.clone();
  metal.name='THE CLOUD • Machined gold';
  metal.color.setHex(0xffffff);
  metal.vertexColors=true;
  metal.metalness=.71;
  metal.roughness=.27;
  const light = new T.MeshBasicMaterial({color:0xffffff, vertexColors:true});
  light.name='THE CLOUD • Filaments';
  const [assembly,wiring]=work.assemble(metal,light);
  const view=protectSightline(assembly,wiring);
  const clearFloor=floorConstraint();
  let revolutions=0;
  (rig.torso||rig.seraph).add(assembly,wiring);
  if(!rig.torso)assembly.position.y=wiring.position.y=2;
  return function animate(s) {
    if (s.shift === 0) return;
    view(s.ctx);
    const {state,boss:b,time}=s;
    const transform=state.mode==='transform' ? state.modeTime/(state.modeDuration||5) : 1;
    const striking=b.action==='attack' && b.move;
    const age=b.actionTime||0;
    const first=striking ? striking.windup : 0;
    const end=striking ? striking.duration : 0;
    const active=striking ? 1-smooth(end-.34,end,age) : 0;
    const charged=striking && striking.id>=12 ? smooth(.24,.48,age) : 0;
    const speed=Math.min(1,Math.hypot(b.vx||0,b.vz||0)/5.35);
    const strafe=((b.vx||0)*Math.cos(b.yaw)-(b.vz||0)*Math.sin(b.yaw))/5.35;
    const death=state.mode==='defeat' ? smooth(.14,1.21,state.modeTime) : 0;
    const tension=Math.min(1,b.flash||0);
    let flare=0;
    if(striking) {
      for(const hit of striking.hits) {
        // Pass a wave of light down the nibs the moment tracking locks.
        const h=age-hit.at+(hit.lock??.17);
        flare=Math.max(flare,smooth(-.055,.012,h)*(1-smooth(.04,.25,h)));
      }
    }

    wiring.visible=transform>.51;
    const ignite=smooth(.60,.68,transform)*(1-smooth(.715,.79,transform));
    const live=1-.9*death;
    const power=1+.13*Math.sin(time*3.2)+active*.32;
    light.color.setRGB(2.7*power+9*flare+16*ignite,2.1*power+6*flare+9*ignite,
      1.26*power+2.7*flare+5*ignite).multiplyScalar(live);
    const drive=1.2+speed*1.8+2.7*active+5*flare+7*ignite;
    revolutions=(revolutions+Math.min(.08,s.dt||0)*(1-death)*drive*(state.reduceFX?.33:1))%tau;

    for(const wing of wings) {
      const {tier,side,shoulder,knuckle,fingers}=wing;
      const level=tier-1;
      const beat=time*2.4-tier*.75+side*.065;
      const breath=Math.sin(beat);
      const lift=Math.cos(beat);
      const opening=transform-.013*tier;
      const locked=1-smooth(.575,.682,opening);
      const spread=smooth(.589,.68,opening)*(1-smooth(.88,1,transform));
      const overshoot=smooth(.615,.68,opening)*(1-smooth(.68,.763,opening));
      // The upper, middle and lower spars lift in succession. Pressure on
      // the outside wing banks the seraph visibly into a strafing turn.
      let rake=-.23-.105*breath-.19*speed-.085*side*strafe;
      let climb=.036*breath-.061*level-.08*speed-.075*side*strafe;
      let pitch=.09*lift-.07;
      let hinge=-.07*lift;
      let open=.015*breath;
      if(striking) {
        const hit=striking.hits;
        const family=striking.id%4;
        // The first 240 ms are shared by the tap and its hold variation.
        const quick=(1-charged)*active;
        const heavy=charged*active;
        const lock=first-(hit[0]?.lock??.17);
        const set=smooth(0,.22,age);
        const release=smooth(lock,first+.022,age);
        const snap=release*(1-smooth(first+.04,first+.38,age));
        const draw=set*(1-release);

        if(family===0) {
          // Asset Split. Back-swing to each opposite corner then slash,
          // -X first. Six blades overlap along the line of each cut.
          const cut=side<0 ? first : (hit[1]?.at??first+.36);
          const stroke=smooth(cut-.17,cut+.018,age);
          const prime=set*(1-stroke)*quick;
          const swing=stroke*(1-smooth(cut+.04,cut+.41,age))*quick;
          rake+=-.33*prime+1.64*swing;
          climb+=side*(-.27*prime+.45*swing)+level*.27*(prime+swing);
          hinge+=.63*swing;
          pitch+=.27*side*prime;
          open-=.32*(prime+swing);

          // Halo Effect. Every disc is punched out by its own pair of vanes.
          if(heavy>0) {
            const d=age-(hit[tier]?.at??first);
            const thump=smooth(-.17,.016,d)*(1-smooth(.06,.38,d));
            const ready=1-smooth(-.18,.065,d);
            rake+=heavy*(-.38*ready+.73*thump);
            climb+=heavy*(.19*side*ready-.34*side*thump);
            pitch+=heavy*(.55*ready-1.12*thump);
            open+=heavy*(.15*thump-.25*ready);
          }
        } else if(family===1) {
          // Liquidate. Draw the feathers into one tight spindle above
          // the chassis and fling it apart with the implosion.
          const second=age-(hit[1]?.at??first+.45);
          const plume=smooth(-.13,.01,second)*(1-smooth(.06,.31,second));
          rake+=quick*(-.79*draw+.55*snap-.13*plume);
          climb+=quick*((.28+.37*level)*draw-.085*level*snap+.18*plume);
          pitch+=quick*(-.49*draw+.18*snap);
          hinge-=quick*.17*draw;
          open+=quick*(-.45*draw+.12*snap);

          // Final Notice. Raise the quills like cathedral spires. Three
          // descending gestures pass the decree up to the orbital array.
          if(heavy>0) {
            let sign=0;
            for(const h of hit) {
              const d=age-h.at;
              sign+=smooth(-.2,.025,d)*(1-smooth(.05,.35,d));
            }
            rake+=heavy*(-.18*draw+.19*sign);
            const lower=smooth(first-.17,first+.01,age);
            climb+=heavy*((.58+.22*level)*(1-lower)-(.22-.16*level)*lower-.13*sign);
            pitch+=heavy*(.55*draw-.43*sign);
            open+=heavy*(-.20*draw+.11*sign);
            hinge+=heavy*.21*sign;
          }
        } else if(family===2) {
          // Light Audit and the slide projector. Alternating wings absorb
          // the recoil on the held version as the aim sweeps left to right.
          let thrust=0, slew=0;
          for(const h of hit) {
            const d=age-h.at;
            const fire=smooth(-.105,.023,d)*(1-smooth(.045,.315,d));
            thrust=Math.max(thrust,fire);
            slew+=(h.turn||0)*smooth(-.21,-.09,d)*(1-smooth(.03,.19,d));
          }
          const braced=draw*(1-.43*charged);
          rake+=active*(.27*braced-.49*thrust+.54*side*slew);
          climb+=active*(-.094*level*braced-.17*thrust+.39*side*slew);
          pitch+=active*(.25*braced-.38*thrust);
          hinge+=active*(.23*braced-.21*thrust);
          open+=active*(.069*braced-.24*thrust);
        } else {
          // Data Mining. A fork with two elevated contacts, both folding
          // back as the middle wings pull the catch towards the core.
          const pull=smooth(first-.18,first-.018,age)*(1-smooth(first,first+.25,age));
          const yank=smooth(first,first+.24,age);
          const burst=age-(hit[1]?.at??first+.55);
          const detonate=smooth(-.15,.03,burst)*(1-smooth(.07,.42,burst))*heavy;
          rake+=active*(-.18*draw+(tier===1?.94:.35)*pull-.62*yank)+.95*detonate;
          climb+=active*(-.14*level*draw+.31*level*yank)-.27*level*detonate;
          pitch+=active*(.7*draw-.46*pull);
          hinge+=active*(.24*pull-.13*yank);
          open+=active*(.055*draw-.34*yank)+.44*detonate;
        }
      }
      // Buckle on damage. Losing the duel cuts the motors in descending
      // pairs and the tips close into a trailing bundle behind the suit.
      rake-=.19*tension+.63*death;
      climb+=.064*tension+death*(.30*level-.13);
      open-=.27*death;
      // The half-health reveal has a physical stop and a recoil, staggered
      // by one wing pair at a time. Its timing also works for the short cut.
      rake+=-.88*locked+.18*spread+.14*overshoot;
      climb+=locked*(.40*level+.03)+.04*overshoot;
      pitch+=.58*locked;
      hinge-=.29*locked;
      open+=-.38*locked+.08*overshoot;
      shoulder.scale.setScalar(1-.42*locked+.044*overshoot);
      shoulder.rotation.set(pitch,side*rake,side*climb,'YZX');
      knuckle.rotation.set(0,side*hinge,side*.031*lift,'YZX');
      wing.clutch.rotation.z=side*((tier===1?-1:1)*revolutions+tier*.61);
      for(let i=0;i<fingers.length;i++) {
        const f=.5-i/(fingers.length-1);
        const lag=Math.sin(beat-i*.31-.43);
        const fluted=.13*f+.029*lag;
        fingers[i].rotation.set(f*.12,side*fluted,side*(f*open+.014*lag),'YZX');
      }
      if(rig.torso && tier===2)clearFloor(rig.torso,wing);
    }
  };
}
