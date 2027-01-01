// Employee costume workshop. Dimensions in metres, neutral pose facing -Z.
import * as THREE from 'three';
import {mat} from './rig.js';

const cloths = ['#204055','#b4865d','#85236d','#283446','#412b58','#263855','#222036','#f4ead8'];
const uppers = ['#e4f1ed','#fff4dd','#201932','#293242','#372040','#823d27','#a92346','#262031'];
const straps = ['#412b30','#6c3724','#261b39','#121828','#21162f','#612c24','#271727','#211b2e'];
const rubber = '#161926';
const tau = Math.PI * 2;

function mesh(parent, geo, material) {
  const part = new THREE.Mesh(geo, material);
  parent.add(part);
  part.castShadow = true;
  part.receiveShadow = true;
  return part;
}

// Each loop runs from the outer (+x) seam toward the back (+z). Rings
// descend from waistband toward hem. End caps have separate normals.
function rings(parent, material, points, n) {
  const indices = [];
  const end = points.length / 3 - n;
  for (let j = 0; j < end; j += n) {
    for (let i = 0; i < n; i++) {
      const a = j + i, b = j + (i + 1) % n;
      indices.push(a, b, a+n, b, b+n, a+n);
    }
  }
  for (const start of [0, end]) {
    const a = points.length / 3;
    points.push(...points.slice(start*3, (start+n)*3));
    for (let i = 1; i < n - 1; i++) {
      if (start) indices.push(a, a+i, a+i+1);
      else indices.push(a, a+i+1, a+i);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return mesh(parent,geometry,material);
}

// Section = y, x and z radii, center z/x, bias along side/front, pinch.
// Angled sections and small reverse folds imply cloth compression.
function cut(parent, material, sections, n = 12) {
  const points = [];
  for (const [y,w,d=w,z=0,x=0,b=0,t=0,pinch=0] of sections) {
    for (let i=0; i<n; i++) {
      const a=tau*i/n, c=Math.cos(a), s=Math.sin(a);
      points.push(x+c*w*(1-pinch*Math.abs(s)),
        y+b*c+t*s, z+s*d*(1-pinch*Math.abs(c)));
    }
  }
  return rings(parent, material, points,n);
}

// A short tube through sections in the XY plane. Its Z axis follows
// the hilt, keeping the finger pad against the handle as it curls.
function digit(parent, material, side, sections) {
  const points = [];
  const n = 7;
  for (let j=0; j<sections.length; j++) {
    const [x,y,z,w,d=w] = sections[j];
    const a=sections[Math.max(0,j-1)], b=sections[Math.min(sections.length-1,j+1)];
    const angle=Math.atan2(b[1]-a[1],side*(b[0]-a[0]));
    for (let i=0; i<n; i++) {
      const c=Math.cos(tau*i/n), s=Math.sin(tau*i/n);
      points.push(side*x-Math.sin(angle)*w*c,y+Math.cos(angle)*w*c,z+s*d);
    }
  }
  return rings(parent,material,points,n);
}

function box(parent, material, w, h, d, x, y, z, rx=0, ry=0, rz=0) {
  const part = mesh(parent,new THREE.BoxGeometry(w,h,d),material);
  part.position.set(x,y,z);
  part.rotation.set(rx,ry,rz);
  return part;
}

// The same closed, grasping and open shapes fit every skin tone. Hold poses
// share immutable source buffers, updating a hand only while it changes.
const palmPatterns=new Map();
function sculpt(side,gesture) {
  const key=side+gesture;
  if(palmPatterns.has(key)) return palmPatterns.get(key);
  const open=gesture==='open', closed=gesture==='closed', can=gesture==='drink', memo=gesture==='memo';
  const palm=new THREE.Group(),skin=mat('#ffffff');
  const grip=can?.044:.036;
  const knuckle=closed?.029:grip;
  cut(palm,skin,[
    [.031,.035,.036],
    [.016,.040,.041],
    [.002,.041,.043],
    [-.016,.036,.043,0,side*.002],
    [-.039,.037,.055,-.004,side*.008],
    [-.060,.025,.061,-.002,side*(knuckle-.011)],
    [-.077,.020,.059,0,side*(knuckle-.003),-side*.002,-.006],
    [-.094,.016,.057,0,side*knuckle,-side*.003,-.008],
    [-.102,.010,.046,0,side*knuckle,-side*.004,-.009]
  ],12);
  for(let f=0;f<4;f++){
    const z=(f-1.5)*.028;
    const r=[.0145,.015,.014,.0125][f];
    const curl=[0,.001,.003,.007][f];
    let joints;
    if(open) {
      const length=[.096,.102,.093,.078][f];
      joints=[[-.005,-.081,z],[.001,-.096,z],
              [.000,-.091-length*.22,z*1.06],[-.003,-.091-length*.43,z*1.11],
              [-.008,-.091-length*.64,z*1.17],[-.014,-.091-length*.85,z*1.24],
              [-.017,-.091-length*.94,z*1.26],[-.021,-.091-length,z*1.28]];
    } else if(memo) {
      // Pinch only the margin of the dismissal notice, keeping the type clear.
      const reach=[.005,.003,-.002,-.009][f];
      joints=[[-.005,-.081,z],[.001,-.096,z],[.002,-.115,z],[-.011,-.129,z],
              [-.033,-.130,z],[-.050-reach,-.118,z],[-.057-reach,-.107,z],[-.058-reach,-.100,z]];
    } else if(closed) {
      joints=[[-.005,-.081,z],[.001,-.096,z],[.000,-.114+curl,z],[-.018,-.122+curl,z],
              [-.040,-.118+curl,z],[-.044,-.102+curl,z],[-.037,-.088+curl,z],[-.028,-.085+curl,z]];
    } else {
      const size=can?1.24:1;
      joints=[[-.005,-.081,z],[.001,-.097,z],[-.006,-.092-.028*size+curl,z],
              [-.032*size,-.092-.039*size+curl,z],[-.060*size,-.092-.030*size+curl,z],
              [-.074*size,-.092-.010*size+curl,z],[-.070*size,-.080+curl,z],
              [-.061*size,-.077+curl,z]];
    }
    const width=[1,1.06,1,.97,.98,.91,.76,.40];
    digit(palm,skin,side,joints.map(([x,y,z],i)=>[
      knuckle+x,y,z,width[i]*r,width[i]*r*.98
    ]));
  }
  digit(palm,skin,side,memo?[
    [.019,-.026,-.023,.015,.019],
    [.001,-.041,-.033,.023,.022],
    [-.014,-.057,-.038,.021,.021],
    [-.026,-.067,-.034,.018,.018],
    [-.036,-.074,-.027,.016,.017],
    [-.042,-.081,-.020,.013,.014],
    [-.048,-.082,-.019,.007,.009]
  ]:[
    [.019,-.026,-.023,.015,.019],
    [.001,-.039,-.038,.023,.023],
    [-.018,-.052,-.050,.021,.021],
    [-.034,-.071,open?-.068:-.056,.017,.018],
    [-.045,-.090,open?-.081:-.045,.016,.017],
    [-.044,-.104,open?-.083:-.025,.014,.014],
    [-.041,-.109,open?-.082:-.017,.008,.009]
  ]);
  const positions=[],normals=[],indices=[];
  for(const part of palm.children) {
    const g=part.geometry,offset=positions.length/3;
    positions.push(...g.attributes.position.array);
    normals.push(...g.attributes.normal.array);
    for (const i of g.index.array) indices.push(i+offset);
  }
  const result={pos:new Float32Array(positions),norm:new Float32Array(normals),indices};
  palmPatterns.set(key,result);
  return result;
}

function hand(bone,p,side,gold) {
  const glove=p.id===7,skin=mat(glove?'#e8ddcf':p.skin);
  const rest=sculpt(side,side===1?'grip':'closed');
  const hold=side===1?rest:sculpt(side,'drink');
  const open=sculpt(side,side===1?'memo':'open');
  const g=new THREE.BufferGeometry();
  const position=new THREE.Float32BufferAttribute(rest.pos,3).setUsage(THREE.DynamicDrawUsage);
  const normal=new THREE.Float32BufferAttribute(rest.norm,3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',position);
  g.setAttribute('normal',normal);
  g.setIndex(rest.indices);
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,-.09,0),.17);
  const palm=mesh(bone,g,skin);
  palm.userData.dynamic=true;
  palm.name=side===1?'Weapon hand':'Off hand';
  if(glove){
    cut(bone,gold,[[.004,.045,.047],[-.005,.046,.047]],10);
    for (let i=-1;i<=1;i++){
      box(bone,gold,.005,.029,.004,side*.048,-.075,i*.019,0,0,.08*side);
    }
  }
  return {rest,hold,open,position,normal,value:0};
}

// Signed blend. Zero is the habitual combat pose, negative holds a drink
// and positive opens the hand to ward off a blast or address the company.
function grasp(hand,value) {
  if(hand.value===value) return;
  hand.value=value;
  const {rest,position,normal}=hand,other=value<0?hand.hold:hand.open;
  const u=Math.abs(value),v=1-u;
  const p=position.array,n=normal.array;
  for(let i=0;i<p.length;i++){
    p[i]=v*rest.pos[i]+u*other.pos[i];
    n[i]=v*rest.norm[i]+u*other.norm[i];
  }
  position.needsUpdate=normal.needsUpdate=true;
}

function waist(hips,p,cloth,leather,gold) {
  const w=p.female?.175:.194, d=p.female?.126:.138;
  if (p.id===3 || p.id===4 || p.id===6 || p.id===7) return;
  cut(hips,leather,[
    [.061,w-.004,d-.003],
    [.057,w+.001,d+.001],
    [.015,w+.003,d+.003],
    [.010,w,d]
  ],16);
  const buckle=p.id===5||p.id===7;
  const trim=p.id===0||p.id===3 ? mat('#bccee0',.65,.3) : gold;
  if (buckle) {
    const coin = cut(hips,trim,[[.011,.037],[.007,.042],[-.007,.042],[-.010,.035]],12);
    coin.rotation.x=-Math.PI/2;
    coin.position.set(0,.035,-d-.005);
    box(hips,leather,.026,.026,.004,0,.035,-d-.017,0,0,Math.PI/4);
  } else {
    box(hips,trim,.089,.049,.013,0,.036,-d-.004);
    box(hips,leather,.071,.032,.014,0,.036,-d-.006);
    box(hips,trim,.045,.008,.005,-.021,.036,-d-.015);
  }
  for(const angle of [-2.5,-1.25,-.43,.43,1.25,2.5]) {
    box(hips,cloth,.016,.061,.010,w*Math.sin(angle),.032,-(d+.004)*Math.cos(angle),0,-angle);
  }
}

// One continuous two-legged cloth surface. The fork joins along a shared arc
// of five vertices. Interpolated rotations around each pivot retain volume
// during full knee flexion (an ordinary matrix blend flattens the knee).
function drape(r,p,cloth) {
  const id=p.id, wide=id===2||id===4, boot=id===6||id===7;
  const knee=wide?.101:boot?.083:.089;
  const hem=[-.294,-.366,-.327,-.345,-.402,-.404][id];
  const cuff=wide?.118:id===3?.09:.075;
  const waistWidth=p.female?.175:.194, waistDepth=p.female?.126:.138;
  const pos=[],rgb=[],indices=[],spans=[];
  const tint = new THREE.Color(['#367d8c','#986339','#ee689e','#365075','#70428b','#6b85a9','#843351','#bb884a'][id]);
  const shade=cloth.color;
  function vertex(x,y,z,ao=1,stripe=0) {
    const k=pos.length/3;
    pos.push(x,y,z);
    rgb.push(ao*(shade.r*(1-stripe)+tint.r*stripe),ao*(shade.g*(1-stripe)+tint.g*stripe),ao*(shade.b*(1-stripe)+tint.b*stripe));
    return k;
  }
  function connect(top,bottom,side=1) {
    for(let i=0;i<top.length;i++){
      const j=(i+1)%top.length;
      const a=top[i],b=top[j],c=bottom[i],d=bottom[j];
      if(side>0) indices.push(a,b,c,b,d,c);
      else indices.push(a,c,b,b,c,d);
    }
  }
  function segment(side,weight,bend) {
    const k=pos.length;
    if(spans.length) spans[spans.length-1].end=k;
    spans.push({side,weight,bend,start:k,end:k});
  }
  let band;
  for(const [y,w,d,z,ao] of [
    [.061,waistWidth-.015,waistDepth-.013,0,.71],
    [.010,waistWidth,waistDepth,0,.72],
    [-.026,p.female?.199:.209,.143,.008,.93],
  ]) {
    const row=[];
    for(let i=0;i<24;i++) {
      const a=i*tau/24;
      row.push(vertex(w*Math.cos(a),y,z+d*Math.sin(a),ao));
    }
    if(band) connect(band,row);
    else for(let i=1;i<23;i++) indices.push(row[0],row[i+1],row[i]);
    band=row;
  }
  // Shared rise curves under the body from back to front. Animate it with
  // both legs so sitting pulls the seat of the trousers forward evenly.
  segment(0,.36,0);
  const rise=[
    vertex(0,-.073,.142,.92),
    vertex(0,-.112,.074,.90),
    vertex(0,-.133,.012,.82),
    vertex(0,-.121,-.061,.84),
    vertex(0,-.086,-.119,.94),
  ];
  const sections=[
    // center y, width/depth, center z, X bias, side/front slope,
    // crease, pivot influence, knee influence, fold occlusion.
    [-.107,.111,.132,.008,-.002,.016,-.007,0,.70,0,.99],
    [-.140,.109,.128,.001,-.002,.013,-.007,.02,.9,0,.93],
    [-.157,.111,.130,-.001,.001,.010,-.006,.035,1,0,1.03],
    [-.211,.106,.127,-.004,.004,0,-.002,.08,1,0,1],
    [-.30,knee+.009,knee+.026,-.006,.004,0,.006,.095,1,0,1],
    [-.342,knee+.005,knee+.015,-.007,0,-.011,.008,.085,1,.005,.96],
    [-.361,knee+.002,knee+.010,-.008,0,-.018,.009,.07,1,.030,.89],
    [-.375,knee+.005,knee+.014,-.008,0,-.015,.010,.06,1,.078,1.04],
    [-.398,knee-.003,knee+.006,-.005,0,-.008,.005,.05,1,.184,.93],
    [-.419,knee+.001,knee+.009,-.004,0,0,0,.02,1,.311,1.01],
    [-.445,knee+.002,knee+.011,-.005,0,0,0,0,1,.5,1],
    [-.475,knee+.002,knee+.009,-.004,0,-.008,.006,.02,1,.707,1],
    [-.495,knee-.004,knee+.004,-.001,0,-.010,.007,.05,1,.851,.92],
    [-.516,knee+.002,knee+.008,0,0,-.004,.006,.04,1,.965,1.05],
    [-.542,knee+.003,knee+.012,.006,0,0,0,.055,1,1,.97],
  ];
  if(boot) sections.push([-.589,.069,.073,.005,0,0,0,0,1,1,.87]);
  else sections.push(
    [-.583,knee+.005,knee+.015,.010,0,0,0,.07,1,1,1],
    [-.637,knee,knee+.013,.012,0,0,0,.08,1,1,1],
    [hem-.393,cuff,cuff+.012,.009,0,.015,-.008,.095,1,1,.96],
    [hem-.408,cuff+.005,cuff+.018,.004,0,.009,-.012,.07,1,1,1.04],
    [hem-.427,cuff-.003,cuff+.006,.002,0,.005,-.008,.05,1,1,.87],
    [hem-.445,cuff,cuff+.013,0,0,0,-.006,.03,1,1,.96]
  );
  for(const side of [1,-1]){
    segment(side,.39,0);
    const fork=[],upper=[];
    for(let k=-6;k<10;k++) {
      if(k===-6) fork.push(rise[4]);
      else if(k>=6) fork.push(rise[k-6]);
      else {
        const a=k*tau/24,c=Math.cos(a),s=Math.sin(a);
        fork.push(vertex(side*.222*c,-.065-.008*Math.abs(s),.009+.147*s,.98));
      }
      const a=side===1?k:12-k;
      upper.push(k>=6?band[6]:band[(24+a)%24]);
    }
    // Only the outward arcs join to the waistband.
    for(let k=0;k<12;k++) {
      const a=upper[k],b=upper[k+1],c=fork[k],d=fork[k+1];
      if(side>0) indices.push(a,b,c,b,d,c);
      else indices.push(a,c,b,b,c,d);
    }
    let prev=fork;
    for(const [y,w,d,z,x,b,t,pinch,weight,bend,ao] of sections) {
      segment(side,weight,bend);
      const row=[];
      for(let k=-6;k<10;k++){
        const a=k*tau/16,c=Math.cos(a),s=Math.sin(a);
        const inner=Math.max(0,-c);
        const X=.115+x+c*w*(1-pinch*Math.abs(s));
        const Y=y+b*c+t*s-inner*inner*Math.max(0,.174+y)*.47;
        const Z=z+s*d*(1-pinch*Math.abs(c));
        const stripe=k===0?(id===7?.87:id===2?.56:id===6?.32:.11):0;
        row.push(vertex(side*X,Y,Z,ao*(1-inner*inner*.16),stripe));
      }
      connect(prev,row,side);
      prev=row;
    }
    for(let k=1;k<15;k++) {
      if(side>0) indices.push(prev[0],prev[k],prev[k+1]);
      else indices.push(prev[0],prev[k+1],prev[k]);
    }
  }
  spans[spans.length-1].end=pos.length;
  const g=new THREE.BufferGeometry();
  const xyz=new THREE.Float32BufferAttribute(pos,3);
  xyz.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',xyz);
  g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,-.185,0),1.18);
  const m=cloth.clone();
  m.color.set(0xffffff);
  m.vertexColors=true;
  const part=mesh(r.hips,g,m);
  part.name='Continuous trouser drape';
  part.userData.dynamic=true;
  r.drape={geometry:g,rest:new Float32Array(pos),normals:g.attributes.normal.array.slice(),spans};
}

const pose=new THREE.Quaternion(),hinge=new THREE.Quaternion(),middle=new THREE.Quaternion();
const point=new THREE.Vector3(),transform=new THREE.Matrix4();

export function animate(r,p,f) {
  const {action,u}=f;
  const smooth=THREE.MathUtils.smoothstep;
  let left=0,right=0;
  if(action==='heal') left=-smooth(u,.015,.09)*(1-smooth(u,.90,.98));
  if(action==='react') left=smooth(u,.15,.51)*(1-smooth(u,.84,1));
  if(action==='dead') left=.88*smooth(u,.06,.34);
  if(action==='seated'){
    left=.51+.46*smooth(u,.08,.19)*(1-smooth(u,.27,.41));
    right=1;
  }
  grasp(r.graspL,left);
  grasp(r.graspR,right);
  const {geometry:g,rest,normals,spans}=r.drape;
  const a=g.attributes.position.array,n=g.attributes.normal.array;
  middle.copy(r.thighR.quaternion).slerp(r.thighL.quaternion,.5);
  for(const {side,start,end,weight,bend} of spans) {
    const thigh=side===0?middle:side===1?r.thighR.quaternion:r.thighL.quaternion;
    const shin=side===1?r.shinR.quaternion:r.shinL.quaternion;
    const x=side*.115, y=bend?-.445:0;
    pose.identity().slerp(thigh,weight);
    point.set(0,y,0).applyQuaternion(pose);
    if(bend) pose.multiply(hinge.identity().slerp(shin,bend));
    const m=transform.makeRotationFromQuaternion(pose).elements;
    for(let j=start;j<end;j+=3) {
      const px=rest[j]-x,py=rest[j+1]-y,pz=rest[j+2];
      a[j]=px*m[0]+py*m[4]+pz*m[8]+point.x+x;
      a[j+1]=px*m[1]+py*m[5]+pz*m[9]+point.y;
      a[j+2]=px*m[2]+py*m[6]+pz*m[10]+point.z;
      // Rotate the authored cloth normals along with each ring. Avoid
      // per-frame topology walks and sharp normal flips on compressed folds.
      const nx=normals[j],ny=normals[j+1],nz=normals[j+2];
      n[j]=nx*m[0]+ny*m[4]+nz*m[8];
      n[j+1]=nx*m[1]+ny*m[5]+nz*m[9];
      n[j+2]=nx*m[2]+ny*m[6]+nz*m[10];
    }
  }
  g.attributes.position.needsUpdate=true;
  g.attributes.normal.needsUpdate=true;
}

function trim(thigh,shin,p,side,leather,gold,accent) {
  const id=p.id;
  if(id===3) {
    box(thigh,leather,.048,.152,.168,.111*side,-.262,.012);
    box(thigh,mat('#425368'),.055,.048,.179,.118*side,-.207,.01);
    box(thigh,accent,.008,.063,.032,.148*side,-.228,.01);
    for (const z of [-.044,.065]){
      box(thigh,gold,.007,.011,.011,.147*side,-.200,z,0,0,.2);
    }
  }
  if(id<4) {
    const hem=[-.294,-.366,-.327,-.345][id];
    const w=[.075,.075,.118,.090][id];
    const cuff=mat(['#345874','#966343','#af407a','#172837'][id],0,.8);
    cut(shin,cuff,[
      [hem+.022,w+.001,w+.009],
      [hem+.018,w+.006,w+.016],
      [hem-.016,w+.003,w+.016],
      [hem-.019,w,w+.012]
    ]);
  }
}

function gaiter(shin,p,side,upper,gold,accent) {
  const id=p.id;
  if(id===6 || id===7) {
    // Polished, layered tall boots taper through the ankle.
    const top = -.099;
    cut(shin,upper,[
      [top,.087,.095,.002,0,.009*side,-.024],
      [-.146,.087,.103,.010],
      [-.202,.082,.095,.014],
      [-.288,.069,.080,.008],
      [-.354,.061,.071,.004],
      [-.379,.066,.075,.003,0,-.01*side],
      [-.388,.061,.071,0,0,-.008*side],
      [-.410,.063,.069,0],
      [-.453,.063,.070,0],
      [-.487,.050,.058,.002]
    ]);
    cut(shin,gold,[
      [top+.003,.094,.101,.002,0,.009*side,-.023],
      [top-.012,.093,.102,.002,0,.009*side,-.023]
    ]);
    cut(shin,id===6?accent:gold,[
      [-.340,.066,.076,.005,0,-.016*side],
      [-.358,.065,.075,.005,0,-.016*side]
    ]);
    if(id===7) {
      cut(shin,gold,[
        [-.093,.030,.032,-.080],
        [-.149,.070,.042,-.074],
        [-.233,.050,.025,-.076],
        [-.303,.025,.012,-.074],
        [-.322,.007,.005,-.073]
      ],8);
      box(shin,upper,.025,.025,.006,0,-.155,-.115,-.15,0,Math.PI/4);
    } else {
      box(shin,gold,.037,.037,.015,0,-.120,-.098,0,0,Math.PI/4);
    }
  }else{
    const sock = id===2?upper:id===0?accent:mat(id===1?p.ivory:p.ink,0,.8);
    cut(shin,sock,[
      [-.26,.062,.071,.01],
      [-.32,.058,.064,.006],
      [-.398,.054,.060,.003],
      [-.448,.055,.061],
      [-.480,.044,.050]
    ],10);
    if(id===0){
      for (const y of [-.335,-.353]) {
        cut(shin,mat(p.ivory,0,.8),[[y,.060,.066,.006],[y-.008,.060,.066,.006]],10);
      }
    }
  }
}

// The last rolls up at the toe and broadens over the ball of the foot.
function shoe(foot,p,side,upper,gold,accent) {
  const id=p.id, sport=id===0||id===1||id===3;
  const heel=id===4||id===6;
  const w=heel?.068:sport?.080:.074;
  const tip=heel?.242:sport?.225:.233;
  const height=sport?.032:.019;
  const count=16;
  function last(material,sections) {
    const points=[];
    for (const [y,width,front,rear,curve=1] of sections) {
      for(let i=0;i<count;i++){
        const a=i*tau/count, c=Math.cos(a), s=Math.sin(a);
        const toe=Math.max(0,-s);
        const x=c*width*(1+.22*toe-.09*Math.max(s,0)) - side*.009*toe*toe;
        const z=(rear-front)/2+(rear+front)*.5*s;
        points.push(x,y+curve*((z<-.151?Math.pow((-z-.151)/.085,2)*.014:0)+
              (heel ? .044*Math.min(1,Math.max(0,(z+.138)*10)) : 0)),z);
      }
    }
    return rings(foot,material,points,count);
  }
  const sole=mat(sport?'#ede6da':rubber,0,.55);
  last(sole,[
    [-.105+height,w*.98,tip-.003,.088],
    [-.109+height,w,tip,.090],
    [-.101,w,tip,.090],
    [-.105,w*.96,tip-.003,.086]
  ]);
  if (heel) {
    cut(foot,upper,[
      [-.056,.049,.050,.032],
      [-.085,.032,.038,.037],
      [-.104,.029,.035,.038]
    ],8);
  }
  const y=-.105+height;
  const vamp=last(upper,[
    [.038,.061,.067,.067,0],
    [.011,.065,.084,.074,0],
    [-.008,.065,.118,.079,0],
    [-.024,.066,.149,.081,0],
    [-.033,w*.93,tip-.043,.081,0],
    [-.044,w*.98,tip-.020,.084,.36],
    [y+.008,w*.99,tip-.008,.086,.95],
    [y-.006,w*.966,tip-.004,.083]
  ]);
  const welt=sport ? accent : mat(id===5?'#b57b51':'#46363a',0,.55);
  last(welt,[
    [y+.002,w*1.01,tip,.090],
    [y-.004,w*1.01,tip,.090]
  ]);
  // Cut overlays directly against the upper's indexed triangles. Laces,
  // brogue caps and piping follow the same curved last as the shoe.
  const surface=vamp.geometry.attributes;
  function panel(material,rows,columns=5,lift=.0015) {
    const points=[],indices=[];
    const pos=new THREE.Vector3(), normal=new THREE.Vector3(), scratch=new THREE.Vector3();
    function add(k,weight) {
      pos.addScaledVector(scratch.fromBufferAttribute(surface.position,k),weight);
      normal.addScaledVector(scratch.fromBufferAttribute(surface.normal,k),weight);
    }
    for(let j=0;j<rows.length;j++) {
      const [v,lo,hi]=rows[j],row=Math.min(6,Math.floor(v)),dv=v-row;
      for (let i=0;i<=columns;i++) {
        const u=lo+(hi-lo)*i/columns, k=Math.floor(u),du=u-k;
        const a=row*count+(k+count)%count, b=row*count+(k+1+count)%count;
        pos.setScalar(0);
        normal.setScalar(0);
        if(du+dv<1) {
          add(a,1-du-dv);add(b,du);add(a+count,dv);
        } else {
          add(b,1-dv);add(a+count,1-du);add(b+count,du+dv-1);
        }
        pos.addScaledVector(normal.normalize(),lift);
        points.push(pos.x,pos.y,pos.z);
        if(i&&j){
          const d=points.length/3-1,c=d-1,b=d-columns-1,a=b-1;
          indices.push(a,b,c,b,d,c);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setIndex(indices);
    g.computeVertexNormals();
    mesh(foot,g,material);
  }
  if(sport||id===5) {
    const tongue=mat(id===5?'#5e2819':id===3?'#121b27':id===1?'#dfc6ad':'#9ab5c6');
    const lace=mat(id===5?'#281015':'#fcfaf3');
    panel(tongue,[[.21,10.7,13.3],[1,10.7,13.3],[2,10.76,13.24],[3,10.84,13.16],[3.57,11,13]],8);
    for(let i=0;i<4;i++) {
      const row=.73+.72*i;
      const fit=1.12-.049*i;
      panel(lace,[[row-.09,12-fit,12+fit],[row+.13,12-fit,12+fit]],8,.0031);
      for(const end of [-1,1]){
        const k=12+end*fit;
        panel(tongue,[[row-.16,k-.099,k+.099],[row+.18,k-.099,k+.099]],1,.0036);
      }
    }
    if(id===5) {
      panel(tongue,[[4.02,10,14],[4.16,9.9,14.1]],12);
      for(let k=0;k<9;k++) {
        const x=10.4+k*.4;
        panel(tongue,[[4.31,x-.04,x+.04],[4.42,x-.04,x+.04]],1);
      }
    }
  }
  if(sport) {
    panel(accent,[[0,3.36,4.64],[1.4,3.4,4.6],[3,3.46,4.54],[5.4,3.5,4.5]],5);
    // A pair of wing bars wrap around each instep.
    const edge=side===1?0:8;
    for (let i=0;i<2;i++){
      const k=edge-side*.64*i;
      panel(accent,[[2,k-.22,k+.22],[3,k-.23,k+.23],[4,k-.23+side*.15,k+.23+side*.15],
        [5,k-.212+side*.39,k+.212+side*.39],[6.73,k-.19+side*.83,k+.19+side*.83]],3);
    }
  } else if (id!==5) {
    const trim=id===2?accent:gold;
    panel(trim,[[2.34,10,14],[2.66,9.9,14.1],[2.99,9.8,14.2]],12);
    panel(upper,[[2.42,11.37,12.63],[2.87,11.3,12.7]],6,.0033);
    panel(trim,[[2.3,11.92,12.08],[2.60,11.64,12.36],[3.03,11.95,12.05]],3,.004);
  }
}

export function build(r,p) {
  const cloth=mat(cloths[p.id],0,.8), leather=mat(straps[p.id],0,.3);
  const upper=mat(uppers[p.id],0,p.id===3?.55:.3);
  const gold=mat(p.gold,.65,.3), accent=mat(p.color,0,.55);
  waist(r.hips,p,cloth,leather,gold);
  drape(r,p,cloth);
  for (const s of ['R','L']) {
    const side=s==='R'?1:-1;
    r['grasp'+s]=hand(r['hand'+s],p,side,gold);
    trim(r['thigh'+s],r['shin'+s],p,side,leather,gold,accent);
    gaiter(r['shin'+s],p,side,upper,gold,accent);
    shoe(r['foot'+s],p,side,upper,gold,accent);
  }
}
