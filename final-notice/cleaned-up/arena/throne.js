// The corner office. Local +Z faces into the boardroom.
import * as T from 'three';
import { emblemGeometry, drawEmblem } from './emblem.js';
import { sealGeometry } from '../boss/seal.js';
import { contains } from '../combat/zones.js';

const brass=0xdba85c, pale=0xffe3ab, bronze=0x9e6030, ink=0x111626, slate=0x29283b;
const color=new T.Color();

// Bake all rigid pieces by finish. Keeping the pieces flat shaded makes their
// small chamfers catch the silhouette of the windows in the environment map.
function batch(parent,material) {
  const positions=[],normals=[],colors=[];
  function add(geo,tint,x,y,z) {
    color.set(tint);
    const p=geo.attributes.position, n=geo.attributes.normal, c=geo.attributes.color;
    for(let j=0;j<(geo.index?.count??p.count);j++){
      const i=geo.index?geo.index.array[j]:j;
      positions.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);
      normals.push(n.getX(i),n.getY(i),n.getZ(i));
      if(c) colors.push(c.getX(i),c.getY(i),c.getZ(i));
      else colors.push(color.r,color.g,color.b);
    }
    geo.dispose();
  }
  // Octagonal plan with cropped corners and a secondary edge bevel.
  function slab(tint,x,y,z,w,h,d,cut=0,bevel=0) {
    if(!cut) return add(new T.BoxGeometry(w,h,d),tint,x,y,z);
    const a=w/2,b=d/2,c=Math.min(a,b,cut);
    const path=new T.Shape([[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([u,t])=>new T.Vector2(u,t)));
    const g=new T.ExtrudeGeometry(path,{depth:h,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel});
    add(g.translate(0,0,-h/2).rotateX(-Math.PI/2),tint,x,y,z);
  }
  function finish(name){
    const geo=new T.BufferGeometry();
    for(const [key,data] of [['position',positions],['normal',normals],['color',colors]])
      geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    const mesh=new T.Mesh(geo,material);
    mesh.name=name;
    parent.add(mesh);
    return mesh;
  }
  return {add,slab,finish};
}

// Company name and the matching brass plates share one ink transfer.
function sign(parent) {
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=512;
  const c=canvas.getContext('2d');
  const grad=c.createLinearGradient(0,8,0,120);
  grad.addColorStop(0,'#fff6e6');grad.addColorStop(.53,'#ffda9a');grad.addColorStop(1,'#ffebca');
  c.fillStyle=grad; c.font='600 106px Arial, sans-serif'; c.textAlign='center';
  [...'HALCYON'].forEach((ch,i)=>c.fillText(ch,512+(i-3)*147,103));
  c.fillStyle='#fff0c9'; c.font='bold 88px Georgia,serif';
  c.fillText('STERLING VOSS',512,229);
  c.font='bold 36px Arial,sans-serif';
  c.fillText('C H I E F   E X E C U T I V E   O F F I C E R',512,278);
  c.fillStyle='#ffe09d'; c.font='bold 105px Arial,sans-serif';
  c.fillText('DISMISS ALL',512,423);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
  const p=[],uv=[];
  function transfer(x,y,z,w,h,t,b) {
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      p.push(x+(u-.5)*w,y+(v-.5)*h,z);
      uv.push(u,1-(v?t:b)/512);
    }
  }
  transfer(0,2.36,-1.084,3.72,.465,0,128);
  transfer(0,1.328,.983,1.2,.176,143,302);
  transfer(1.55,1.279,.939,.53,.078,315,456);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,alphaTest:.35}));
  mesh.name='Executive lettering';
  parent.add(mesh);
  return map;
}

// A minimal museum of executive habits. The lamp, orrery and matching trays
// are oversized enough for their silhouettes to read across the floor.
const tau=2*Math.PI;
function personalEffects(metal,lacquer,lights,room) {
  const M=metal.slab,L=lacquer.slab;
  function turn(batch,tint,x,y,z,profile,segments=16) {
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments);
    batch.add(g,tint,x,y,z);
  }
  const round=(batch,c,x,y,z,r,h,seg=16)=>batch.add(new T.CylinderGeometry(r,r,h,seg),c,x,y,z);

  // Banker's lamp with flared stepped foot, bent arm and an illuminated
  // alabaster half cylinder retained by chased gold ribs.
  const lx=-2.34,lz=.37;
  turn(metal,brass,lx,1.19,lz,[[0,0],[.23,0],[.23,.025],[.21,.042],[.17,.042],[.16,.055],[.16,.083],[.083,.097],[.051,.16],[.036,.17],[.036,.56],[.054,.56],[.054,.59],[0,.61]],20);
  round(lacquer,ink,lx,1.496,lz,.039,.249);
  for(const i of [0,1,2]) round(metal,pale,lx,1.616+i*.026,lz,.046,.012);
  M(brass,lx,1.781,lz,.82,.046,.065);
  for (const s of [-1,1]) {
    M(brass,lx+s*.392,1.873,lz,.034,.205,.046);
    metal.add(new T.CylinderGeometry(.044,.044,.088,12).rotateZ(tau/4),brass,lx+s*.39,1.965,lz);
  }
  for(const [c,x,w,r] of [[brass,0,.734,.163],[ink,0,.704,.166]]) {
    const shade=new T.CylinderGeometry(r,r,w,16,1,false,0,Math.PI);
    metal.add(shade.rotateX(Math.PI).rotateZ(tau/4),c,lx+x,1.945,lz);
  }
  for(const i of [-3,-2,0,2,3]) {
    const rib=new T.CylinderGeometry(.174,.174,.015,16,1,true,0,Math.PI);
    metal.add(rib.rotateZ(tau/4),brass,lx+.113*i,1.945,lz);
  }
  lights.slab(pale,lx,1.906,lz,.673,.065,.30,.024,.009);
  M(brass,lx,1.926,lz,.765,.022,.358,.025);
  M(brass,lx,1.866,lz,.68,.018,.31,.024);

  // In tray and out tray. The first contains a considerable weight of paper.
  for (const [x,z,count] of [[-1.524,.42,9],[1.49,-.04,3]]){
    L(ink,x,1.211,z,.544,.038,.673,.026);
    for(let k=0;k<count;k++){
      const h=1.257+k*.054, yaw=.063*Math.cos(k*1.2);
      lacquer.add(new T.BoxGeometry(.482,.053,.596).rotateY(yaw),k%2?0x46243e:0x171521,x,h,z);
      lacquer.add(new T.BoxGeometry(.466,.041,.604).rotateY(yaw),k%3?0xdddddb:0xffedcf,x,h+.001,z+.007);
      M(brass,x+.075*Math.sin(k),h,z+.324,.089,.034,.022);
    }
    for (const s of [-1,1]) M(brass,x+s*.259,1.275,z,.016,.119,.651);
    L(0xe9dfc8,x,1.234+count*.054,z,.419,.005,.55);
    for(let i=0;i<12;i++) L(slate,x+(i%4===0?.07:0),1.24+count*.054,z+.13-i*.031,i%4===0?.212:.34,.002,.006);
  }

  // A notebook computer with a raised corporate seal.
  M(bronze,-.58,1.226,.113,.79,.029,.481,.033);
  L(ink,-.58,1.238,.113,.771,.019,.477,.031);
  for(const [w,h,z,d,c] of [[.79,.483,.416,.042,brass],[.771,.463,.436,.037,ink],[.772,.463,.392,.04,ink]])
    (c===ink?lacquer:metal).add(new T.BoxGeometry(w,h,d).rotateX(.226),c,-.58,1.465,z);
  metal.add(emblemGeometry(.238,.012).rotateX(.226),pale,-.58,1.466,.462);
  for(let i=0;i<4;i++) L(slate,-.58,1.25,.314-i*.061,.651,.011,.049);
  // The button replacing HR.
  M(brass,1.55,1.22,.723,.57,.052,.414,.041);
  L(ink,1.55,1.279,.723,.55,.079,.402,.04,.01);
  round(metal,bronze,1.55,1.326,.723,.16,.042,20);
  round(metal,pale,1.55,1.35,.723,.15,.02,20);
  const switchBatch=batch(room,new T.MeshStandardMaterial({
    vertexColors:true,metalness:.24,roughness:.19,emissive:0xb11127
  }));
  turn(switchBatch,0xcf153b,0,0,0,[[.126,0],[.126,.057],[.12,.08],[.11,.093],[.08,.099],[0,.101]],24);
  const cap=switchBatch.finish('Dismiss all');
  cap.position.set(1.55,1.354,.723);
  // Name plate.
  M(brass,0,1.21,.943,1.334,.031,.216,.041);
  M(brass,0,1.328,.949,1.28,.225,.048);
  L(ink,0,1.328,.973,1.255,.203,.015);
  // Armillary on a column, presented for outstanding leadership.
  const ax=2.32,az=.38;
  M(brass,ax,1.215,az,.62,.047,.535,.055);
  L(ink,ax,1.282,az,.517,.089,.449,.055,.008);
  M(brass,ax,1.34,az,.549,.021,.461,.059);
  turn(metal,brass,ax,1.347,az,[[.192,0],[.152,.049],[.099,.066],[.039,.121],[.026,.291],[.007,.31]],16);
  metal.add(new T.TorusGeometry(.407,.019,6,44),brass,ax,1.876,az);
  for(const i of [0,1,2]) {
    const ring=new T.TorusGeometry(.382,.012,5,36);
    metal.add(ring.rotateY(tau*i/6).rotateX(.547).rotateZ(-.33),pale,ax,1.876,az);
  }
  for(const i of [-1,0,1]){
    const r=i===0?.38:.307, h=i*.216;
    const ring=new T.TorusGeometry(r,.012,5,32);
    metal.add(ring.rotateX(tau/4).translate(0,h,0).rotateX(.547).rotateZ(-.33),brass,ax,1.876,az);
  }
  metal.add(new T.CylinderGeometry(.017,.017,.991,8).rotateX(.547).rotateZ(-.33),pale,ax,1.876,az);
  metal.add(new T.IcosahedronGeometry(.156,0),brass,ax,1.876,az);
  return cap;
}

// Paint the ambient occlusion, foil pinstripes, hide and punched sunburst in
// one atlas. All coordinates in the painters below are measured in metres.
function inlays(room) {
  const atlas=document.createElement('canvas');
  atlas.width=1024; atlas.height=896;
  const g=atlas.getContext('2d'), p=[], uv=[];
  function panel(x,y,z,w,h,left,top,width,height,vertical=false) {
    g.setTransform(1,0,0,1,0,0);
    g.translate(left+width/2,top+height/2);
    g.scale(width/w,height/h);
    for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
      p.push(x+(u-.5)*w,y+(vertical?(.5-v)*h:0),z+(vertical?0:(v-.5)*h));
      uv.push((left+width*u)/atlas.width,1-(top+height*v)/atlas.height);
    }
  }
  function shadow(x,y,rx,ry,palette=['#03040afc','#0806199c','#04000800']) {
    g.save(); g.translate(x,y); g.scale(rx,ry);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    palette.forEach((value,i)=>grad.addColorStop(i/(palette.length-1),value));
    g.fillStyle=grad;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function corners(w,h,d) {
    const a=w/2,b=h/2;
    g.beginPath();
    for(const [x,y] of [[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]])g.lineTo(x,y);
    g.closePath();
  }
  panel(0,.014,.19,8.7,3.8,536,8,480,211);
  g.save();
  g.translate(0,-.19);
  corners(7.16,2.864,.647);
  g.fillStyle='#020009cc';g.fill();
  for(let i=0;i<15;i++){
    g.strokeStyle='#03041719';g.lineWidth=.032*i+.018;g.stroke();
  }
  g.restore();

  panel(0,.146,0,7.04,2.72,536,238,480,188);
  g.save();corners(7.034,2.708,.632);g.clip();
  g.fillStyle='#1617299c';g.fill();
  for(const i of [1,2,4]) {
    corners(7-i*.069,2.67-i*.069,.63-i*.019);
    g.lineWidth=i===4?.012:.021; g.strokeStyle=i===1?'#ecc7869a':'#deb77169'; g.stroke();
  }
  shadow(0,.15,3.83,1.9);
  for (const s of [-1,1]) shadow(s*1.95,.35,1.18,.967,['#000010ff','#02041afa','#00000400']);
  g.restore();

  panel(0,1.195,.35,6,1.505,8,634,1008,251);
  g.save();corners(5.986,1.48,.214);g.clip();
  const leather=g.createLinearGradient(-2.1,-.7,2,1.1);
  leather.addColorStop(0,'#72463ace'); leather.addColorStop(.39,'#321b2ee0');
  leather.addColorStop(1,'#120f23bb');
  g.fillStyle=leather;g.fill();
  for(const i of [1,2,4]) {
    corners(5.968-i*.052,1.45-i*.052,.218-i*.016);
    g.lineWidth=i===1?.014:.006;
    g.strokeStyle='#ffd795b2'; g.stroke();
  }
  corners(2.37,1.1,.119);
  g.fillStyle='#291627b0';g.fill();g.stroke();
  shadow(-2.34,0,1.03,.73,['#ffc363db','#ec8b2f5b','#cc6d1300']);
  for(const [x,z,rx,rz] of [[-2.34,.37,.47,.44],[2.32,.38,.68,.555],[-1.524,.42,.569,.586],[1.49,-.04,.52,.594],[1.55,.723,.594,.41],[0,.943,1.15,.206],[-.58,.113,.775,.481]]) {
    shadow(x,z-.345,rx,rz);
    shadow(x,z-.362,rx*.78,rz*.78);
  }
  g.restore();

  // An engraved astronomical dial behind the insignia.
  panel(0,2.697,-1.117,4.08,4.94,8,8,508,612,true);
  g.save();
  g.beginPath();g.rect(-2.04,-2.47,4.08,4.94);g.clip();
  g.translate(0,-1.148);
  shadow(0,0,2.24,1.422,['#9e64234f','#99510e42','#ab691000']);
  g.save();g.beginPath();g.rect(-2.012,-1.248,4.024,2.4);g.clip();
  for(let i=0;i<72;i++) {
    g.rotate(tau/72);
    g.fillStyle=i%3?'#e799442e':'#e9aa5b54';
    g.fillRect(-.005,1.075,.01,i%3?.176:1.2);
    g.fillRect(-.005,.45,.01,.42);
    if(i%3===0){
      g.beginPath();g.moveTo(0,.875);g.lineTo(.027,.979);g.lineTo(0,1.044);g.lineTo(-.027,.979);
      g.closePath();g.fill();
    }
  }
  for(const r of [.79,.851,1.069,1.099,1.643,1.731]){
    g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=.013;
    g.strokeStyle='#e6ad6652';g.stroke();
  }
  g.restore();
  shadow(.01,.104,1.654,1.049,['#000008ee','#07031475','#13020d00']);
  g.restore();
  const map=new T.CanvasTexture(atlas);
  map.anisotropy=4;
  map.colorSpace=T.SRGBColorSpace;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  mesh.renderOrder=-24; mesh.name='Stamped leather, punched foil and shadowing';
  room.add(mesh);
  return map;
}

// The emblem unfurls along with its owner. The morph is local to the seven
// pieces of the casting, so the sun can keep glancing off each moving facet.
function crest(room) {
  const geo=sealGeometry(3.22,.245);
  const spread=geo.clone(), p=spread.attributes.position;
  const perPiece=p.count/7;
  for(let i=0;i<p.count;i++) {
    const piece=Math.floor(i/perPiece), row=(piece-1)%3;
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(piece===0) p.setXYZ(i,x*1.05,y*1.12,z*1.43+.25);
    else {
      const s=Math.sign(x);
      p.setXYZ(i,x+s*(.25+.15*row),y+(.278-row*.267)*Math.abs(x)/1.5,z+.11+Math.abs(x)*.21);
    }
  }
  spread.computeVertexNormals();
  geo.morphAttributes.position=[p];
  geo.morphAttributes.normal=[spread.attributes.normal];
  const material=new T.MeshStandardMaterial({
    vertexColors:true,metalness:.72,roughness:.223,emissive:0xffb95b,emissiveIntensity:.02
  });
  const seal=new T.Mesh(geo,material);
  seal.position.set(0,3.845,-1.093);
  seal.name='Six feathers of HALCYON';
  room.add(seal);
  return (time,ascend,flash)=>{
    seal.morphTargetInfluences[0]=ascend*(.95+.05*Math.sin(time*2.1));
    material.emissiveIntensity=ascend*(.21+.10*Math.cos(time*2.1))+.7*flash;
  };
}

// The loose copies from both trays have the same heading as the game.
function pinkSlips(station,camera){
  const paper=document.createElement('canvas');
  paper.width=128;paper.height=192;
  const g=paper.getContext('2d');
  g.fillStyle='#fff4e1';g.fillRect(0,0,128,192);
  g.fillStyle='#b99353';drawEmblem(g,64,18,38);
  g.fillStyle='#21243b';g.font='bold 14px Arial';g.textAlign='center';
  g.fillText('FINAL NOTICE',64,48);
  for(let i=0;i<13;i++) g.fillRect(13,58+i*7,i%5?102:65,i%5?1:3);
  g.fillRect(80,172,38,1);
  g.translate(79,138);g.rotate(-.3);
  g.strokeStyle=g.fillStyle='#c62d42';g.lineWidth=2;
  g.font='bold 16px Arial';g.fillText('VOID',0,5);
  g.strokeRect(-28,-12,56,23);
  const map=new T.CanvasTexture(paper);
  map.colorSpace=T.SRGBColorSpace;
  const sheet=new T.PlaneGeometry(.235,.335,2,4);
  const p=sheet.attributes.position;
  for(let i=0;i<p.count;i++) p.setZ(i,.019*Math.sin(p.getY(i)*17)+.008*Math.cos(p.getX(i)*21));
  sheet.computeVertexNormals();
  const pages=new T.InstancedMesh(sheet,new T.MeshStandardMaterial({
    side:T.DoubleSide, map, roughness:.82
  }),48);
  pages.name='Carbon copies';
  pages.frustumCulled=false;
  pages.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pages.count=0;
  pages.visible=false;
  station.add(pages);
  const copy=new T.Object3D(), eye=new T.Vector3();
  const pink=new T.Color(0xff8eae),white=new T.Color(0xfaf7f2);
  // Tinted from the start: the first tint would otherwise change the shader
  // in the middle of the transformation.
  pages.setColorAt(0,white);
  const sheets=Array.from({length:48},()=>({t:99}));
  let next=0;
  function launch(dismiss) {
    const count=dismiss?36:13;
    for(let i=0;i<count;i++){
      const a=sheets[next], left=i%2===0;
      next=(next+1)%sheets.length;
      a.t=-.23*Math.random();
      a.x=left?-1.52:1.49;
      a.z=left?.42:-.04;
      a.top=left?1.74:1.42;
      a.vel=(dismiss?5.9:3.9)*(.68+Math.random()*.52);
      a.side=Math.random()*4.2-2.1;
      a.far=1.8+Math.random()*2.56;
      a.spin=(Math.random()-.5)*6;
      a.tint=(dismiss&&i%3)?pink:white;
    }
  }
  function clear(){for(const a of sheets) a.t=99;}
  function update(dt){
    // Paper drifts into the arena beyond the desk cutaway. Cull it per sheet,
    // tapering individual copies before they reach the lens.
    eye.set(-camera.position.x,camera.position.y,station.position.z-camera.position.z);
    let n=0;
    for(const a of sheets){
      if(a.t>5) continue;
      const t=a.t+=dt;
      if(t<0)continue;
      // Gravity until the apex, then drag-limited descent and a little flutter.
      const fall=t-a.vel/9.8;
      const h=fall<=0?a.top+t*(a.vel-4.9*t):a.top+a.vel*a.vel/19.6-1.49*(fall-.25+.25*Math.exp(-4*fall));
      const spread=1-Math.exp(-t*2.1);
      const flutter=Math.min(1,Math.max(0,h*2.9))*spread;
      const spin=t*a.spin;
      const size=Math.min(1,Math.max(0,(5-t)*2),.55+t*6);
      copy.position.set(a.x+spread*a.side+.17*flutter*Math.sin(t*4+spin),Math.max(.022+.001*n,h),a.z+(a.far-a.z)*spread+.112*flutter*Math.cos(t*5+spin));
      const distance=copy.position.distanceTo(eye);
      if(distance<=1.95) continue;
      const visibleSize=size*T.MathUtils.smoothstep(distance,1.95,2.95);
      copy.rotation.set(-tau*.25+flutter*2.03*Math.sin(t*5+a.side),spin*flutter+2*a.side*(1-flutter),flutter*Math.cos(spin*.5)+.34*flutter,'YXZ');
      copy.scale.set(visibleSize,visibleSize,visibleSize*(.045+.955*flutter));
      copy.updateMatrix();
      pages.setMatrixAt(n,copy.matrix);
      pages.setColorAt(n++,a.tint);
    }
    pages.count=n;
    pages.visible=n>0;
    if(n) {
      pages.instanceMatrix.needsUpdate=true;
      pages.instanceColor.needsUpdate=true;
    }
  }
  return {launch,update,clear,dispose(){pages.dispose();map.dispose()}};
}

export default function build({scene,camera,on,emit}){
  const room=new T.Group(), station=new T.Group();
  room.name='Office of the Chief Executive';
  station.position.z=17; station.rotation.y=Math.PI;
  station.add(room);
  scene.add(station);
  const metal=batch(room,new T.MeshStandardMaterial({vertexColors:true,roughness:.23,metalness:.69}));
  const lacquer=batch(room,new T.MeshStandardMaterial({vertexColors:true,roughness:.26,metalness:.33}));
  const lights=batch(room,new T.MeshBasicMaterial({vertexColors:true,color:new T.Color(2.7,2.2,1.75)}));
  const M=metal.slab, L=lacquer.slab, E=lights.slab;
  // Recessed dais.
  L(ink,0,.045,0,7.18,.09,2.86,.65);
  M(brass,0,.096,0,7.12,.012,2.8,.63);
  L(slate,0,.121,0,7.04,.038,2.72,.63);
  // Fluted side cabinets.
  for(const s of [-1,1]){
    const x=1.95*s;
    M(bronze,x,.18,.35,1.18,.08,1.18,.19);
    M(brass,x,.24,.35,1.10,.04,1.10,.16);
    L(ink,x,.59,.35,1.02,.66,1.02,.12);
    for(let i=-5;i<=5;i++) M(i%3?bronze:brass,x+i*.072,.58,.896,.032,.646,.09);
    for(let i=-5;i<=5;i++) M(bronze,x+.547*s,.58,.35+i*.072,.09,.646,.032);
    M(brass,x,.925,.35,1.21,.055,1.21,.14);
  }
  L(ink,0,.632,.66,3.15,.564,.12);
  for(const j of [-1,1]) M(brass,0,.633+j*.253,.727,3,.014,.012);
  metal.add(sealGeometry(.718,.052),pale,0,.64,.726);
  M(brass,0,.972,.35,5.88,.04,1.41,.18);
  E(pale,0,1.006,.35,5.83,.023,1.37,.18);
  L(ink,0,1.08,.35,6,.117,1.5,.21,.014);
  M(brass,0,1.148,.35,6.03,.018,1.53,.21);
  L(slate,0,1.169,.35,5.99,.023,1.49,.21,.008);
  // Art Deco tablet framed by graduated bronze fins.
  L(ink,0,2.69,-1.26,4.48,5.1,.22,.08,.02);
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const x=s*(2.25+i*.145), h=5.13-.33*i;
      M(i%3===0?brass:bronze,x,.14+h/2,-1.245,.1,h,.26,.028);
      E(pale,x,h+.145,-1.245,.095,.015,.24);
    }
    for(const i of [0,1,2]) M(brass,s*(2.15-i*.04),2.65,-1.125,.014,4.97,.014);
    M(brass,0,2.355+s*.30,-1.123,3.9,.012,.021);
  }
  M(brass,0,5.253,-1.255,4.52,.045,.3);
  const spread=crest(room), forms=pinkSlips(station,camera);
  const cap=personalEffects(metal,lacquer,lights,room);
  const map=sign(room), inlay=inlays(room);
  metal.finish('Gilded flutes');
  lacquer.finish('Lacquer and glass').receiveShadow=true;
  const glow=lights.finish('Underlighting');
  let dismissed=false, press=0, flash=0, shake=0, cooldown=0, ascend=0, elapsed=0;
  const offDuel=on?.('duel',({phase})=>{
    dismissed=false;press=flash=shake=cooldown=0;
    ascend=phase===2?1:0;
    forms.clear();
  });
  const offStrike=on?.('strike',({zones=[],phase,move})=>{
    // The red button is at world (-1.55, 16.277). Test its radius against
    // the authoritative footprint, even for spot, ring and angled attacks.
    const button=!dismissed && zones.some(z=>contains(z,-1.55,16.277,.134));
    if(!button && (cooldown>0 || !zones.some(z=>contains(z,0,16.58,2.93)))) return;
    shake=.46;
    cooldown=1.04;
    if(button){
      dismissed=true;
      cooldown=3.55;
      flash=1;
      emit?.('dismissAll',{phase,move});
    }
    forms.launch(button);
  });
  const offPhase=on?.('phase',()=>{
    shake=.8;flash=1;
    forms.launch(false);
  });
  return {
    update(state,dt=0){
      // A plane parallel to the wide slab protects the shoulder camera even
      // when it tracks diagonally from outside the glass at radius 23.
      room.visible=camera.position.z<15.36;
      cooldown=Math.max(0,cooldown-dt);
      shake=Math.max(0,shake-dt);
      flash=Math.max(0,flash-dt*1.15);
      elapsed+=dt;
      ascend=T.MathUtils.damp(ascend,state.phase===2?1:0,4,dt);
      const flicker=(1-shake*.56*(1+Math.sin(shake*57)));
      glow.material.color.setRGB(2.7+ascend*1.15+flash*3.1,2.2,1.75).multiplyScalar(flicker);
      press=T.MathUtils.damp(press,dismissed?1:0,28,dt);
      cap.position.y=1.354-.072*press;
      cap.material.color.setScalar(1-press*.64);
      cap.material.emissiveIntensity=(1-press)*(.9+.32*Math.cos(elapsed*3));
      spread(elapsed,ascend,flash);
      forms.update(dt);
    },
    dispose(){
      offStrike?.();offDuel?.();offPhase?.();
      forms.dispose();map.dispose();inlay.dispose();
      station.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
      station.removeFromParent();
    }
  };
}
