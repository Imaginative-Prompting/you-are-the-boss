// The departures lift. Local +Z is out through the doors, toward the boardroom.
import * as THREE from 'three';
import {emblemGeometry} from './emblem.js';
import {contains} from '../combat/zones.js';

const PI = Math.PI;
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);

// [reflectance, roughness, metalness, light, light circuit]
// The light circuits let the cabin come alive separately from the house lights.
const enamel = [0x171d30, .24, .40];
const recess = [0x080d15, .42, .29];
const slate  = [0x373b52, .31, .50];
const copper = [0xbb7248, .29, .84];
const bronze = [0x845339, .29, .78];
const brass  = [0xe3a958, .22, .78];
const gilt   = [0xffda92, .22, .73, .075];
const light  = [0xffc37b, .34, .21, .92, 1];
const ivory  = [0xe7ab75, .38, .12, .61, 2];
const beacon = [0xffcf7d, .31, .28, 1.27, 3];
const crack  = [0x572c10, .51, .28, .16, 12];

function finish(signals,status,tint) {
  const material = new THREE.MeshStandardMaterial({vertexColors:true});
  material.onBeforeCompile = s => {
    s.uniforms.liftSignals = signals;
    s.uniforms.liftStatus = status;
    s.uniforms.liftTint = tint;
    const vary = 'varying vec4 surface; varying vec3 here; varying vec3 worldP; uniform vec4 liftStatus;\n';
    s.vertexShader = 'attribute vec4 treatment;'+vary + s.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        surface=treatment;
        here=position;
        worldP=(modelMatrix*vec4(position,1.0)).xyz;
        // Keep dormant fractures off the rasterizer and preserve early depth.
        if (surface.w>11.5 && (position.x<0.0?liftStatus.x:liftStatus.y)<0.0) transformed=vec3(0.);
      `);
    s.fragmentShader = vary+'uniform vec3 liftSignals; uniform vec3 liftTint;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = surface.x;
        // Horizontal striations on the rolled copper plates, softened at a distance.
        float span = fwidth(here.y);
        float grain = sin(here.y*840.0 + here.x*1.9 + sin(here.y*631.0));
        float fadeBrush = 1.0 - smoothstep(.001,.012,span);
        float brush = grain * fadeBrush + (1.0-smoothstep(.004,.028,span)) * .45 * sin(here.y*258.0);
        roughnessFactor += brush * .045 * surface.y;
        diffuseColor.rgb *= 1.0 + surface.y * (brush * .085 + .043*sin(here.x*38.0));
      `)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=surface.y;')
      .replace('#include <emissivemap_fragment>', `
        float strength = surface.w < .5 ? 1.0 : (surface.w < 1.5 ? liftSignals.x :
                         (surface.w < 2.5 ? liftSignals.y : liftSignals.z));
        totalEmissiveRadiance += diffuseColor.rgb * surface.z * strength;
      `)
      .replace('#include <opaque_fragment>', `
        // Local light from the coves and the step lights is too close for the
        // room panorama. Integrate the falloff here instead of adding lights.
        vec3 dir = normalize(cameraPosition - worldP);
        float x = abs(worldP.x);
        float y = worldP.y;
        float u = x - 2.117;
        float v = y - 2.24;
        float damageAge = worldP.x < 0.0 ? liftStatus.x : liftStatus.y;
        float flare = 1.0;
        if (damageAge >= 0.0) {
          flare = .07 + exp(-damageAge*5.3)*(.3 + 2.2*pow(.5+.5*cos(damageAge*42.0),4.0));
        }
        float halo = 1.0 / (1.0 + 19.0*u*u + 9.0*pow(max(0.0,abs(v)-1.26),2.0));
        float lightBand = abs(worldP.x - 2.6*dir.x + worldP.y*.045);
        float gleam = max(0.0,1.0-abs(lightBand-1.27)*1.06);
        float sheen = max(0.0,1.0-abs(lightBand-2.88)*4.8);
        float grade = smoothstep(.02,.72,y)*.53 + .47;
        float metallic = surface.y;
        float header = 1.0 - smoothstep(.02,.39,abs(y-4.04));
        float bounce = (.17*halo*flare + .045*header)*liftSignals.x;
        if (x < 1.61 && y < 4.0 && here.z > -.4) {
          float jamb = (1.0 - smoothstep(.02,.45,1.6-x));
          float edge = min(abs(here.x),1.6-abs(here.x));
          grade *= .78 + .22*smoothstep(.0,.13,edge);
          grade *= .89 - .63*jamb - .47*header + .34*smoothstep(1.35,3.3,y);
          grade = max(.1,grade);
          bounce *= .46;
        }
        // Directional bands on rolled panels and specular return at the edge.
        float glitter = .4*gleam*gleam + .42*sheen*sheen;
        outgoingLight *= mix(1.0, .74+glitter*1.9, metallic);
        outgoingLight += metallic*metallic*glitter*vec3(.43,.263,.167);
        outgoingLight *= grade;
        if(surface.w > 1.5 && surface.w < 2.5) {
          float cabin = smoothstep(.21,1.64,x) + .46*smoothstep(.62,1.8,abs(y-2.35));
          outgoingLight *= 1.26 - .54*cabin;
        }
        if (surface.w > .5 && surface.w < 1.5 && x > 1.85 && x < 2.4) {
          float flute = cos((x-2.117)*37.625);
          outgoingLight *= (.78 + .31*flute + .22*cos(1.51*v))*flare;
        }
        if (surface.w > 3.5 && surface.w < 11.5) {
          float mark=surface.w-4.0;
          if (mark < liftStatus.z-.5) outgoingLight *= .035;
          else if (mark < liftStatus.z+.5) outgoingLight = .08*outgoingLight + liftTint*2.15;
          else outgoingLight *= .37;
        } else if (surface.w > 11.5) {
          outgoingLight = vec3(.005,.009,.018) + vec3(.9,.5,.03)*exp(-damageAge*6.0);
        }
        outgoingLight += bounce * vec3(1.0,.51,.17);
        #include <opaque_fragment>
      `);
  };
  return material;
}

// One buffered mesh per moving assembly. A narrow bevel picks up the sunset.
class Assembly {
  p=[]; n=[]; c=[]; t=[];
  add(x,y,z,geometry,metal,angle=0) {
    const [tint,r,m,e=0,l=0]=metal;
    const col=new THREE.Color(tint);
    const {position:a,normal:b}=geometry.attributes;
    const indices=geometry.index?.array;
    const co=Math.cos(angle),si=Math.sin(angle);
    for(let j=0,len=indices?.length ?? a.count;j<len;j++) {
      const i=indices ? indices[j] : j;
      this.p.push(x+a.getX(i)*co-a.getY(i)*si,y+a.getY(i)*co+a.getX(i)*si,z+a.getZ(i));
      this.n.push(b.getX(i)*co-b.getY(i)*si,b.getY(i)*co+b.getX(i)*si,b.getZ(i));
      this.c.push(col.r,col.g,col.b);
      this.t.push(r,m,e,l);
    }
    geometry.dispose();
  }
  box(x,y,z,w,h,d,metal,bevel=0,angle=0) {
    if(bevel>0) {
      const b=Math.min(bevel,w*.46,h*.46,d*.46),u=w/2-b,v=h/2-b;
      const shape=new THREE.Shape();
      shape.moveTo(-u,-v); shape.lineTo(u,-v); shape.lineTo(u,v); shape.lineTo(-u,v);
      this.add(x,y,z,new THREE.ExtrudeGeometry(shape,{
        depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1,steps:1
      }).translate(0,0,b-d/2),metal,angle);
    } else {
      this.add(x,y,z,new THREE.BoxGeometry(w,h,d),metal,angle);
    }
  }
  line(x1,y1,x2,y2,z,w,d,m) {
    const x=(x1+x2)/2,y=(y1+y2)/2,len=Math.hypot(y2-y1,x2-x1),a=Math.atan2(y2-y1,x2-x1);
    if(d) this.box(x,y,z,len,w,d,m,0,a);
    else this.add(x,y,z,new THREE.PlaneGeometry(len,w),m,a);
  }
  mesh(name,mat,parent) {
    const g=new THREE.BufferGeometry();
    for(const [k,a,d] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['treatment',this.t,4]])
      g.setAttribute(k,new THREE.Float32BufferAttribute(a,d));
    const m=new THREE.Mesh(g,mat);
    m.name=name;
    parent.add(m);
    return m;
  }
}

// Wall panels and rails behind the two sliding leaves.
function cabin(a) {
  a.box(0,2.01,-1.83,3.55,4.02,.15,bronze);
  a.box(0,2.05,-1.74,3.37,3.93,.07,ivory);
  for(const s of [-1,1]) {
    a.box(s*1.704,2,-1.03,.14,4,1.53,copper);
    a.box(s*1.599,2,-1.51,.12,4,.13,light,.014);
    a.box(s*1.596,2,-.56,.12,4,.13,light,.014);
    for(let i=0;i<3;i++) {
      const x=s*(1.16+i*.119);
      a.box(x,2.0,-1.694,.023,4,.045,brass);
    }
  }
  a.box(0,.403,-1.692,3.34,.8,.067,enamel,.018);
  a.box(0,.955,-1.615,3.26,.083,.118,gilt,.024);
  a.add(0,3.03,-1.653,emblemGeometry(1.35,.048),copper);
  a.box(0,4.023,-1,3.34,.15,1.64,light);
  a.box(0,.013,-.87,3.32,.025,1.695,slate);
  for(let i=0;i<3;i++) a.box(0,.019,-.3+i*.095,3.29,.034,.042,brass);
}

function leaf(s) {
  const a=new Assembly(),x=s*.797;
  a.box(x,2,-.237,1.591,4,.114,copper,.017);
  a.box(x,2,-.175,1.478,3.78,.025,bronze,.009);
  a.box(x,2,-.155,1.411,3.719,.024,copper,.008);
  a.box(s*.041,2,-.15,.035,4,.053,gilt,.008);
  a.box(s*.017,2,-.146,.009,4,.046,recess);

  // Hammered sun rays mirrored across the joint.
  for(let i=0;i<16;i++) {
    const a0=(i+.45)*PI/16;
    const d=Math.min(1.48/Math.sin(a0),1.82/Math.abs(Math.cos(a0)));
    const x1=s*.075+Math.sin(a0)*s*.28,y1=2+Math.cos(a0)*.28;
    const x2=s*.075+Math.sin(a0)*s*d,y2=2+Math.cos(a0)*d;
    a.line(x1,y1,x2,y2,-.14,.038,.018,bronze);
    a.line(x1,y1,x2,y2,-.13,.014,.012,brass);
  }
  for(let j=0;j<3;j++) {
    const w=.24+j*.06;
    for(const k of [-1,1]) a.line(s*.044,2+k*w*1.5,s*w,2,-.114,.023,.014,gilt);
  }
  a.box(s*.124,2,-.118,.141,.29,.037,enamel,.009);
  a.box(s*.124,2,-.095,.084,.088,.036,beacon,.009,PI/4);
  return a;
}

function portal(a) {
  cabin(a);
  for(const s of [-1,1]) {
    // Stepped flanks of polished blue lacquer with a wraparound brass foot.
    for(let i=0;i<3;i++) {
      const x=s*(3.263-.385*i),h=4.048+.49*i,z=-.044+i*.034;
      a.box(x,h/2,z-.62,.56,h,1.29,enamel,.039);
      a.box(x,h-.128,z-.62,.605,.125,1.35,brass,.017);
      a.box(x,h-.248,z-.62,.598,.042,1.319,copper);
      a.box(x,.364,z-.62,.61,.686,1.361,bronze,.021);
      a.box(x,.675,z-.62,.619,.083,1.372,gilt,.011);
      for(let j=0;j<3;j++) {
        const xj=x+s*(.001+.071*j);
        a.box(xj,h/2+.2,z+.04,.028,h-.97,.042,j===1?gilt:copper);
      }
    }
    a.box(s*2.117,2.474,-.93,.893,4.948,1.79,enamel,.05);
    a.box(s*2.117,2.139,.023,.724,4.278,.231,copper,.033);
    a.box(s*2.117,2.158,.139,.591,4.074,.13,recess,.016);
    // Fluted lanterns.
    for(let i=-1;i<=1;i++) {
      a.box(s*(2.117+i*.167),2.24,.222,.148,3.38-.17*Math.abs(i),.137,light,.032);
    }
    // Hairline stress fractures stay dormant until their light bank is struck.
    for(let j=0;j<9;j++) {
      let x=2.117,y=s>0?1.54:2.01;
      for(let k=0;k<5;k++) {
        const a0=j*2.392+s*.476+Math.cos(j+k*1.41)*.54;
        const xx=x+.054*Math.cos(a0),yy=y+.178*Math.sin(a0);
        a.line(s*x,y,s*xx,yy,.295,.016-.002*k,0,crack);
        x=xx; y=yy;
      }
    }
    for(const y of [.492,.56,.644,3.845,3.927,3.992])
      a.box(s*2.117,y,.224,.666,.036,.186,brass,.009);
    for(const y of [.239,4.197]) {
      a.box(s*2.117,y,.093,.857,.41,.493,bronze,.035);
      a.box(s*2.117,y,.302,.21,.21,.114,gilt,.017,PI/4);
    }
    a.box(s*1.688,2.057,-.009,.188,4.111,.184,brass,.021);
    a.box(s*1.627,2,.096,.029,4,.073,gilt,.006);
    a.box(s*1.75,2,.096,.02,4,.073,recess);
    // Bronze foot and vertical return, hiding the door when open.
    a.box(s*2.447,2,-.49,1.61,4,.503,bronze);
    a.box(s*1.965,1.983,-.177,.735,3.965,.193,enamel,.028);
    a.box(s*3.591,1.922,-.862,.109,3.844,1.661,copper,.014);
    a.box(s*3.612,1.937,-.862,.092,3.687,1.482,enamel,.014);
    for(let j=-1;j<=1;j++) {
      a.box(s*3.659,1.937,-.862+j*.123,.029,3.358,.058,j===0?brass:bronze,.008);
      for(const y of [.246,3.626])
        a.box(s*3.667,y+j*.044,-.862,.03,.019,1.47,gilt);
    }
  }
  a.box(0,4.268,-.776,6.186,.523,1.74,enamel,.032);
  a.box(0,4.114,.048,5.082,.189,.186,brass,.016);
  a.box(0,4.061,.101,3.323,.055,.128,light);
  for(let j=0;j<3;j++) {
    a.box(0,4.284+j*.064,.135,5.031-j*.306,.035,.034,gilt);
  }
  a.box(0,4.5,-.607,5.327,.206,1.602,bronze,.038);
  a.box(0,4.561,.178,5.418,.088,.094,brass,.013);
}

// Original mechanical dial counts the departures. Its lit hand advances on arrival.
const dialY=4.617;
function dial(a,hand) {
  function arc(radius,width,z,depth,metal) {
    const shape=new THREE.Shape();
    shape.absarc(0,0,radius,0,PI,false);
    if(width<radius) shape.absarc(0,0,radius-width,PI,0,true);
    else shape.lineTo(0,0);
    const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:24});
    a.add(0,dialY,z-depth,g,metal);
  }
  arc(1.802,1.802,.006,1.336,enamel);
  arc(1.77,.102,.068,.149,copper);
  arc(1.685,.048,.088,.046,gilt);
  arc(1.59,.029,.059,.085,light);
  arc(1.52,.022,.052,.073,brass);
  arc(1.01,.067,.056,.082,bronze);
  arc(.967,.023,.069,.045,brass);
  for(let i=0;i<=28;i++) {
    const r=.154+i/28*(PI-.308),u=-Math.cos(r),v=Math.sin(r);
    const major=i%4===0;
    a.line(u*1.054,dialY+v*1.054,u*(major?1.395:1.194),dialY+v*(major?1.395:1.194),.067,major?.049:.022,.037,major?gilt:brass);
    if(major) {
      const jewel = [...beacon];
      jewel[4]=4+i/4;
      a.box(u*1.399,dialY+v*1.399,.088,.173,.173,.054,bronze,.013,PI/4-r);
      a.box(u*1.399,dialY+v*1.399,.113,.127,.127,.053,jewel,.014,PI/4-r);
    }
  }
  for(let i=1;i<17;i++) {
    const r=i*PI/17;
    a.line(Math.cos(r)*.22,dialY+Math.sin(r)*.22,Math.cos(r)*.823,dialY+Math.sin(r)*.823,.04,.021,.022,bronze);
  }
  hand.box(0,.6,.183,.054,1.33,.095,gilt,.009);
  hand.box(0,.96,.233,.13,.13,.069,beacon,.014,PI/4);
  a.box(0,dialY,.254,.304,.304,.15,brass,.025,PI/4);
  a.box(0,dialY,.321,.172,.172,.095,beacon,.016,PI/4);
}

// Only the light sources are reflected sharply enough in the marble to
// resolve. Trace their virtual images against the plane of the doors.
function threshold(root,signals,status) {
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1,
    uniforms:{liftSignals:signals, liftStatus:status},
    vertexShader:`
      varying vec3 floorP;
      void main() {
        floorP=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(floorP,1.);
      }
    `,
    fragmentShader:`
      uniform vec3 liftSignals;
      uniform vec4 liftStatus;
      varying vec3 floorP;
      void main() {
        float z=floorP.z+16.5;
        float x=abs(floorP.x);
        float edge=(1.-smoothstep(3.78,5.2,x))*smoothstep(-1.2,-.35,z)*(1.-smoothstep(1.5,3.4,z));
        float lantern=1.-smoothstep(.38,.58,abs(x-2.117));
        float d=max(z-.26*lantern,0.);
        float shade=edge*(1.-smoothstep(3.56,4.37,x))*(.84-.84*smoothstep(.0,.72,d));
        float opening=max(0.,(liftSignals.y-1.)/1.45);
        shade*=mix(1.,.15,opening*(1.-smoothstep(1.47,1.62,x)));

        vec3 ray=floorP-cameraPosition;
        float t=max(0.,z)/max(.08,-ray.z);
        float rx=abs(floorP.x+ray.x*t);
        float ry=-ray.y*t;
        float blur=.12+.168*max(0.,z);
        float band=1.-smoothstep(.09,.25+blur,abs(rx-2.117));
        float panel=1.-smoothstep(1.59*opening,1.59*opening+blur,rx);
        float ripple=.92+.08*sin(117.*floorP.z+sin(floorP.x*23.));
        float spill=liftSignals.x*band*smoothstep(.12,.82,ry)*.40;
        float age=floorP.x<0.?liftStatus.x:liftStatus.y;
        if(age>=0.) spill *= .07 + 1.2*exp(-age*6.);
        spill+=opening*panel*(.58-.38*smoothstep(0.,2.36,z));
        spill*=ripple*edge*smoothstep(-.08,.1,z)*(1.-smoothstep(3.42,4.5,ry));
        float a=shade*(1.-spill)+spill;
        vec3 rgb=(vec3(.005,.002,.009)*shade*(1.-spill)+vec3(1.35,.67,.241)*spill)/max(.001,a);
        gl_FragColor=vec4(rgb,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(10.4,4.6).rotateX(-PI*.5),material);
  mesh.position.set(0,.006,1.1);
  mesh.name='Threshold reflections';
  mesh.renderOrder=-35;
  root.add(mesh);
  return material;
}

// The two light banks can fail separately. Each throws a short fan of glowing
// metal from its own broken filament, driven by the time since that impact.
function filings(root,status) {
  const p=[],velocity=[],corner=[];
  let seed=22071;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  for(const side of [-1,1]) {
    for(let j=0;j<58;j++) {
      const x=2.117*side+(rand()-.5)*.23;
      const y=(side>0?1.54:2.01)+(rand()-.5)*.23;
      const dx=(rand()-.5)*4.95;
      const dy=(rand()-.33)*5.85;
      const dz=.41+rand()*2.83;
      const wait=rand()*.18;
      const w=.006+rand()*.018;
      for(const [u,v] of [[-1,0],[1,0],[0,1]]) {
        p.push(x,y,.316);
        velocity.push(dx,dy,dz,wait);
        corner.push(u*w,v*w);
      }
    }
  }
  const material=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,
    uniforms:{liftStatus:status},
    vertexShader:`
      uniform vec4 liftStatus;
      attribute vec4 velocity;
      attribute vec2 corner;
      varying float hot;
      void main() {
        float t=(position.x<0.0?liftStatus.x:liftStatus.y)-velocity.w;
        vec3 p=position+velocity.xyz*t;
        p.y-=6.8*t*t;
        if (t<0.0 || p.y<.027) { hot=0.; gl_Position=vec4(2.,2.,2.,1.); return; }
        vec3 speed=velocity.xyz-vec3(0.,13.6*t,0.);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec2 along=(modelViewMatrix*vec4(speed,0.)).xy;
        mv.xy+=normalize(vec2(-along.y,along.x)+.0001)*corner.x-along*corner.y*1.4;
        hot=.23+.77*exp(-2.5*t);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying float hot;
      void main() {
        gl_FragColor=vec4(5.,hot*3.1,hot*hot*1.7,hot);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  material.forceSinglePass=true;
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geom.setAttribute('velocity',new THREE.Float32BufferAttribute(velocity,4));
  geom.setAttribute('corner',new THREE.Float32BufferAttribute(corner,2));
  geom.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1.7,1.2),5.1);
  const mesh=new THREE.Mesh(geom,material);
  mesh.name='Short circuit';
  mesh.visible=false;
  root.add(mesh);
  return mesh;
}

export default function build({scene,camera,on,emit}) {
  const root=new THREE.Group();
  root.name='HALCYON • Departures';
  root.position.z=-16.5;
  scene.add(root);
  const signals={value:new THREE.Vector3(1,1,1)};
  const status={value:new THREE.Vector4(-1,-1,0,0)};
  const tint={value:new THREE.Color(0xffd47d)};
  const mat=finish(signals,status,tint);
  const reflection=threshold(root,signals,status);
  const embers=filings(root,status);
  const frame=new Assembly(),hand=new Assembly();
  portal(frame);
  dial(frame,hand);
  frame.mesh('Lacquer, copper and brass',mat,root);
  const needle=hand.mesh('Roster indicator',mat,root);
  needle.position.y=dialY;
  const doors=[leaf(-1).mesh('Port leaf',mat,root),leaf(1).mesh('Starboard leaf',mat,root)];

  const pulse=status.value;
  let previousTint;
  const reset=on?.('duel',()=>pulse.set(-1,-1,0,0));
  const strike=on?.('strike',({zones=[]})=>{
    for(const side of [-1,1]) {
      const which=side<0?'x':'y';
      if(pulse[which]>=0) continue;
      const x=side*2.117,z=-16.21;
      if(!zones.some(zone=>contains(zone,x,z,.8))) continue;
      pulse[which]=0;
      emit?.('liftDamage',{side,x,z,both:pulse.x>=0 && pulse.y>=0});
    }
  });

  return {
    update(state,dt=0) {
      const p=camera.position;
      if(pulse.x>=0) pulse.x+=dt;
      if(pulse.y>=0) pulse.y+=dt;
      embers.visible=(pulse.x>=0 && pulse.x<1.18)||(pulse.y>=0 && pulse.y<1.18);
      // Cut away behind the facade even on oblique shots from outside the
      // glass. Give the camera extra clearance by the projecting lanterns.
      root.visible=!(p.z < -15.97 || (p.z < -14.86 && Math.abs(p.x)<4.95));
      if(!root.visible || state.mode==='pause') return;
      const t=state.modeTime||0;
      const enter=state.mode==='enter';
      const opened=enter ? ease((t-.04)/.41)*(1-ease((t-1.45)/.65)) : 0;
      doors[0].position.x=-opened*1.614;
      doors[1].position.x= opened*1.614;

      const delta=enter?(1-ease(t/.68)):0;
      const index=state.index||0;
      pulse.z=index+(state.mode==='win' || (state.mode==='victory' && t>.41)?1:0);
      const color=state.roster?.[index]?.color||0xffd47d;
      if(previousTint!==color) tint.value.set(previousTint=color);
      const progress=(index-(index>0?delta:0))/Math.max(1,(state.roster?.length || 8)-1);
      const settle=enter ? Math.max(0,t-.62) : 0;
      const overshoot=settle<.6 ? .06*Math.sin(30*settle)*Math.exp(-11*settle) : 0;
      needle.rotation.z=(.5-progress)*(PI-.308)-overshoot;
      const standby=state.mode==='win' ? .21 : state.phase===2 ? .43 : 1;
      signals.value.set(standby*(.75+opened*.42),1+opened*1.45,standby*(.83+delta*2.6));
    },
    dispose() {
      reset?.(); strike?.();
      root.removeFromParent();
      for(const c of root.children)c.geometry.dispose();
      mat.dispose(); reflection.dispose(); embers.material.dispose();
    }
  };
}
