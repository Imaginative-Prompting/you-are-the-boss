// The Rotunda · nested gilt orrery over the atrium.
// Architecture and three independently sprung rings share one material.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
const sector = TAU / 16;
const sin = Math.sin, cos = Math.cos;

function finish(rgb, metal = 0, light = 0, pattern = 0) {
  return {color:new THREE.Color(rgb).toArray(), surface:[metal,light,pattern]};
}
const lacquer = finish(0x20273b, .35);
const ink = finish(0x121725, .22);
const coffer = finish(0x30364e, .45, 0, 1);
const reveal = finish(0x080912, .1);
const bronze = finish(0xa66b39, .83);
const brass = finish(0xe5ae61, .91);
const edge = finish(0xffda94, .82);
const opal = finish(0xffddad, .17, 1.35);
const amber = finish(0xffac55, .23, .84);
const cutCrystal = finish(0xffdb9d, .77, .13, 2);
const brightCrystal = finish(0xffefcf, .51, .62, 2);
const mirrorCrystal = finish(0x838fbc, .82, .06, 2);
const filament = finish(0xffead2, .19, 3.6);

function polar(theta,r,h,t=0) {
  return [sin(theta)*r+cos(theta)*t, h, cos(theta)*r-sin(theta)*t];
}

// Convex triangles and quads. Flat normals retain hard bevels on the metal.
function geometry(capacity) {
  // Build directly into one vertex buffer. Shared interleaved data keeps
  // startup allocation and WebGL buffer binding overhead low.
  let data=new Float32Array(capacity*12), cursor=0;
  const indices=[];
  const u = new THREE.Vector3(), v = u.clone();
  function vertex(p,m) {
    data[cursor++]=p[0]; data[cursor++]=p[1]; data[cursor++]=p[2];
    data[cursor++]=u.x; data[cursor++]=u.y; data[cursor++]=u.z;
    data[cursor++]=m.color[0]; data[cursor++]=m.color[1]; data[cursor++]=m.color[2];
    data[cursor++]=m.surface[0]; data[cursor++]=m.surface[1]; data[cursor++]=m.surface[2];
  }
  function face(m,a,b,c,d) {
    if (cursor+48>data.length) {
      const more=new Float32Array(data.length*2);
      more.set(data);
      data=more;
    }
    const offset=cursor/12;
    u.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    v.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
    u.cross(v).normalize();
    vertex(a,m);vertex(b,m);vertex(c,m);
    if (d) vertex(d,m);
    indices.push(offset,offset+1,offset+2);
    if (d) indices.push(offset,offset+2,offset+3);
  }
  // Revolve a profile of (radius, height, material towards next point).
  function lathe(n, profile, start=0) {
    for (let i=0;i<n;i++) {
      const a = start+i*TAU/n, b = start+(i+1)*TAU/n;
      for (let k=0;k<profile.length-1;k++) {
        const [r,h,m] = profile[k], [R,H] = profile[k+1];
        if (m) face(m,polar(a,r,h),polar(a,R,H),polar(b,R,H),polar(b,r,h));
      }
    }
  }
  function finishMesh(material,name) {
    const g=new THREE.BufferGeometry();
    const buffer=new THREE.InterleavedBuffer(data.subarray(0,cursor),12);
    for (const [attr,offset] of [['position',0],['normal',3],['tint',6],['surface',9]]) {
      g.setAttribute(attr,new THREE.InterleavedBufferAttribute(buffer,3,offset));
    }
    g.setIndex(indices);
    g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,material);
    mesh.name=name;
    return mesh;
  }
  return {face,lathe,finishMesh,indexCount:()=>indices.length};
}

function vault(material) {
  const {face,lathe,finishMesh}=geometry(4400);
  // The faceted outer cornice aligns with every second window frame.
  lathe(16,[
    [19.56,14.01,ink],[18.72,13.68,bronze],[18.63,13.61,brass],
    [18.35,13.61,edge],[18.28,13.67,ink],[18.28,13.87,amber],
    [18.28,13.94,reveal],[18.28,14.13,lacquer],[17.49,14.13,brass],
    [17.43,14.19,ink],[17.43,14.29,opal],[17.42,14.42,bronze],
    [17.31,14.44,coffer],[9.05,16.4,bronze],[8.94,16.39,reveal],
    [8.88,16.05,brass],[8.79,15.98,ink],[8.37,15.98,edge],
    [8.33,16.04,amber],[8.33,16.21,reveal],[8.33,16.47,brass],
    [8.13,16.47,ink],[8.03,16.54,bronze],[8.03,16.85]
  ],-sector/2);

  for (let i=0;i<16;i++) {
    const a=(i+.5)*sector;
    // Fluted brass ribs. Tangent width narrows towards the oculus.
    function rib(r1,h1,w1,r2,h2,w2) {
      const profile=[
        [-1.05,.34,ink],[-1,.065,bronze],[-.78,0,lacquer],[-.18,0,brass],
        [.18,0,lacquer],[.78,0,bronze],[1,.065,ink],[1.05,.34]
      ];
      for (let k=0;k<profile.length-1;k++) {
        const [t,y,m]=profile[k],[T,Y]=profile[k+1];
        face(m,polar(a,r1,h1+y,t*w1),polar(a,r2,h2+y,t*w2),
          polar(a,r2,h2+Y,T*w2),polar(a,r1,h1+Y,T*w1));
      }
    }
    rib(18.7,13.1,.53,16.6,14.08,.34);
    rib(16.6,14.08,.34,9.14,15.86,.21);
    rib(9.14,15.86,.21,8.44,15.84,.24);
  }
  // Circular inner rim bridges the vaulted bays and the open sky.
  lathe(64,[
    [8.22,16.81,lacquer],[8.19,16.29,bronze],[8.10,16.25,brass],
    [7.88,16.25,edge],[7.81,16.32,opal],[7.81,16.5,ink],[7.81,16.84]
  ]);
  return finishMesh(material,'Rotunda • coffered vault');
}

function halo(material,r,n,depth,order) {
  const {face,lathe,finishMesh,indexCount}=geometry(n*84+4);
  // Hollow rolled profiles, gold clasp, milk glass and an inset luminous seam.
  lathe(n,[
    [r+.16,.15,edge],[r+.20,.11,brass],[r+.20,.025,bronze],
    [r+.16,0,opal],[r+.16,-.14,bronze],[r+.20,-.16,brass],
    [r+.20,-.23,edge],[r+.16,-.265,brass],[r+.075,-.265,amber],
    [r-.06,-.265,brass],[r-.17,-.265,bronze],[r-.17,-.13,opal],
    [r-.17,-.035,brass],[r-.17,.15,bronze],[r+.16,.15]
  ]);
  const mounting=indexCount();
  // Alternating cut crystal pendants evoke the six wings of the second form.
  for(let i=0;i<n;i++) {
    const a=(i+.5)*TAU/n;
    const wave=.5+.5*cos(a*6+order*Math.PI);
    const length=depth*(.28+.52*wave*wave+(i%3===0?.18:.025));
    const width=r*Math.PI/n*.65, w=width*.68;
    const top=-.25, end=top-length;
    const outer=polar(a,r+.19,top);
    const inner=polar(a,r-.16,top);
    const left=polar(a,r,top,-width);
    const right=polar(a,r,top,width);
    const drop=end+Math.min(.155,length*.32);
    const foot=polar(a,r+.105,drop);
    const back=polar(a,r-.082,drop);
    const rightTip=polar(a,r,drop,w);
    const leftTip=polar(a,r,drop,-w);
    const tip=polar(a,r-.04,end);
    face(i%3===0?brightCrystal:cutCrystal,outer,left,leftTip,foot);
    face(i%3===2?brightCrystal:mirrorCrystal,outer,foot,rightTip,right);
    face(mirrorCrystal,inner,back,leftTip,left);
    face(cutCrystal,inner,right,rightTip,back);
    face(brass,foot,leftTip,tip);
    face(brightCrystal,foot,tip,rightTip);
    face(mirrorCrystal,back,rightTip,tip);
    face(cutCrystal,back,tip,leftTip);
  }
  const mesh=finishMesh(material,'Rotunda • crystal orbit '+(order+1));
  mesh.userData.mounting=mounting;
  return mesh;
}

// Six fans cut from gold sheet, with a biconical lamp at their intersection.
function spindle(material) {
  const {face,lathe,finishMesh}=geometry(1900);
  lathe(12,[
    [.025,1.76,cutCrystal],[.76,.48,brass],[.815,.4,bronze],
    [.815,.23,edge],[.78,.18,filament],[.78,.02,brass],
    [.835,-.055,bronze],[.835,-.22,edge],[.74,-.36,cutCrystal],
    [.37,-.98,brightCrystal],[.24,-1.03,filament],[.018,-1.44]
  ]);
  lathe(36,[
    [.98,.18,edge],[1.03,.115,brass],[1.03,-.06,edge],
    [.975,-.13,bronze],[.94,-.13,ink],[.94,.18]
  ]);
  for(let i=0;i<6;i++) {
    const a=TAU*i/6;
    for(let j=-2;j<=2;j++) {
      const b=a+j*.148, d=Math.abs(j);
      const length=2.17-d*.32;
      const stem=polar(b,.925,.05,.07);
      const left=polar(b,1.43,-.13,-.104);
      const right=polar(b,1.43,-.13,.104);
      const ridge=polar(b,1.49,-.31,0);
      const end=polar(b,length,.35-d*.12,-.111);
      face(edge,stem,left,ridge);
      face(brass,stem,ridge,right);
      face(j===0?opal:brass,left,end,ridge);
      face(j===0?edge:bronze,ridge,end,right);
      face(ink,stem,right,end,left);
    }
  }
  return finishMesh(material,'Rotunda • sun lamp');
}

// A dedicated soft-box reflection follows both the action camera and meeting
// camera. No reflection render passes or real-time lights are needed.
function metalwork() {
  return new THREE.ShaderMaterial({
    name:'Rotunda • champagne anodised finish',
    side:THREE.DoubleSide,
    uniforms:{
      ascend:{value:0}, pulse:{value:0}, tick:{value:0},
      bays:{value:new Float32Array(16).fill(1)}
    },
    vertexShader:/* glsl */`
      attribute vec3 tint, surface;
      varying vec3 vSurf,vTint,vNormalW,vPoint;
      void main() {
        vec4 p=modelMatrix*vec4(position,1.);
        vPoint=p.xyz;
        vNormalW=mat3(modelMatrix)*normal;
        vTint=tint;
        vSurf=surface;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 vSurf,vTint,vNormalW,vPoint;
      uniform float ascend,pulse,tick;
      uniform float bays[16];
      float strip(float d,float w) {
        float aa=max(.003,fwidth(d)*.66);
        return min(1.,w/aa)*(1.-smoothstep(max(0.,w-aa),w+aa,abs(d)));
      }
      // Repeating sixteen-bay hand-inlaid fan motif. Distances in metres.
      vec3 marquetry(vec2 p,vec3 base) {
        float bay=floor(atan(p.x,p.y)*2.54647909+.5);
        float a=bay*.39269908;
        float occupied=bays[int(mod(bay+16.,16.))];
        vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
        float x=abs(q.x),r=q.y;
        float side=.19891*r-x;
        float border=min(min(side-.39,r-9.02),16.82-r);
        vec3 gold=vec3(.32,.151,.045)*(.2+.8*occupied);
        vec3 ivory=vec3(1.,.605,.27)*(.025+.975*occupied);
        vec3 c=base*(.34+.66*smoothstep(-.32,.6,border));
        c*=.95+.05*cos(232.*x/max(.5,r));
        float key=strip(border-.15,.054);
        c+=gold*.53*key;
        c+=ivory*.046/(1.+5.*abs(side-.38));
        float edge=min(r-9.7,16.12-r);
        float mask=smoothstep(0.,.035,min(edge,border-.38));
        float fan=abs(r-12.55)*.32+x;
        float frame=strip(fan-1.21,.034);
        float blade=x-.144*(r-10.);
        float highlight=(strip(blade,.022)+strip(blade-.21,.035));
        c+=mask*gold*(.49*frame+.7*highlight*smoothstep(12.99,13.02,r));
        float shape=abs(r-12.51)*.195+x;
        float lamp=strip(shape-.33,.03)+strip(shape-.45,.019);
        c+=mask*gold*lamp;
        c+=ivory*mask*((1.-smoothstep(.17,.22,shape))*.43+.053/(1.+4.*shape*shape));
        float line=strip(x,.032)*smoothstep(.57,.62,shape);
        c+=mask*ivory*line;
        return c*(.58+.42*occupied);
      }
      void main() {
        vec3 V=normalize(cameraPosition-vPoint);
        vec3 N=normalize(vNormalW);
        if(dot(N,V)<0.) N=-N;
        vec3 R=reflect(-V,N);
        vec3 sun=normalize(vec3(-.38,.16,-1.));
        vec3 bronze=vec3(1.,.5,.22);
        float horizon=1./(1.+10.*abs(R.y-.08));
        float key=max(0.,dot(R,sun));
        vec3 window=mix(vec3(.09,.075,.16),vec3(.19,.28,.58),smoothstep(-.2,.45,R.y));
        window+=horizon*mix(vec3(.84,.53,.52),vec3(2.,1.09,.49),key);
        window+=bronze*(pow(key,13.)*2.+pow(key,120.)*8.);
        float bar=1./(1.+65.*abs(R.y+.71));
        window+=vec3(1.08,.64,.32)*bar;
        float m=vSurf.x;
        float f=1.-clamp(dot(V,N),0.,1.);
        float oblique=f*f*f;
        vec3 diffuse=vTint*(vec3(.5,.49,.77)+max(0.,dot(N,sun))*vec3(2.2,1.07,.33));
        vec3 reflected=window*mix(vTint,vec3(1.),.51*oblique);
        vec3 c=diffuse*(1.-m*.78)+reflected*(m+.12);
        c+=window*(.013+.095*oblique);
        if (vSurf.z>.5 && vSurf.z<1.5) c=marquetry(vPoint.xz,c);
        float emission=vSurf.y;
        if (vSurf.z>1.5) {
          vec3 cut=refract(-V,N,.66);
          float twinkle=.5+.5*sin(tick*1.3 + dot(cut,vec3(9.,3.,16.)));
          float glint=pow(twinkle,24.);
          float band=abs(sin(cut.y*7.+cut.z*2.4+.5));
          c*=.48+.72*band;
          c+=vec3(.85,.81,.72)*glint*1.55;
          c+=vec3(.47,.35,.17)*oblique;
          c+=vec3(.32,.47,.67)*pow(1.-band,4.);
          emission*=.66+band*.57+glint;
        }
        c+=emission*vTint*(1.+ascend*.8+pulse*2.4);
        c+=ascend*(.34*c+vec3(.058,.019,.045));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

// The safe striking the company seal knocks the innermost pendants free.
// Pieces are scenery, with no collision or contribution to the boss hit zones.
function breakaway(ring) {
  const {face, finishMesh}=geometry(28);
  const tip=[0,.5,0], foot=[0,-.5,0];
  for(let i=0;i<4;i++) {
    const a=polar(i*TAU/4,1,0), b=polar((i+1)*TAU/4,1,0);
    face(i%2 ? cutCrystal : mirrorCrystal,tip,a,b);
    face(i%2 ? brightCrystal : brass,foot,b,a);
  }
  const material = new THREE.MeshStandardMaterial({
    metalness:.78, roughness:.18, vertexColors:true, side:THREE.DoubleSide
  });
  // Scale loose crystal only when it crosses the active lens. Use the
  // instance centre so every face shrinks together for each camera.
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 crystalEye=(modelViewMatrix*instanceMatrix[3]).xyz;
        transformed*=smoothstep(1.44,16.,dot(crystalEye,crystalEye));
      #endif
    `);
  };
  const template=finishMesh(material,'Crystal pendant');
  const g=template.geometry;
  g.setAttribute('color',g.getAttribute('tint'));
  const count=48;
  const cloud=new THREE.InstancedMesh(g,material,count*2);
  cloud.name='Rotunda • broken crystal';
  cloud.visible=false;
  cloud.frustumCulled=false;
  const pose=new THREE.Object3D();
  const drops=[];
  let elapsed=0, broken=false;
  const gravity=20.5;
  function release() {
    if(broken) return false;
    broken=true;
    elapsed=0;
    ring.geometry.setDrawRange(0,ring.userData.mounting);
    ring.updateMatrix();
    for(let i=0;i<count;i++) {
      const a=TAU*(i+.5)/count;
      const position=new THREE.Vector3(...polar(a,2.63,-.44)).applyMatrix4(ring.matrix);
      const pitch=sin(17.87*i);
      const flight=Math.sqrt(2*(position.y-.08)/gravity);
      drops[i]={
        position, flight, delay:.062*(1+pitch),
        height:.43+.19*cos(6*a)+.07*pitch,
        spin:1.6+3.5*cos(9.2*i),
        vx:cos(a)*.66+.82*sin(31.98*i),vz:sin(a)*.73+.66*cos(17.63*i),
        sx:cos(14.6*i),sz:sin(14.6*i)
      };
    }
    cloud.visible=true;
    return true;
  }
  function reset() {
    ring.geometry.setDrawRange(0,Infinity);
    cloud.visible=false;
    broken=false;
  }
  function update(dt) {
    if(!cloud.visible) return;
    elapsed+=dt;
    if(elapsed>2.35) {
      cloud.visible=false;
      return;
    }
    let index=0;
    for(let i=0;i<count;i++) {
      const d=drops[i];
      const t=Math.max(0,elapsed-d.delay);
      const since=t-d.flight;
      const after=Math.max(0,since);
      const travel=Math.min(t,d.flight)+after*.34;
      const x=d.position.x+d.vx*travel;
      const z=d.position.z+d.vz*travel;
      // Inelastic rebounds. The second piece shears off on impact.
      const pieces=since<0 ? 1 : 2;
      for(let k=0;k<pieces;k++) {
        const sign=k ? 1 : -1;
        const spread=sign*after*(1.52-.46*after);
        const arc=d.flight*(.24+.07*d.sx+.08*k);
        const first=after<2*arc;
        const age=first?after:after-2*arc;
        const rebound=age*gravity*((first?arc:arc*.28)-age*.5);
        const y=since<0?d.position.y-gravity*t*t*.5:.045+Math.max(0,rebound);
        pose.position.set(x+d.sx*spread,y,z+d.sz*spread);
        pose.rotation.set(d.spin*t+after*7*sign,i+t*2.7,t*d.vx*4);
        const fade=1-THREE.MathUtils.smoothstep(after,.44,1.04);
        const scale=since<0?1-.44*t/d.flight:fade*(k?.31:.45);
        pose.scale.set(.102*scale,d.height*scale,.125*scale);
        pose.updateMatrix();
        cloud.setMatrixAt(index++,pose.matrix);
      }
    }
    cloud.count=index;
    cloud.instanceMatrix.needsUpdate=true;
  }
  return { cloud,release,reset,update,dispose() {
    cloud.removeFromParent(); cloud.dispose(); g.dispose(); material.dispose();
  }};
}

// Power to a pair of bays dies with the workstation beneath it. The lift
// and executive desk are the last two to go dark.
const circuit=[7,3,3,7,5,5,1,1,6,0,0,4,4,6,2,2];

export default function build({scene,on,emit}) {
  const material=metalwork();
  const roof=vault(material);
  const rings=[
    halo(material,6.35,96,1.54,0),
    halo(material,4.59,72,1.25,1),
    halo(material,2.63,48,.96,2)
  ];
  const levels=[13.74,12.6,11.32];
  const speeds=[.028,-.046,.065];
  const amplitudes=[.64,1.1,1.72];
  let clock=0, power=0, pulse=0, transformed=false;
  rings.forEach((ring,i)=> {ring.position.y=levels[i];});
  const core=spindle(material);
  core.position.y=11.85;
  const crystals=breakaway(rings[2]);
  const unhookStrike=on?.('strike',({move,index,zones})=>{
    const seal=zones?.[0];
    if(move?.id!==5 || index!==0 || !seal || Math.hypot(seal.x,seal.z)>2.8) return;
    if(crystals.release()) {
      pulse=Math.max(pulse,.21);
      emit?.('chandelier',{x:0,z:0});
    }
  });
  const unhookDuel=on?.('duel',crystals.reset);
  scene.add(roof,core,...rings,crystals.cloud);
  return {
    update(state,dt) {
      if(!dt) return;
      const target=state.phase===2;
      if (target&&!transformed) pulse=1;
      transformed=target;
      power=THREE.MathUtils.damp(power,Number(target),3.1,dt);
      pulse=Math.max(0,pulse-dt*.8);
      clock+=dt;
      const uniforms=material.uniforms;
      const gone=state.mode==='win'?8:(state.index||0);
      const fade=state.mode==='victory'?THREE.MathUtils.smoothstep(state.modeTime,1.76,1.93):0;
      const powerLines=uniforms.bays.value;
      for(let i=0;i<16;i++) {
        powerLines[i]=circuit[i]<gone ? 0 : circuit[i]===gone ? 1-fade : 1;
      }
      crystals.update(dt);
      uniforms.ascend.value=power;
      uniforms.pulse.value=pulse;
      uniforms.tick.value=clock;
      core.position.y=11.85+.1*sin(clock*1.3)+power*1.4;
      core.rotation.y-=dt*(.092+power*.19+pulse*1.72);
      for(let i=0;i<rings.length;i++) {
        const ring=rings[i];
        ring.rotation.y+=speeds[i]*dt*(1+2.4*power+18*pulse);
        ring.rotation.x=(.22+.05*i)*power*sin(clock*.42+i*2);
        ring.rotation.z=(.22+.05*i)*power*cos(clock*.42+i*2);
        ring.position.y=levels[i]+sin(clock*.86+2*i)*.074+amplitudes[i]*power;
      }
    },
    dispose() {
      unhookStrike?.();
      unhookDuel?.();
      crystals.dispose();
      for(const obj of [roof,core,...rings]) {
        obj.removeFromParent();
        obj.geometry.dispose();
      }
      material.dispose();
    }
  };
}
