// Sterling's made-to-measure jacket. All patterns below are in millimetres,
// relative to the neutral mannequin. The lofts share a structured mesh builder.
import * as T from 'three';

const PI = Math.PI, TAU = PI * 2, {sin, cos, abs, pow} = Math;
const blend = (a,b,t) => a+(b-a)*t;
const signedPower = (v,k) => Math.sign(v)*pow(abs(v),k);
const V = (x,y,z) => new T.Vector3(x,y,z);
const tones = new Map();
function color(c){
  if(c.isColor) return c;
  if(!tones.has(c)) tones.set(c,new T.Color(c));
  return tones.get(c);
}
function wash(c,k) {
  const tone=color(c).clone().multiplyScalar(k);
  if(cloth.has(c)) tone.dye=cloth.get(c);
  return tone;
}
const mix = (a,b,t) => color(a).clone().lerp(color(b),t);

function sample(rows,v){
  const i = Math.max(0,Math.min(rows.length-2,Math.floor(v)));
  return rows[i].map((x,j) => blend(x,rows[i+1][j],v-i));
}

function atY(rows,y){
  let i=0;
  while(i+2<rows.length && rows[i+1][0]<y) i++;
  return sample(rows,i+(y-rows[i][0])/(rows[i+1][0]-rows[i][0]));
}

class Pattern {
  constructor(x,y,z) {
    this.origin=V(x,y,z);
    this.xyz=[];
    this.rgb=[];
    this.ix=[];
    this.dye=[];
    this.links=[];
  }
  // Default winding is suited to a front-facing panel, bottom to top.
  panel(nu,nv,pt,reverse=false,loop=false) {
    const base=this.xyz.length/3, w=nu+(loop?0:1);
    for(let j=0;j<=nv;j++) for(let i=0;i<w;i++) {
      const [p,c] = pt(i/nu,j/nv,j,i);
      if(p.web) {
        const id=this.xyz.length/3;
        if(p.anchor===undefined) p.anchor=id;
        else this.links[id]=p.anchor;
      }
      this.xyz.push((p.x-this.origin.x)*.001,(p.y-this.origin.y)*.001,(p.z-this.origin.z)*.001);
      const v=color(c);
      const shade=v.dye??cloth.get(c);
      if(shade!==undefined) this.dye[this.rgb.length/3]=shade;
      this.rgb.push(v.r,v.g,v.b);
      if(j<nv&&i<nu) {
        const a=base+j*w+i,b=base+j*w+(i+1)%w;
        if(reverse) this.ix.push(a,b,b+w, a,b+w,a+w);
        else this.ix.push(a,a+w,b+w, a,b+w,b);
      }
    }
  }
  // Circular extrusion with a parallel-transport frame.
  piping(path,r,c,n=6) {
    let frame;
    const rings=path.map((p,i)=>{
      const t=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      if(!frame) frame=abs(t.z)<.9?V(0,0,1):V(0,1,0);
      frame=frame.clone().addScaledVector(t,-frame.dot(t)).normalize();
      return [p,frame,t.clone().cross(frame)];
    });
    this.panel(n,rings.length-1,(u,v,j)=>{
      const [p,a,b]=rings[j];
      const radius=typeof r==='number'?r:r[j];
      return [p.clone().addScaledVector(a,radius*cos(TAU*u)).addScaledVector(b,radius*sin(TAU*u)),c];
    },true,true);
    if(path[0].distanceToSquared(path.at(-1))>1) {
      for(const j of [0,path.length-1]) {
        const [p,a,b]=rings[j],radius=typeof r==='number'?r:r[j];
        this.panel(n,1,(u,v)=>[p.clone().addScaledVector(a,radius*v*cos(TAU*u))
          .addScaledVector(b,radius*v*sin(TAU*u)),c],j===0,true);
      }
    }
  }
  geometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
    if(this.dye.length) g.attributes.color.userDataDye=this.dye;
    g.setIndex(this.links.length?this.ix.map(i=>this.links[i]??i):this.ix);
    g.computeVertexNormals();
    return g;
  }
  attach(parent,mat,label,shapes) {
    const g=this.geometry();
    if(mat.map) {
      // Warp follows the sleeve length on each arm piece.
      const uv=[], side=Math.sign(this.origin.x), elbow=this.origin.y===779;
      for(let i=0;i<this.xyz.length;i+=3){
        const x=this.xyz[i],y=this.xyz[i+1],z=this.xyz[i+2];
        const across=elbow?x-side*.69*y:side?x-side*.74*z:x+.14*z;
        const length=elbow?z:y;
        uv.push(across/.077,length/.077);
      }
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    }
    if(shapes) {
      const gs=shapes.map(sh=>sh.geometry());
      g.morphAttributes.position=gs.map(sh=>sh.attributes.position);
      g.morphAttributes.normal=gs.map(sh=>sh.attributes.normal);
    }
    const mesh = new T.Mesh(g,mat);
    mesh.name=label;
    if(shapes) mesh.userData.dynamic=true;
    parent.add(mesh);
    return mesh;
  }
}

// A symmetrical cross section of the jacket [height, semi-width,
// semi-depth, centre z]. A superellipse keeps the chest planes broad.
const cut=[
  [548,216,129,25],[573,220,140,22],[675,224,165,8],
  [703,225,170,10],[715,222,166,11],[734,221,170,14],
  [759,217,166,14],[784,218,169,16],[799,211,165,17],
  [819,212,166,18],[858,211,161,22],[910,224,166,29],
  [977,249,173,39],[1034,257,176,48],[1084,269,168,57],
  [1119,269,151,65],[1142,254,131,70],[1157,217,101,76],
  [1169,146,86,83],[1177,92,74,86],[1178,1,1,94]
];
const exponent=.805;
const plum=0x562549, satin=0x32162f, black=0x160e20,
  ivory=0xfff6e4, silk=0x541c3d, brass=0xeeb764, pale=0xffd891;
// Changing the wardrobe only updates the vertex colours on the affected
// fabric. Preserve baked shadows, untouched shirt, metals and skin.
const swatches = new Map([
  [0x562549,[0x32162f,0x541c3d]],
  [0x183b68,[0x10203c,0x7a2433]],
  [0x115443,[0x072831,0x904226]],
  [0x822538,[0x430d25,0x151831]],
  [0x202338,[0x141322,0x7a4330]],
  [0xead7b3,[0x392434,0x721b3b]]
]);
const cloth = new Map([
  [plum,0],[0x643056,0],
  [satin,1],[0x41213e,1],[0x542245,1],
  [silk,2],[0x6d2041,2]
]);
const luminance = ({r,g,b}) => .2126*r+.7152*g+.0722*b;
function wardrobe(rig) {
  const pieces=[];
  rig.chest.traverse(mesh=>{
    const attr=mesh.geometry?.attributes.color;
    const layer=attr?.userDataDye;
    if(!layer) return;
    delete attr.userDataDye;
    const original=attr.array.slice(), shade=[];
    const ref=[plum,satin,silk].map(c=>luminance(color(c)));
    for(let i=0;i<layer.length;i++) {
      if(layer[i]===undefined) continue;
      const sample=new T.Color().fromBufferAttribute(attr,i);
      shade.push(i,layer[i],luminance(sample)/ref[layer[i]]);
    }
    pieces.push({attr,original,shade});
  });
  let last=plum;
  (rig.dyers??=[]).push(hex=>{
    if(hex===last) return;
    last=hex;
    const palette=[hex,...(swatches.get(hex)??swatches.get(plum))].map(color);
    for(const {attr,original,shade} of pieces) {
      if(hex===plum) attr.array.set(original);
      else for(let j=0;j<shade.length;j+=3) {
        const c=palette[shade[j+1]], k=shade[j+2];
        attr.setXYZ(shade[j],k*c.r,k*c.g,k*c.b);
      }
      attr.needsUpdate=true;
    }
  });
}

function jacket(x,y,lift=0) {
  const [,w,d,z]=atY(cut,y);
  return V(x,y,z-lift-d*pow(Math.max(0,1-pow(abs(x/w),2/exponent)),exponent/2));
}

// Bevelled fastener, prismatic lozenge or button. Surface normal is 'out'.
function stud(dest,p,out,w,h,depth,tint,sides=10,axis=V(1,0,0)) {
  const v=out.clone().cross(axis).normalize(),u=v.clone().cross(out);
  const rings=[[.93,-.3,.67],[1,.06,.83],[1,.56,.87],[.82,1,1.22],[.001,1,1.05]];
  dest.panel(sides,rings.length-1,(s,t,i)=>{
    const [r,z,light]=rings[i];
    return [p.clone().addScaledVector(u,cos(TAU*s)*r*w)
      .addScaledVector(v,sin(TAU*s)*r*h).addScaledVector(out,z*depth),wash(tint,light)];
  },true,true);
}

function torso(rig,m) {
  const fabric=new Pattern(0,635,45), lapel=new Pattern(0,635,45),
    jewelry=new Pattern(0,635,45), neck=new Pattern(0,635,45);
  const front=V(0,0,-1);
  fabric.panel(40,cut.length-1,(u,t,j)=>{
    const [h,w,d,z]=cut[j];
    const a=u*TAU, x=sin(a), f=cos(a);
    const y=h+(Math.max(0,705-h))*Math.min(1,Math.max(0,f*1.55));
    const fold=Math.max(0,1-abs(y-769)*.008);
    // The unbuttoned quarters round the seated hips, and crease at the waist.
    const r=1+.024*fold*cos(a*6+y*.102);
    const point=V(w*signedPower(x,exponent)*r,
      y+fold*6*sin(3*a+.7)-Math.max(0,y-1130)*.31*f*f*f,
      z-d*r*signedPower(f,exponent));
    const shadow=f>0?.76+.24*Math.min(1,abs(x)*1.4):1;
    const lum=shadow*(.74+.24*f+.16*(y-825)/400+.11*fold*cos(y*.067+4*a));
    return [point,wash(plum,lum)];
  },false,true);

  // Front tailoring is cut into ruled strips, following the jacket curvature.
  // Each row is [y, inner edge, outer edge, inner lift, outer lift].
  function panel(dest,rows,s,c,n=8,ridge=0){
    dest.panel(n,rows.length-1,(u,t,j)=>{
      const [y,inX,outX,a,b]=rows[j];
      const lift=blend(a,b,u)+sin(u*PI)*ridge;
      return [jacket(s*blend(inX,outX,u),y,lift),wash(c,.91+.14*t+.05*sin(u*PI))];
    },s<0);
  }

  function facing(rows,s,outer) {
    lapel.panel(3,rows.length-1,(u,t,i)=>{
      const row=rows[i];
      const x=s*row[outer?2:1];
      const lift=row[outer?4:3];
      const inset=sin(u*PI)*(outer?1.3:-1.3);
      return [jacket(x+s*inset,row[0],blend(lift,-4,u)),wash(satin,.8-.55*u)];
    },outer?s<0:s>0);
  }

  // Shirt placket underneath a high break, sculpted silk tie and Windsor knot.
  const shirt=[
    [785,-19,19,5,5],[819,-38,38,5,5],[858,-54,54,5,5],[910,-65,65,5,5],
    [977,-75,75,5,5],[1034,-89,89,5,5],[1084,-99,99,5,5],
    [1119,-92,92,2,2],[1142,-89,89,4,4],[1157,-85,85,5,5],
    [1169,-77,77,6,6],[1177,-64,64,8,8]
  ];
  panel(fabric,shirt,1,0xd1c2b8,14);
  const tie=[
    [784,-1,1,10,10],[819,-44,44,10,10],[858,-42,42,10,10],
    [910,-38,38,10,10],[977,-33,33,10,10],[1034,-27,27,10,10],
    [1084,-24,24,11,11],[1107,-18,18,13,13],[1122,-15,15,16,16]
  ];
  panel(lapel,tie,1,silk,9,7);
  for(const edge of [-1,1]) {
    for(const y of [856,870,884]){
      const path=[];
      for(let i=0;i<=5;i++) {
        const f=i/5;
        path.push(jacket(edge*f*(42-(y-856)*.08),y+f*17,18.5-7*(1-cos(f*PI*.5))));
      }
      jewelry.piping(path,y===870?2.9:1.3,pale);
    }
  }
  // Overhand fold at the neck. The ties nest in a deep fabric dimple.
  panel(lapel,[[1095,-16,16,7,7],[1101,-21,21,22,22],[1109,-24,24,34,34],
    [1119,-29,29,37,37],[1142,-36,36,45,45],[1156,-39,39,46,46],
    [1165,-36,36,41,41],[1171,-28,28,27,27],[1175,-18,18,16,16]],1,0x6d2041,15,15);
  jewelry.piping([jacket(-43,943,11),jacket(-37,943,21),jacket(0,943,23),jacket(43,943,23),jacket(48,943,17)],5.5,brass,8);
  stud(jewelry,jacket(-20,943,27),front,10,11,4,pale,4);
  stud(lapel,jacket(-20,943,31),front,5,6,2,black,4);

  for(const s of [-1,1]) {
    // Broad peak lapels with rolled edges and a gold soutache tracing the break.
    const main=[
      [747,0,14,6,9],[784,5,49,9,10],[819,24,68,14,12],[858,38,87,14,11],
      [910,49,118,16,12],[977,61,148,18,13],[1034,71,174,21,15],
      [1084,81,202,26,16],[1119,186,217,23,15],[1126,220,220,16,13],
    ];
    const gorge=[
      [1080,82,83,25,25],[1090,81,133,27,27],[1102,82,166,28,29],
      [1119,83,184,29,32],[1137,84,160,30,25],[1157,86,138,27,21],[1169,87,115,17,15],
      [1177,85,91,13,10]
    ];
    // The upper outer corner sweeps up and past the roll collar.
    panel(lapel,main,s,satin,9,8);
    panel(lapel,gorge,s,0x41213e,8,5);
    facing(main,s,true);
    facing(main,s,false);
    facing(gorge,s,true);
    facing(gorge,s,false);
    const outside=main.map(([y,a,b,i,o])=>jacket(s*b,y,o));
    jewelry.piping(outside,2.2,brass);
    const roll=main.slice(0,8).map(([y,a,b,i])=>jacket(s*a,y,i));
    for(const [y,a,b,i] of gorge.slice(1)) roll.push(jacket(s*a,y,i));
    lapel.piping(roll,4.7,0x542245,7);
    jewelry.piping([outside.at(-1),jacket(s*158,1105,20),jacket(s*119,1090,24),jacket(s*81,1084,24)],2,brass);
    // Shirt collar points over the tie knot.
    const collar=[
      [1042,67,69,11,11],[1084,47,73,26,12],
      [1103,36,77,33,15],[1119,32,78,41,18],
      [1142,34,80,50,22],[1157,36,80,52,22],
      [1169,30,80,47,11],[1177,25,77,32,8]
    ];
    panel(fabric,collar,s,ivory,9,4);
    const edge=collar.map(([y,x,w,h])=>jacket(s*x,y,h));
    fabric.piping(edge,2.4,ivory);
    stud(jewelry,jacket(s*63,1085,27),front,4.5,5,3,pale,4);
    // Two rows of brass jacket buttons.
    for(const [x,y] of [[56,751],[84,833]]) {
      const o=V(s*.18,.05,-1).normalize();
      stud(lapel,jacket(s*x,y,10),o,14,14,6,black);
      stud(jewelry,jacket(s*x,y,15),o,11,11,5,brass,12);
      stud(lapel,jacket(s*x,y,20),o,5,6,1.5,black,4);
    }
    // Welt over a hip pocket.
    const pocket=[];
    for(let i=0;i<=10;i++) pocket.push(jacket(s*(87+11*i),761-i*2.6,6));
    lapel.piping(pocket,8,satin,7);
  }
  // Fan-fold pocket square and satin welt. Worn over the heart.
  for(let i=0;i<3;i++) {
    const x=169+i*19;
    panel(fabric,[[987+i*3,x-15,x+20,11,11],[1030+9*i,x+10,x+12,8,8]],1,ivory,4);
  }
  const welt=Array.from({length:12},(_,i)=>jacket(148+i*7.5,990+i*.95,14));
  lapel.piping(welt,9,0x643056,8);
  jewelry.piping(welt.map(v=>v.clone().add(V(0,7,-5))),1.7,brass,5);

  // Halcyon's wing brooch cut from six gilt feathers.
  const pin=jacket(-117,1024,35);
  stud(jewelry,pin,front,10,17,5,pale,4);
  stud(lapel,pin.clone().add(V(0,0,-5)),front,5,9,2,0x14081d,4);
  for(const s of [-1,1]) for(let i=0;i<3;i++) {
    const a=pin.clone().add(V(s*(7-abs(i-1)),8-i*7,-2));
    const b=a.clone().add(V(s*(27-i*7),9-i, -s*3));
    jewelry.piping([a,b],2.6,brass,5);
  }

  function stock(dest,rows,c) {
    dest.panel(26,rows.length-1,(u,v,i)=>{
      const [y,w,r,z,drop,light]=rows[i];
      return [V(w*sin(TAU*u),y-drop*cos(TAU*u),z-r*cos(TAU*u)),wash(c,light)];
    },false,true);
  }
  stock(neck,[[1093,101,91,81,0,.62],[1150,82,74,88,8,.82],
    [1219,68,73,102,12,.89],[1284,72,72,101,5,1],[1304,65,66,100,0,.93]],m.skinTone);
  stock(fabric,[[1138,104,115,74,41,.67],[1187,98,111,74,33,.82],
    [1198,96,105,76,23,.93],[1211,89,95,78,18,1.03],[1213,82,84,84,18,.94],[1203,71,74,92,18,.64]],ivory);
  // A standing roll continues around the nape and into both lapel points.
  const band=[[1133,119,138,47,.52],[1155,113,130,43,.78],
    [1178,104,121,38,1.02],[1184,100,116,36,1.12],[1184,93,111,34,.88],
    [1179,88,104,32,.65]];
  lapel.panel(32,band.length-1,(u,v,i)=>{
    const [y,x,z,d,l]=band[i];
    const a=TAU*(.167+u*.666);
    return [V(x*sin(a),y-d*cos(a),78-z*cos(a)),wash(satin,l)];
  });
  fabric.attach(rig.chest,m.fabric,'Herringbone • dinner jacket');
  lapel.attach(rig.chest,m.satin,'Silk • peak lapels');
  jewelry.attach(rig.chest,m.jewelry,'Cloisonné • insignia');
  neck.attach(rig.chest,m.skin,'Neck');
}

function sleeve(shoulder,elbow,s,m) {
  const upper=new Pattern(s*245,1104,60);
  const braid=new Pattern(s*245,1104,60);
  const lower=new Pattern(s*325,779,80);
  const metal=new Pattern(s*325,779,80);

  // Sleeve head, fitted bicep and diagonal folds into a bent elbow.
  // [y, centre x, z, width, depth, slope, wave, shade].
  const rows=[
    [724,326,78,3,4,0,0,.52],[731,325,80,33,31,1,0,.58],
    [749,325,82,54,54,1,1,.67],[780,325,82,62,66,3,1,.8],
    [802,321,81,62,69,4,2,.8],[817,316,80,65,71,6,3,.84],
    [827,316,80,60,60,9,4,.65],[838,314,79,66,65,9,4,1.02],
    [850,311,78,64,69,10,3,.82],[878,306,77,72,71,6,3,.96],
    [908,298,74,69,70,-3,2,.92],[973,285,67,78,83,-4,1,.99],
    [1041,271,60,86,97,-9,0,1.02],[1097,262,60,87,97,-12,0,1.06],
    [1128,255,60,81,91,-12,0,1.06],[1152,242,57,66,74,-14,0,1.04],
    [1164,236,58,43,50,-8,0,1.05],[1169,228,58,2,2,0,0,.97]
  ];
  function arm(i,a,offset=0) {
    const [y,x,z,w,d,tilt,wave]=rows[i];
    const fold=1.26*wave*sin(3*a+i*.66);
    return V(s*(x+(w+fold+offset)*sin(a)),
      y+tilt*sin(a+.5)+wave*1.8*cos(a*2-1),
      z-(d+fold+offset)*cos(a));
  }
  upper.panel(28,rows.length-1,(u,t,i)=>{
    const a=TAU*u,lum=rows[i][7]*(.87+.16*sin(a+.2));
    return [arm(i,a),wash(plum,lum)];
  },s<0,true);
  // Three tapering braid tips on the back of each shoulder.
  for(let k=0;k<3;k++) {
    const points=[];
    for(let i=0;i<=10;i++){
      const u=i/10;
      const a=PI*.52+u*1.15;
      const j=13+u*(1.14-k*.09)-k*.48;
      const b=Math.floor(j);
      points.push(arm(b,a,.25).lerp(arm(b+1,a,.25),j-b));
    }
    braid.piping(points,[.2,2.2,3,3.2,3.2,3.2,3,2.9,2.5,1.6,.25],k===0?pale:brass,5);
  }
  // Shape the forearm from the elbow cap all the way to the wrist cuff.
  // [z, y, width, height, slope, baked occlusion, colour].
  const fore=[
    [143,786,3,3,0,.6,plum],[138,786,31,34,1,.7,plum],[117,785,52,51,3,.81,plum],
    [85,785,64,58,5,.92,plum],[54,785,65,60,4,.91,plum],[29,784,68,62,7,.96,plum],
    [16,784,67,58,-1,.85,plum],[4,784,69,63,-5,1.03,plum],
    [-17,783,66,60,-9,.94,plum],[-36,782,64,55,-7,.99,plum],
    [-72,782,62,53,-1,1,plum],[-94,781,57,49,2,.89,plum],
    [-106,781,58,52,3,1.04,plum],[-119,780,57,51,1,1.01,plum],
    [-130,780,57,50,1,1.04,plum],[-133,780,57,50,1,1.08,satin],
    [-150,780,56,50,0,.98,satin],[-153,780,55,49,0,1.04,satin],
    [-154,780,48,42,0,.65,black],[-146,780,46,39,0,.41,black],
    [-146,780,47,40,0,.78,ivory],[-155,780,49,42,0,.88,ivory],
    [-180,778,48,41,0,1,ivory],[-183,778,47,40,0,.98,ivory],
    [-184,778,42,34,0,.82,ivory],[-181,778,40,31,0,.65,ivory],
    [-175,778,37,27,0,.5,ivory],[-164,778,34,25,0,.25,black],
    [-160,778,1,1,0,.6,black]
  ];
  const section=(i,a,extra=0)=>{
    const [z,y,w,h,slope]=fore[i];
    return V(s*(325+(w+extra)*sin(a)),y+(h+extra)*cos(a),
      z+slope*(cos(a)+.63*sin(2*a-1)));
  };
  lower.panel(26,fore.length-1,(u,t,i)=>{
    const a=TAU*u;
    return [section(i,a),wash(fore[i][6],fore[i][5]*(.9+.15*cos(a)))];
  },s>0,true);
  for(const [i,r,c] of [[15,1.5,brass],[16,2.1,pale]]) {
    metal.piping(Array.from({length:25},(_,k)=>section(i,k*TAU/24,.8)),r,c,5);
  }

  // A surgeon's cuff, four kissing buttons, lozenge links.
  const out=V(s,0,0), axis=V(0,1,0);
  for(let i=0;i<4;i++) {
    const p=V(s*(387-1.8*i),776,-60-i*16.8);
    stud(lower,p,out,9.7,9.7,3.3,satin,9,axis);
    stud(metal,p.clone().addScaledVector(out,3),out,8,8,3.8,brass,9,axis);
  }
  const link=V(s*373,777,-168);
  stud(metal,link,out,14,13,6,pale,4,axis);
  stud(lower,link.addScaledVector(out,6),out,8,8,1.8,black,4,axis);
  upper.attach(shoulder,m.fabric,'Structured shoulder');
  braid.attach(shoulder,m.jewelry,'Triple braid');
  lower.attach(elbow,m.fabric,'French cuff');
  metal.attach(elbow,m.jewelry,'Gold cufflinks');
}

// Sculpted palm, four independently profiled fingers and opposed thumb.
// Finger flexion is sampled at open, halfway and closed. Blending in two
// arcs keeps the tips out of the palm, including during a pointing gesture.
function fingers(s,tone,curl,indexCurl,steeple=-1) {
  const skin=new Pattern(0,0,0), ring=new Pattern(0,0,0);
  // The fingers open directly out of a continuous palm mesh. The outer
  // perimeter and finger-root side walls share vertices all the way down
  // each web so there is no separate knuckle seam in close-ups.
  const webs=[];
  const width=[-45,-23,0,23,43.5], tips=[-94,-97,-94,-86];
  const web=(i,j)=>{
    const id=i*5+j;
    if(webs[id]) return webs[id];
    const col=Math.min(3,Math.floor(i/4)), q=i/4-col;
    const outer=abs(i-8)/8, edge=abs(j-2)/2;
    const x=blend(width[col],width[col+1],q)+
      (i===16?3:i===0?-3:0)*(1-edge*edge);
    const y=(1-j*.5)*(15.2+3*sin(PI*q)-5*outer**4);
    const z=-84+8*(i/16)**3-2*sin(PI*q)+1.5*(1-edge);
    const point=V(s*x,y,z);
    point.web=true;
    return webs[id]=point;
  };
  const palm=[
    // [z, x, y, width, height, contact shadow]
    [26,0,0,30,22,.47],[16,0,0,36,25,.62],
    [8,0,0,36,26,.84],[0,0,-.5,36,26,.88],
    [-14,-1,0,38,26,1],[-36,-3,-2,44,28,1],
    [-51,-2,-1,47,26,1],[-62,0,0,47,23,1],[-70,0,0,47,21,1]
  ];
  const outline=k=>k<8?web(8+k,0):k<12?web(16,k-8):k<28?web(28-k,4):
    k<32?web(0,32-k):web(k-32,0);
  skin.panel(40,palm.length,(u,v,i,k)=>{
    if(i===palm.length) return [outline(k),wash(tone,k<9||k>31?1.02:.91)];
    const [z,x,y,w,r,lum]=palm[i],a=TAU*u;
    const t=sin(a), up=cos(a), blendWeb=Math.max(0,(-z-39)/48);
    const knuckle=-blendWeb*3*cos(4*PI*t)*Math.max(0,up);
    const point=V(s*(x+w*signedPower(t,.87)),y+r*up+knuckle,z+4*blendWeb*t-2*t*t);
    if(blendWeb>0) {
      const p=outline(k);
      point.x=blend(point.x,p.x,blendWeb);
      point.y=blend(point.y,p.y,blendWeb*.55);
    }
    return [point,wash(tone,(lum+.05*up)*(1+.018*knuckle))];
  },s>0,true);

  // Each digit has three hinged phalanges, radiused knuckles and nail bed.
  function digit(pts,radii,upHint,signet,finger=-1) {
    const rings=[];
    const directions=pts.slice(1).map((p,i)=>p.clone().sub(pts[i]).normalize());
    let up=upHint;
    const thumb=finger<0;
    for(let j=0;j<4;j++) {
      const incoming=j===0&&!thumb?V(0,0,-1):directions[Math.max(0,j-1)],outgoing=directions[Math.min(2,j)];
      const tangent=incoming.clone().add(outgoing).normalize();
      if(j===0&&thumb) rings.push([pts[0].clone().addScaledVector(incoming,-7),incoming,.98*radii[j],.84]);
      if(j>0) rings.push([pts[j].clone().addScaledVector(incoming,-.64*radii[j]),incoming,.98*radii[j],1.01]);
      rings.push([pts[j],tangent,(j===0?1.1:1.04)*radii[j],1.03]);
      if(j<3) rings.push([pts[j].clone().addScaledVector(outgoing,.66*radii[j]),outgoing,.958*radii[j],.977]);
    }
    const last=directions[2];
    for(const h of [.52,.84,.973,1]) rings.push([pts[3].clone().addScaledVector(last,h*radii[3]),last,radii[3]*Math.sqrt(1-h*h),1.09]);
    for(const row of rings) {
      const [,t]=row;
      const right=t.clone().cross(up).normalize();
      up=right.clone().cross(t).normalize();
      row.push(right,up);
    }
    skin.panel(16,rings.length-(thumb?1:0),(u,v,i,k)=>{
      if(!thumb&&i===0) {
        const j=(k*s+16)%16;
        const x=j<2?2+j:j<6?4:j<10?10-j:j<14?0:j-14;
        const y=j<2?0:j<6?j-2:j<10?4:j<14?14-j:0;
        return [web(finger*4+x,y),wash(tone,1.01)];
      }
      const [p,t,r,l,right,dorsal]=rings[i-(thumb?0:1)];
      const a=u*TAU;
      const nail=i>=rings.length-5&&i<=rings.length-2&&cos(a)>.64;
      const c=nail?mix(tone,0xffc1a0,.59):tone;
      return [p.clone().addScaledVector(right,r*sin(a)).addScaledVector(dorsal,r*.98*cos(a)),
        wash(c,l*(.98+.04*cos(a)))];
    },true,true);
    if(signet){
      const [,t,, ,right,n]=rings[1];
      const center=pts[0].clone().addScaledVector(t,19);
      const r=radii[0];
      const bands=[[-6,r*.96],[-6,r+1.3],[-5,r+2.7],[5,r+2.7],[6,r+1.3],[6,r*.96]];
      ring.panel(12,bands.length-1,(u,v,i)=>{
        const [d,w]=bands[i],a=TAU*u;
        return [center.clone().addScaledVector(t,d).addScaledVector(right,w*sin(a)).addScaledVector(n,w*cos(a)),brass];
      },true,true);
      const p=center.clone().addScaledVector(n,r+1);
      stud(ring,p,n,10,10,5,pale,8,right);
      stud(ring,p.addScaledVector(n,5),n,7,7,1.3,satin,4,right);
    }
  }
  for(let i=0;i<4;i++) {
    const f=i===0?indexCurl:curl;
    const x=[-35,-11,12,34][i], z=tips[i];
    const base=V(s*x,1,z), shape=[1,1.04,.979,.879][i];
    const pts=[base], spread=[-.19,-.038,.105,.31][i];
    const lengths=[[42,25,17],[46,29,20],[43,27,19],[36,20,16]][i];
    let theta=.05+.025*i;
    for(let joint=0;joint<3;joint++){
      theta+=f*[1.47,1.72,1.04][joint];
      const axis=V(s*blend(spread,-x*.0015,f),-sin(theta),-cos(theta)).normalize();
      pts.push(pts.at(-1).clone().addScaledVector(axis,lengths[joint]));
    }
    if(steeple>=0) {
      // Bring the pads to the median plane for the menu pose. At the
      // second extreme only the index fingers separate for a tap.
      const adjust=blend([-2.3,21.8,8.4,-23.8][i],[-2.3,18.5,13.8,-10.4][i],steeple);
      for(let j=1;j<=3;j++) pts[j].y+=adjust*[0,.36,.76,1][j];
    }
    digit(pts,[12.8,11.6,10.2,9.3].map(r=>r*shape),V(0,1,0),s===-1&&i===3,i);
  }
  const opp=(x0,y0,z0,x1,y1,z1)=>V(s*blend(x0,x1,curl),blend(y0,y1,curl),blend(z0,z1,curl));
  digit([V(-s*22,-4,-29),
    opp(-47,-9,-54,-37,-20,-49),
    opp(-72,-20,-82,-47,-44,-83),
    opp(-81,-31,-108,-23,-54,-111)],
    [20.5,18.7,14.5,12.3],V(-s,.49,0),false);
  return {skin,ring};
}

function hand(parent,s,m) {
  const pose=(f,i,t)=>fingers(s,m.skinTone,f,i,t);
  const open=pose(0,0), shapes=[pose(.5,0),pose(1,0),pose(0,.5),pose(0,1),pose(.062,0,0),pose(.062,0,1)];
  const palm=open.skin.attach(parent,m.skin,'Articulated fingers',shapes.map(sh=>sh.skin));
  const signet=s===-1 ? open.ring.attach(parent,m.jewelry,'Signet ring',[shapes[0],shapes[1],shapes[4],shapes[5]].map(sh=>sh.ring)):null;
  parent.userData.clench=(f=0,i=f,steeple=0,tap=0)=>{
    f=T.MathUtils.clamp(f,0,1);
    i=T.MathUtils.clamp(i,0,1);
    const w=palm.morphTargetInfluences;
    w[0]=1-abs(2*f-1); w[1]=Math.max(0,2*f-1);
    w[2]=1-abs(2*i-1); w[3]=Math.max(0,2*i-1);
    w[4]=steeple*(1-tap); w[5]=steeple*tap;
    if(steeple) for(let j=0;j<4;j++) w[j]*=1-steeple;
    if(signet){
      signet.morphTargetInfluences[2]=w[4];
      signet.morphTargetInfluences[3]=w[5];
      signet.morphTargetInfluences[0]=w[0];
      signet.morphTargetInfluences[1]=w[1];
    }
  };
  parent.userData.clench(.24);
}

// Tile of woven wool and a double pick of silk. Keep the texture linear,
// with white balance compensated in the cloth materials. Mipmaps flatten
// the weave into a solid colour when the camera pulls out for combat.
function twill(m) {
  const size=128, pixels=new Uint8Array(size*size*4);
  let seed=7;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const noise=(seed/4294967296-.5)*24;
    const direction=(x&16)?-1:1;
    const thread=sin((x+direction*y)*TAU/4)*9+cos(y*TAU/8)*3;
    const nap=(x&31)<16?-6:6;
    const glint=x%32<2?34:x%32===3?-18:0;
    const k=Math.max(0,Math.min(255,221+thread+nap+glint+noise));
    const i=(y*size+x)*4;
    pixels[i]=pixels[i+1]=pixels[i+2]=k;
    pixels[i+3]=255;
  }
  const tex=new T.DataTexture(pixels,size,size);
  tex.name='Worsted wool';
  tex.generateMipmaps=true;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  for(const mat of [m.fabric,m.satin]){
    mat.map=tex;
    mat.color.setScalar(1.147);
  }
  m.fabric.addEventListener('dispose',()=>tex.dispose());
}

export function build(rig,materials) {
  const finish=(base,roughness,metalness)=>{
    const mat=base.clone();
    mat.color.set(0xffffff);
    mat.vertexColors=true;
    mat.roughness=roughness;
    mat.metalness=metalness;
    return mat;
  };
  const m={
    fabric:finish(materials.plum,.68,.04),
    satin:finish(materials.plum,.34,.16),
    jewelry:finish(materials.gold,.25,.77),
    skin:finish(materials.skin,.63,.015),
    skinTone:materials.skin.color
  };
  twill(m);
  torso(rig,m);
  sleeve(rig.lShoulder,rig.lElbow,1,m);
  sleeve(rig.rShoulder,rig.rElbow,-1,m);
  hand(rig.lHand,1,m);
  hand(rig.rHand,-1,m);
  wardrobe(rig);
}
