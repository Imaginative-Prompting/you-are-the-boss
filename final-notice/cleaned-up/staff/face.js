import * as THREE from 'three';
import {animatePromotion} from './promotion.js';

// Employee heads. Sculpt in millimeters with the chin as the pivot.
// Height, half width, forehead, occiput. Angle 0 faces local -Z.
const contours = [
  [0,30,-119,-47], [5,48,-124,-24], [12,61,-128,4], [36,87,-130,51],
  [63,98,-131,91], [94,108,-129,111], [120,115,-126,121],
  [141,113,-124,124], [163,111,-131,123], [188,113,-130,119],
  [210,108,-125,111], [235,96,-107,100], [255,76,-84,80],
  [272,49,-52,55], [281,21,-20,29], [283,0,2,2],
];

// Jaw, cheek, nose width & length, eye spacing and lid size, mouth width
const likeness = [
  [.87, .98, .86, .76, 45, 1.12, 33],
  [1.12,1.01,1.05,1.03,46, .90, 40],
  [.78, .95, .85, .85, 43, 1.02, 32],
  [1.02,1.04,1.22, .87,48, .96, 38],
  [.85, .99, .85,1.04, 45, .91, 33],
  [1.02, .96, .97,1.15,43, .86, 35],
  [.89, 1.00,1.10, .84,47, .95, 38],
  [1.07,1.02,1.12,1.12,46, .84, 39],
];
const sq = x => x*x;
const clamp = x => Math.max(0,Math.min(x,1));
const bell = (x,y=0) => Math.exp(-x*x-y*y);
function ring(p,y){
  const [jaw,cheek] = likeness[p.id] || likeness[0];
  let i=1;
  while(i<contours.length-1 && y>contours[i][0]) i++;
  const a=contours[i-1],b=contours[i],u=clamp((y-a[0])/(b[0]-a[0]));
  const width=(a[1]+(b[1]-a[1])*u)*(1+(jaw-1)*clamp(1-y/105)+(cheek-1)*bell((y-100)/65));
  return [width,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u];
}
function depth(p,x,y){
  const [,,nw,nl,eye] = likeness[p.id] || likeness[0];
  const ax=Math.abs(x), q=ax/nw;
  const bridge=nl*(17*bell(q/13,(y-124)/36)+28*bell(q/15,(y-94)/14));
  const nose=nl*(10*bell((q-16)/9,(y-86)/8)+6*bell(q/9,(y-82)/8));
  const eyes=6*bell((ax-eye)/31,(y-132)/14)-3*bell((ax-eye)/33,(y-154)/13);
  const cheeks=6*bell((ax-62)/33,(y-100)/23);
  const chin=4*bell(x/34,(y-19)/14);
  const lips=4.5*bell(x/39,(y-54)/15)+2*bell((ax-7)/5,(y-71)/12);
  return eyes-bridge-nose-cheeks-chin-lips;
}
function point(p,y,a){
  const [w,front,back]=ring(p,y);
  const s=Math.sin(a),c=Math.cos(a);
  const x=w*s;
  const z=(front+back)/2-(back-front)/2*c*(1+(c>0?.195:.075)*s*s);
  return [x,y,z+(c>0 ? depth(p,x,y)*clamp(c*3) : 0)];
}
// Also used for hairline and beard fittings.
export function surface(p,y,angle){
  return point(p,1000*y,angle).map(v=>v/1000);
}
import {mat} from './rig.js';

const TAU=Math.PI*2;
const rgb = hex=>new THREE.Color(hex);
const skinMat = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55});
const dark = rgb('#1f101c');
const highlight=rgb('#fff8ec').multiplyScalar(1.7);

class Surface {
  constructor(){
    this.pos=[]; this.col=[]; this.indices=[];
  }
  patch(w,h,sample,reverse=false){
    const start=this.pos.length/3;
    for(let j=0;j<=h;j++){
      for(let i=0;i<=w;i++){
        const [[x,y,z],c]=sample(i/w,j/h,i,j);
        this.pos.push(x/1000,y/1000,z/1000);
        this.col.push(c.r,c.g,c.b);
        if(i<w && j<h){
          const a=start+j*(w+1)+i,b=a+1,d=a+w+1,e=d+1;
          if(reverse) this.indices.push(a,b,d,d,b,e);
          else this.indices.push(a,d,b,b,d,e);
        }
      }
    }
  }
  mesh(parent,name){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    // A closed mouth has coincident tooth vertices. They still need a
    // nonzero normal once an expression opens the mouth in an HDR pass.
    const n=g.attributes.normal;
    for(let i=0;i<n.count;i++){
      const magnitude=sq(n.getX(i))+sq(n.getY(i))+sq(n.getZ(i));
      if(!(magnitude>.25)) n.setXYZ(i,0,0,-1);
    }
    const m=new THREE.Mesh(g,skinMat);
    m.name=name;
    parent.add(m);
    return m;
  }
}

const ages = [0, .1, .02, .2, .42, .46, .4, 1];
function sculpt(p,head){
  const geo=new Surface(), skin=rgb(p.skin);
  const age=ages[p.id], eye=likeness[p.id][4];
  const deg=[0,4,8,12,17,22,28,34,40,47,55,65,76,88,101,116,134,156,180];
  const a=[...deg.slice(1).reverse().map(v=>-v), ...deg];
  const h=[0,5,12,22,35,44,50,55,61,68,75,79,83,87,93,98,105,112,120,128,136,145,155,164,175,188,210,226,235,247,255,264,272,278,281,283];
  geo.patch(a.length-1,h.length-1,(_,__,i,j)=>{
    const angle=a[i]*Math.PI/180;
    const v=point(p,h[j],angle);
    const x=Math.abs(v[0]), y=v[1], f=clamp(2*Math.cos(angle));
    const rose=f*((p.female?.21:.135)*bell((x-69)/25,(y-92)/20)+.13*bell(x/20,(y-89)/11));
    const k=.97 - .27*bell((y-3)/16) - .38*clamp((y-179)/85) -
      f*(.44*bell((x-eye)/38,(y-139)/19)+.17*bell(x/33,(y-43)/10)+
      .24*bell(x/19,(y-78)/6)+.23*age*bell((x-eye*.92)/27,(y-112)/8)+
      .13*bell((x-80)/19,(y-65)/31)+.18*age*bell((x-39+(y-57)*.43)/6,(y-63)/24)) +
      .12*bell((x-64)/38,(y-105)/12)+.08*bell(x/53,(y-169)/13);
    const tint=skin.clone().multiplyScalar(k);
    tint.r*=1+rose*.42;
    tint.g*=1-rose;
    tint.b*=1-rose*.18;
    return [v,tint];
  });
  // Flush underside. It follows the chin forward of the neck.
  geo.patch(20,1,(t,u)=>{
    const [x,y,z]=point(p,0,t*TAU);
    return [[x*u,y,-83+(z+83)*u],skin.clone().multiplyScalar(.65)];
  },true);
  for(const s of [-1,1]){
    // Nostrils, graduated into the underside of the tip.
    const nw=likeness[p.id][2];
    geo.patch(8,1,(t,u)=>{
      const x=s*nw*(12.6+4.4*u*Math.cos(t*TAU));
      const y=82+.23*(Math.abs(x)/nw-13)+1.7*u*Math.sin(t*TAU);
      return [[x,y,faceZ(p,x,y)-2.2],u?skin.clone().multiplyScalar(.36):dark];
    },s>0);
    if(p.id===0 || p.id===5){
      // A few small freckles crossing the bridge of the nose.
      for(const [cx,cy,size] of [[29,101,1.25],[38,103,1.45],[56,98,1.35],[52,104,1.85],[69,100,1.2],[62,108,1.6],[46,99,1.2],[13,104,1.1]]){
        geo.patch(5,1,(t,u)=>{
          const x=s*(cx+size*u*Math.cos(t*TAU));
          const y=cy+2*Math.cos(cx*s+cy)+size*u*Math.sin(t*TAU);
          return [[x,y,faceZ(p,x,y)-1],skin.clone().multiplyScalar(u?.64:.35)];
        },s>0);
      }
    }
    if(p.id===6 && s<0){
      geo.patch(7,1,(t,u)=>{
        const x=-54+2.25*u*Math.cos(t*TAU), y=69+2.25*u*Math.sin(t*TAU);
        return [[x,y,faceZ(p,x,y)-1.6],skin.clone().multiplyScalar(.21)];
      },false);
    }
  }
  geo.mesh(head,'Portrait · skin').castShadow=true;
}
function faceZ(p,x,y){
  const w=ring(p,y)[0];
  return point(p,y,Math.asin(Math.max(-1,Math.min(1,x/w))))[2];
}

function ball(head,material,x,y,z,rx,ry,rz,roll=0,n=9){
  const sphere=new THREE.Mesh(new THREE.SphereGeometry(1,n,6),material);
  sphere.position.set(x/1000,y/1000,z/1000);
  sphere.scale.set(rx/1000,ry/1000,rz/1000);
  sphere.rotation.z=roll;
  head.add(sphere);
  return sphere;
}
function rod(head,material,a,b,r){
  const A=new THREE.Vector3(...a).multiplyScalar(.001);
  const B=new THREE.Vector3(...b).multiplyScalar(.001);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(r*.001,r*.001,A.distanceTo(B),6),material);
  shaft.position.copy(A).lerp(B,.5);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.sub(A).normalize());
  head.add(shaft);
}
function accessories(p,head){
  const brass=mat('#f2ba63',.65,.3), shadow=rgb(p.skin).multiplyScalar(.55);
  const skin=mat(p.skin), r=p.female?16:18;
  for(const s of [-1,1]){
    ball(head,skin,114*s,109,1,r,34,19,-.29*s);
    ball(head,mat(shadow.getHex()),118*s,110,-9,r*.63,21,11,-.29*s);
    ball(head,skin,112*s,101,-14,8,12,7);
    if(p.female){
      ball(head,brass,111*s,79,-10,5,5,5,0,6);
      if(p.id===2 || p.id===6){
        rod(head,brass,[s*111,79,-10],[s*111,53,-10],1.6);
        const drop=new THREE.Mesh(new THREE.OctahedronGeometry(.008),mat(p.color,.65,.3));
        drop.position.set(.111*s,.053,-.010);
        drop.scale.y=1.55;
        head.add(drop);
      }
    }
  }
  if(![0,3,5].includes(p.id)) return;
  const round=p.id===0, low=p.id===5, y0=low?122:132;
  const rim=mat(low?'#965f36':'#251923',.65,.3);
  const w=round?38:41,h=round?36:low?22:26, radius=round?3.2:3.7;
  const center=w+9;
  const power=round?1:low?.8:.58;
  const f=x=>Math.sign(x)*Math.pow(Math.abs(x),power);
  for(const s of [-1,1]){
    const shape = new THREE.Curve();
    shape.getPoint=t=>{
      const x=center+w*f(Math.cos(t*TAU)), y=y0+h*f(Math.sin(t*TAU));
      return new THREE.Vector3(s*x,y,-151+.0018*x*x+.036*(y-y0)).multiplyScalar(.001);
    };
    const m=new THREE.Mesh(new THREE.TubeGeometry(shape,24,radius*.001,5,true),rim);
    head.add(m);
    const hinge=[s*(center+w+5),y0+8,-135];
    rod(head,rim,[s*(center+w-5),y0+8,-138],hinge,4);
    rod(head,rim,hinge,[s*120,y0+9,-76],3.4);
    rod(head,rim,[s*120,y0+9,-76],[s*120,134,4],3.4);
    ball(head,brass,...hinge,3,3,4,0,5);
    rod(head,rim,[s*8,y0+4,-150],[0,y0+7,-154],2.8);
  }
}

const irisColors=['#92502c','#4384a5','#704092','#994c28','#535f4f','#55828b','#853e1e','#5b7351'];
function eyes(geo,p,s,{blink=0,anger=0,gasp=0,gaze=0,smile=0,down=0}){
  const [,,,,cx,size]=likeness[p.id];
  const cy=132, a=26*size, tilt=[1.3,1,4,.4,3.5,-.4,3.4,.5][p.id];
  const skin=rgb(p.skin), iris=rgb(irisColors[p.id]);
  const edge=rgb('#26101d');
  const whites=rgb('#fcf0de').multiplyScalar(.94);
  const lower=skin.clone().multiplyScalar(.76);
  const brow=rgb(p.hair).multiplyScalar(p.id===7?.55:p.id===1?.48:.75);
  const age=ages[p.id];
  const z0=faceZ(p,cx-a,cy), z1=faceZ(p,cx,cy), z2=faceZ(p,cx+a,cy);
  // Match the socket at both corners. This also keeps the far eye from
  // floating away from the face on the elevator's side and low cameras.
  const f=(x,y)=> z1-8+(z2-z0)*.5*x/a+(.5*(z2+z0)-z1+6.6)*sq(x/a)-.008*sq(y-cy);
  // Almond shaped sclera, lid and lashes. The top lid follows the lower
  // profile during a blink, leaving an ink stroke when fully closed.
  const boundary=t=>{
    const v=Math.sqrt(Math.max(0,1-t*t))*(1-.25*t*t);
    const mid=cy+tilt*t;
    const lo=mid-v*(7.5*size-1.9*smile+1.1*gasp);
    const hi=mid+v*(9.2*size+3.1*gasp-anger*(3.7-2.9*t));
    return [lo,lo+(hi-lo)*(1-blink)];
  };
  const eyelidStart=geo.pos.length;
  geo.patch(14,4,(u,v)=>{
    const t=u*2-1,x=a*t,[lo,hi]=boundary(t),y=lo+(hi-lo)*v;
    return [[s*(cx+x),y,f(x,y)],whites.clone().multiplyScalar((1-.28*v*v)*(1-.45*t*t))];
  },s<0);
  // Graded irises clipped to both lids, with two sharp catch lights.
  const ir=11.7*size;
  const pupil=rgb('#140b17');
  const origin=-.85+gaze*5*s;
  const layer=[.001,.56,.59,.87,.93,1];
  geo.patch(16,layer.length-1,(u,v,_,j)=>{
    const dx=Math.cos(u*TAU),dy=Math.sin(u*TAU);
    const x=origin+ir*layer[j]*dx;
    const [lo,hi]=boundary(x/a);
    const y=Math.max(lo,Math.min(hi,cy+size*1.35+ir*layer[j]*dy-5.8*down));
    const c=j<2?pupil:j>3?edge:iris.clone().multiplyScalar(1.05-.56*dy);
    return [[s*(cx+x),y,f(x,y)-1.25],c];
  },s>0);
  for(const [dx,dy,r] of [[3.3,4.4,2.5],[-4.1,-2.1,1.1]]){
    geo.patch(7,1,(u,v)=>{
      const x=origin+s*dx+Math.cos(u*TAU)*r*v;
      const [lo,hi]=boundary(x/a);
      const y=Math.max(lo,Math.min(hi,cy+dy+Math.sin(u*TAU)*r*v-5.8*down));
      return [[s*(cx+x),y,f(x,y)-2.2],highlight];
    },s>0);
  }
  for(const top of [false,true]){
    geo.patch(14,4,(u,v,_,j)=>{
      const t=2*u-1,x=a*t,[lo,hi]=boundary(t);
      const line=(top?(p.female?3.45:2.45):1.15)*(.72+.28*(1-t*t)+.29*t);
      const y=(top?hi:lo)+(top?1:-1)*[0,line*.92,line,line+1.8,top?8.5:6.4][j];
      const z=j===4 ? faceZ(p,cx+x,y)-.3 : f(x,y)-2.25+(j===3?1.4:0);
      const c=j===4?skin.clone().multiplyScalar(.87):j>=2?lower:top?edge:skin.clone().multiplyScalar(.37);
      return [[s*(cx+x),y,z],c];
    },top?s<0:s>0);
  }
  geo.lids.push([eyelidStart,geo.pos.length]);
  // Brow arc, asymmetric and mobile. Inner brow dips to signal commitment.
  geo.patch(14,2,(u,v)=>{
    const x=17+67*u;
    const up=(1.4-u)*7*gasp+2*smile-(1-u)*9*anger;
    const raised=[4,5,3,3,3,2,2,1][p.id]*Number(s===(p.id%2===0?-1:1));
    const inner=[5,-1,1,1,0,5,0,-3][p.id];
    const arch=[7,6,8,6,7,6,10,7][p.id];
    const center=152+arch*Math.sin(u*(2.8+.35*u))+(1-u)*inner+up+raised;
    const width=(p.female?6.3:9.5)*Math.pow(1-u+.01,.53)*clamp(.2+7*u);
    const y=center+(v-.5)*width;
    const c=brow.clone().lerp(skin,.12*v+.10*bell(u/.22));
    return [[s*x,y,faceZ(p,x,y)-1.4-1.2*Math.sin(v*Math.PI)],c];
  },s<0);
  if(age>.25){
    geo.patch(7,1,(u,v)=>{
      const x=26+49*u, y=119-6*Math.sin(u*Math.PI)+v*1.5*Math.sin(u*Math.PI);
      return [[s*x,y,faceZ(p,x,y)-.95],skin.clone().multiplyScalar(1-.43*age)];
    },s<0);
  }
}

function lips(geo,p,{mouth=0,smile=0,gasp=0,anger=0}){
  const female=p.female, shade=rgb(p.skin);
  const lip=shade.clone().lerp(rgb(p.id===6?'#b40e35':'#a63239'),female?.61:.28);
  const cavity=rgb('#300e1e'), enamel=rgb('#fbe9cd');
  const half=likeness[p.id][6]*(1+.17*smile-.22*gasp);
  const shape=t=>{
    const x=half*t, k=1-t*t;
    const sardonic=smile*t*(p.id===1?3:p.id===2?-3:0);
    const mid=54+(smile*8.4+((p.id===1 || p.id===6)?2:-1)-anger*3)*t*t+sardonic;
    const gap=(1.7+mouth*13+gasp*7.8+anger*1.5)*Math.pow(k,.66);
    return [x,mid-.66*gap,mid+.34*gap,k];
  };
  for(const upper of [false,true]){
    geo.patch(16,3,(u,v)=>{
      const t=u*2-1,[x,lo,hi,k]=shape(t);
      const h=Math.sqrt(k)*(female?7:5.6)*(upper?.77+.3*bell((Math.abs(t)-.26)/.2):1.1);
      const y=(upper?hi:lo)+(upper?1:-1)*v*h;
      const z=faceZ(p,x,y)-1.65-3.6*k*Math.sin(Math.PI*(v*.75+.25));
      const c=lip.clone().multiplyScalar(upper?.63:v>.5?1.18:.9);
      if(v===1) c.lerp(shade,.43);
      return [[x,y,z],c];
    },upper?false:true);
  }
  geo.patch(16,3,(u,v,_,i)=>{
    const [x,lo,hi,k]=shape(2*u-1);
    const teeth=Math.max(.03,Math.min(1,mouth*4+smile*.65+anger*.42));
    const y=hi-(hi-lo)*[1,.38*teeth+.006,.38*teeth,0][i];
    return [[x,y,faceZ(p,x,y)-1.33-k],i<2?cavity:enamel.clone().multiplyScalar(.62+.38*k)];
  });
}

const controls=['blink','mouth','smile','gasp','anger','gaze','down'];
function features(p,pose){
  const g=new Surface();
  g.lids=[];
  for(const s of [-1,1]) eyes(g,p,s,pose);
  lips(g,p,pose);
  return g;
}
export function build(r,p){
  sculpt(p,r.head);
  accessories(p,r.head);
  const neutral=features(p,{});
  const m=neutral.mesh(r.head,'Portrait · expression');
  m.userData.dynamic=true;
  const attr=m.geometry.attributes.position;
  attr.setUsage(THREE.DynamicDrawUsage);
  const weights=controls.map(()=>0);
  const rest=attr.array.slice();
  const targets=controls.map(key=>{
    const a=features(p,{[key]:1}).pos;
    return Float32Array.from(a,(v,i)=>v-rest[i]);
  });
  r.face={attr,rest,weights,targets,lids:neutral.lids};
}
export function express(r,pose={}){
  const data=r.face;
  if(!data) return;
  const {attr,rest,weights,targets,lids}=data;
  let dirty=false;
  for(let i=0;i<controls.length;i++){
    const v=pose[controls[i]] || 0;
    if(weights[i]!==v) {weights[i]=v; dirty=true;}
  }
  if(!dirty) return;
  const out=attr.array;
  out.set(rest);
  for(let i=1;i<weights.length;i++){
    const w=weights[i],a=targets[i];
    if(!w) continue;
    for(let j=0;j<out.length;j++) out[j]+=w*a[j];
  }
  // Closing the lids must also hide a shifted pupil and moving glints.
  const b=weights[0];
  if(b) for(const [start,end] of lids){
    for(let i=start;i<end;i++) out[i]+=(rest[i]+targets[0][i]-out[i])*b;
  }
  attr.needsUpdate=true;
}

const smooth=(from,to,t)=>{
  const u=clamp((t-from)/(to-from));
  return u*u*(3-2*u);
};

// Per-employee beats match the clipboard read, golf swing and other
// character blocking in motion. Speech always drives the lips on top.
function entrance(p,t){
  const look=smooth(.62,.8,t), snap=smooth(.89,1.09,t);
  const out=smooth(1.2,1.54,t), focus=smooth(1.39,1.84,t);
  const blinkAt=center=>clamp(1.25-14*Math.abs(t-center));
  switch(p.id){
    case 0: return { // Reread the notice. Double take.
      down:.95*(1-look),gaze:(t<.48?-.56:.66)*(1-look)-.41*(snap-out),
      blink:Math.max(blinkAt(.67),blinkAt(1.35)),
      gasp:.93*(look-.78*out), anger:.61*focus,
    };
    case 1: return { // Rehearsed smile, right through the club flip.
      smile:.42+.58*look-.73*focus,mouth:.24*look*(1-out),
      gaze:.58*(1-look), blink:.45*blinkAt(1.04), anger:.48*out,
    };
    case 2: return { // Sight the boss along the edge of the pen.
      gaze:.91*(1-snap),blink:.31*(look-snap),smile:.67*snap*(1-focus),
      anger:.48-.38*snap+.49*focus,
    };
    case 3: return { // One last keystroke. Look up.
      gaze:.45*Math.sin(t*12)*(1-look),down:.94*(1-snap),
      blink:blinkAt(.97),anger:.22+.67*snap,
    };
    case 4: return { // Inspect the gavel, then an unhurried nod.
      gaze:.77*(1-look),anger:.22+.51*look,
      blink:blinkAt(1.15),smile:.22*(1-snap),
    };
    case 5: return { // Late again.
      gaze:-.64*(1-look), down:.93*(1-look),
      gasp:.46*(1-snap),blink:blinkAt(.78),anger:.63*out,
    };
    case 6: return { // Customer service smile. Snap shut with the shears.
      smile:.41+.56*look-.92*smooth(1.01,1.14,t),
      mouth:.23*(look-snap),anger:.74*snap,
    };
    case 7: return { // Eyes closed for the salute. Open, steady stare.
      blink:smooth(.4,.63,t)*(1-smooth(.86,1.03,t)),
      down:1-snap,anger:.21+.51*snap,
    };
    default: return {};
  }
}
export function animate(r,p,f){
  const {action,t,u,time}=f;
  animatePromotion(r,p,f);
  const talk=f.state?.talker;
  const spoken=talk?.id===p.id ? clamp(talk.level || 0) : 0;
  if(f.state?.mode==='enter'){
    const pose=entrance(p,t);
    pose.mouth=Math.max(pose.mouth || 0, spoken*.86);
    pose.gasp=(pose.gasp || 0)*(1-.69*spoken);
    return express(r,pose);
  }
  const struck=action==='stun';
  const surprise=action==='react'?clamp(t*4)*clamp(3-t):0;
  const tense=action==='attack'?Math.sin(Math.PI*u):0;
  const gasp=surprise*(1-.55*spoken)+Number(struck)*.3;
  const interval=2.8+p.id*.19;
  const cycle=(time+p.id*1.48)%interval;
  const blink=action==='dead'?clamp(t*5):struck?clamp(1-t*4):clamp(1.5-18*Math.abs(cycle-.5));
  const smile=action==='seated'?(.22+.47*smooth(.3,1.16,t)):action==='idle'&&p.id===1?.4:0;
  const mouth=Math.max(.86*spoken,struck?.33:tense*.52);
  const anger=action==='seated'||surprise?0:.32+.68*tense;
  const read=action==='seated'?
    1-smooth(.27,.6,t)+smooth(2.37,2.5,t)-smooth(2.69,2.94,t):0;
  express(r,{blink,mouth,smile,gasp,anger,gaze:.74*read,down:.95*read});
}
