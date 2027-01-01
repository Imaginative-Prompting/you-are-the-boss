import * as T from 'three';
import { drawEmblem } from './emblem.js';
import { contains } from '../combat/zones.js';

// Each pod is an entire department's last working computer. Local +Z faces
// the floor. The first seats to be decommissioned flank the elevator.
export const ANGLES = [-140,140,-40,40,-110,110,-70,70];
const N = ANGLES.length;
const R = 17.12;
const ink = 0x171c2d, graphite = 0x343749, glass = 0x080b16;
const brass = 0xdba85c, edge = 0xffda8c, bronze = 0x966039, bone = 0xffefd0;
const PI = Math.PI;

// Bake every rigid component with baked-in colour into one vertex buffer.
// This keeps the cost per material constant as more desks are added.
class Batch {
  constructor(moves=false) {
    this.p=[]; this.n=[]; this.c=[]; this.uv=[]; this.idx=[];
    this.piece=0; this.ids=moves?[]:null;
  }
  add(g,color,x,y,z,ry=0,rx=0,rz=0) {
    const col = new T.Color(color);
    g.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z);
    const a = g.attributes, base = this.p.length / 3;
    this.p.push(...a.position.array);
    this.n.push(...a.normal.array);
    this.uv.push(...a.uv.array);
    for(let i=0;i<a.position.count;i++) this.c.push(col.r,col.g,col.b);
    if(this.ids) for(let i=0;i<a.position.count;i++) this.ids.push(this.piece);
    const idx = g.index?.array;
    if(idx) for(const i of idx) this.idx.push(base+i);
    else for(let i=0;i<a.position.count;i++) this.idx.push(base+i);
    g.dispose();
  }
  box(c,x,y,z,w,h,d,...angles) {
    this.add(new T.BoxGeometry(w,h,d),c,x,y,z,...angles);
  }
  // Chamfered stone, timber and brass slabs, cut to order.
  slab(c,x,y,z,w,h,d,b,yaw=0) {
    const X=w/2, Z=d/2;
    const corners=[[X-b,Z],[-X+b,Z],[-X,Z-b],[-X,-Z+b],[-X+b,-Z],[X-b,-Z],[X,-Z+b],[X,Z-b]];
    const verts=[];
    for(let i=0;i<8;i++) {
      const a=corners[i], b=corners[(i+1)%8], u=corners[0];
      if(i>0 && i<7) verts.push(...u,h/2,...a,h/2,...b,h/2,...u,-h/2,...b,-h/2,...a,-h/2);
      verts.push(...a,h/2,...a,-h/2,...b,-h/2,...a,h/2,...b,-h/2,...b,h/2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(verts.length*2/3),2));
    geo.computeVertexNormals();
    this.add(geo,c,x,y,z,yaw,-PI/2);
  }
  geometry() {
    const g = new T.BufferGeometry();
    for(const [name,arr,size] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3]]) {
      g.setAttribute(name, new T.Float32BufferAttribute(arr,size));
    }
    g.setIndex(this.idx);
    if(this.ids) g.setAttribute('propId',new T.Float32BufferAttribute(this.ids,1));
    return g;
  }
}

// All 16 displays share one atlas. The third strip in each tile is for the
// employee's paper notes and keyboard. The paper stays after power loss.
function terminal(roster) {
  const canvas=document.createElement('canvas');
  canvas.width=1536; canvas.height=1024;
  const c=canvas.getContext('2d');
  const metrics=[
    ['PAY RISE','Ask about','full time'],
    ['LEADS','Circle','back!!'],
    ['REVISIONS','Make it','pop?'],
    ['UPTIME','Turn it off','and on'],
    ['LIABILITY','Read the','fine print'],
    ['OVERHEAD','Not in','budget'],
    ['MORALE','Mandatory','fun at 3'],
    ['EQUITY','Check the','exit clause']
  ];
  for(let i=0;i<N;i++) {
    const {name='Guest',job='Visitor',color='#f5ce95'}=roster?.[i] || {};
    const [metric,line1,line2]=metrics[i];
    c.save();
    c.translate((i%2)*768,Math.floor(i/2)*256);
    const grad = c.createLinearGradient(0,0,450,310);
    grad.addColorStop(0,'#364665'); grad.addColorStop(1,'#101426');
    c.fillStyle=grad; c.fillRect(0,0,512,256);
    c.fillStyle=color+'18';
    c.beginPath();
    c.moveTo(0,0);c.lineTo(267,0);c.lineTo(133,256);c.lineTo(0,256);c.fill();
    c.fillStyle='#ffe2a8'; drawEmblem(c,38,33,40);
    c.font='bold 15px sans-serif'; c.fillText('H A L C Y O N',71,38);
    c.font='bold 13px monospace'; c.fillText('PEOPLE    /    0'+(i+1),362,38);
    c.fillStyle='#8191ad'; c.fillRect(18,57,476,1);
    c.fillStyle=color;
    c.beginPath();c.arc(91,141,58,0,2*PI);c.fill();
    c.fillStyle='#18233b';
    c.font='bold 48px sans-serif'; c.textAlign='center';
    c.fillText(name.split(' ').map(part=>part[0]).join(''),91,157);
    c.textAlign='left'; c.fillStyle='#fff7ef';
    c.font='bold 52px sans-serif'; c.fillText(name,175,142,314);
    c.fillStyle=color; c.font='bold 22px sans-serif'; c.fillText(job.toUpperCase(),178,177,294);
    c.fillStyle='#76839d'; c.fillRect(18,217,476,1);
    c.fillStyle='#bdcbe3'; c.font='bold 12px monospace';
    c.fillText('EMPLOYEE SERVICES',80,239);
    c.fillText('END OF DAY',407,239);
    // Portrait monitor — a different business dashboard on every station.
    c.translate(512,0);
    c.fillStyle='#222c40'; c.fillRect(0,0,128,256);
    c.textAlign='center'; c.fillStyle=color; c.font='bold 14px sans-serif';
    c.fillText(metric,64,102,102);
    c.fillStyle='#f9f1d7'; c.font='bold 35px sans-serif';
    c.fillText(['0%','0','99+','99%','∞','0','1%','0%'][i],64,81,96);
    c.fillStyle='#687d9b';
    for(let j=0;j<5;j++) c.fillRect(13,115+j*20,102,1);
    c.beginPath();
    for(let j=0;j<11;j++) {
      const x=15+j*9.5, y=123+((i===2||i===4)?10-j:j)*5+Math.cos(i+j*3.8)*8;
      c.lineTo(x,y);
      const h=24+((j*43+i*3)%50);
      c.fillStyle='#6b8fb099'; c.fillRect(x,189-h,6,h);
    }
    c.lineTo(114,189); c.strokeStyle=color; c.lineWidth=3; c.stroke();
    c.fillStyle='#8fa3c0'; c.fillRect(13,210,98,2); c.fillRect(13,218,75,2);
    c.fillRect(13,226,44,2);
    c.fillStyle=color; c.fillRect(13,31,99,1);
    c.translate(128,0);
    c.fillStyle='#ffdf97'; c.fillRect(0,0,128,128);
    c.fillStyle='#dfb85a'; c.fillRect(0,0,128,19);
    c.font='italic bold 21px sans-serif'; c.fillStyle='#2d2940';
    c.rotate(-.05);
    c.fillText(line1,60,64,109); c.fillText(line2,60,90,109);
    c.rotate(.05);
    c.translate(0,128);
    c.scale(.25,1);
    c.fillStyle='#181823'; c.fillRect(0,0,512,128);
    for(let r=0;r<4;r++) {
      for(let j=0;j<15;j++) {
        const x=4+34*j,y=3+31*r;
        if(r===3 && j>3 && j<10) continue;
        const w=r===3&&j===3?233:29;
        c.fillStyle=j===14&&r===2?color:'#70788d'; c.fillRect(x,y,w,27);
        c.fillStyle=j===14&&r===2?color:'#363b4c'; c.fillRect(x+1,y+1,w-2,22);
        c.fillStyle='#d2d8e7'; c.fillRect(x+8,y+6,6,4);
      }
    }
    c.restore();
  }
  const map=new T.CanvasTexture(canvas);
  map.name='Workplace identity and business metrics';
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function decal(w,h,x,y,sx,sy) {
  const plane=new T.PlaneGeometry(w,h);
  const attr=plane.attributes.uv;
  for(let i=0;i<4;i++) attr.setXY(i,
    (x+2+attr.getX(i)*(sx-4))/1536,
    1-(y+2+(1-attr.getY(i))*(sy-4))/1024);
  return plane;
}

function displayMaterial(map,lit) {
  const m=lit?new T.MeshBasicMaterial({map}):new T.MeshStandardMaterial({map,roughness:.73});
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 tile; varying float blackout; varying vec2 fractureUV;\n'+shader.vertexShader
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      vMapUv+=tile.xy;
      blackout=tile.z;
      fractureUV=tile.w>.5?vec2((uv.x-1./3.)*12.,(uv.y-.75)*4.):vec2(-1.);`);
    if(!lit)return;
    // The monitor collapses to a horizontal line, then blinks out.
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      float centerY=position.x<.54?1.355:1.299;
      transformed.y=mix(position.y,centerY,.985*smoothstep(.08,.82,blackout));`);
    shader.fragmentShader='varying float blackout; varying vec2 fractureUV;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',
        `#include <map_fragment>
        if(fractureUV.x>0.){
          vec2 d=fractureUV-vec2(.77,.26);
          float r=length(d);
          float spoke=atan(d.x,d.y)*4.+sin(r*64.)*.13;
          float chips=1.-smoothstep(.002,.011,abs(r*sin(spoke)));
          float leak=1.-smoothstep(.04,.14,r+.018*sin(spoke*3.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.003),leak);
          diffuseColor.rgb+=chips*max(0.,.52-.83*r)*vec3(.6,.76,1.);
        }
        diffuseColor.rgb+=vec3(1.5,1.25,.75)*smoothstep(.14,.94,blackout);`);
  };
  return m;
}

// One sheet combines the leather blotter, desk finish and hatch. Baked soft
// occlusion under the small objects keeps them grounded without shadow passes.
function surfaces() {
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=1024;
  const c=canvas.getContext('2d');
  c.fillStyle='#fff';
  c.fillRect(0,0,1024,1024);
  let seed=2002;
  const random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  function lines(count,height,color,maxLength) {
    c.fillStyle=color;
    for(let i=0;i<count;i++) c.fillRect(1024*random(),height*random(),maxLength*(.2+.8*random()),1);
  }
  function rect(cx,cy,w,h,b) {
    c.beginPath();
    const x=cx-w/2,y=cy-h/2;
    c.moveTo(x+b,y); c.lineTo(x+w-b,y); c.lineTo(x+w,y+b);
    c.lineTo(x+w,y+h-b); c.lineTo(x+w-b,y+h); c.lineTo(x+b,y+h);
    c.lineTo(x,y+h-b); c.lineTo(x,y+b); c.closePath();
  }
  const wood=c.createLinearGradient(0,0,0,370);
  wood.addColorStop(0,'#3c3541');
  wood.addColorStop(.34,'#67515a');
  wood.addColorStop(1,'#433241');
  c.fillStyle=wood;
  c.fillRect(0,0,1024,384);
  lines(1750,382,'#1e112414',170);
  lines(900,382,'#d4986120',86);
  for(const gap of [12,16]) {
    c.strokeStyle='#c38a51'; c.lineWidth=1;
    rect(512,192,1024-gap*2,384-gap*2,50-gap*.6); c.stroke();
  }
  function shadow(x,z,w,h,spread,density=.9,color='13,10,27') {
    c.save();
    c.translate(512+x*317,(z+.845)*340);
    c.scale(w*160+spread,h*170+spread);
    const s=c.createRadialGradient(0,0,0,0,0,1);
    s.addColorStop(0,'rgba('+color+','+density+')');
    s.addColorStop(.54,'rgba('+color+','+density*.78+')');
    s.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=s; c.fillRect(-1,-1,2,2);
    c.restore();
  }
  function pad(inset,fill) {
    rect(512,219,568-inset*2,265-inset*2,25-.6*inset);
    if(fill) c.fill(); else c.stroke();
  }
  c.save(); pad(0,false); c.clip();
  const leather=c.createLinearGradient(0,90,0,350);
  leather.addColorStop(0,'#171528'); leather.addColorStop(.5,'#303040'); leather.addColorStop(1,'#252030');
  c.fillStyle=leather; pad(0,true);
  lines(900,370,'#fff9e911',5);
  c.strokeStyle='#aa835b'; c.lineWidth=1.4; pad(6);
  c.strokeStyle='#875f48'; c.setLineDash([3,3]); pad(10); c.setLineDash([]);
  c.fillStyle='#ba925f'; drawEmblem(c,729,275,64);
  c.restore();
  shadow(-1.2,-.35,.62,.63,33,.36,'255,182,94');
  shadow(-1.14,-.318,.473,.56,21);
  shadow(-1.373,-.607,.252,.198,9);
  shadow(1.19,-.133,.16,.16,14);
  shadow(1.19,-.13,.125,.125,4);
  shadow(-.135,.04,.64,.185,16);
  shadow(.345,.04,.089,.14,10);
  shadow(-.18,-.39,1.25,.33,62,.58);
  shadow(.78,-.34,.4,.25,37,.58);
  shadow(-.13,-.54,.345,.235,22);
  shadow(.78,-.44,.34,.24,15);
  c.strokeStyle='#36171794'; c.lineWidth=1.8;
  c.beginPath();c.arc(934,195,19,.23,5.22);c.stroke();

  c.save(); c.translate(0,384);
  const plate=c.createLinearGradient(0,60,1024,380);
  plate.addColorStop(0,'#2c2a37'); plate.addColorStop(.4,'#403745'); plate.addColorStop(1,'#171826');
  c.fillStyle=plate; c.fillRect(0,0,1024,608);
  lines(1700,603,'#d7be9a11',132);
  for(const gap of [19,26,32]) {
    rect(512,304,1024-gap*2,608-gap*2,85-gap*.55);
    c.strokeStyle='#886a4b'; c.lineWidth=2; c.stroke();
  }
  for(let side of [-1,1]) {
    c.save();c.translate(512,304); c.scale(side,1);
    c.strokeStyle='#765747';c.lineWidth=3;
    for(let i=0;i<3;i++) {
      c.beginPath();c.moveTo(67,167+i*14);c.lineTo(261+i*14,167+i*14);c.lineTo(415+i*14,13+i*14);
      c.lineTo(415+i*14,-13-i*14);c.lineTo(261+i*14,-167-i*14);c.lineTo(67,-167-i*14);c.stroke();
    }
    c.fillStyle='#110f1c';
    for(const y of [-222,222]) {
      for(const x of [110,344]) {
        c.fillRect(x-34,y-7,68,14);
        c.fillStyle='#846641';c.fillRect(x-33,y+4,66,2);c.fillStyle='#110f1c';
      }
    }
    c.restore();
  }
  c.fillStyle='#96704e'; drawEmblem(c,512,289,265);
  c.fillStyle='#100e1c';c.fillRect(509,0,6,608);
  c.fillStyle='#967a56';c.fillRect(515,0,2,608);
  c.restore();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.name='Lacquer, leather, retractable floor';
  map.anisotropy=4;
  return map;
}

function finish(batch,hatch) {
  const {p,n,uv,c}=batch;
  for(let i=0;i<p.length/3;i++) {
    const x=p[i*3],y=p[i*3+1],z=p[i*3+2];
    uv[2*i]=.5; uv[2*i+1]=.013;
    if(n[i*3+1]<.98) continue;
    if(hatch && Math.abs(y-.038)<.001) {
      uv[2*i]=x/3.37+.5;uv[2*i+1]=1-(384+(z+1.04)*608/2.08)/1024;
    } else if(!hatch && (Math.abs(y-.864)<.001 || Math.abs(y-.8715)<.001)) {
      uv[2*i]=x/3.23+.5;uv[2*i+1]=1-(z+.845)*384/1.13/1024;
    } else continue;
    c[3*i]=c[3*i+1]=c[3*i+2]=1;
  }
}

// The platform below a desk has two book-matched leaves. Pull their texture
// under the frame, exposing a dark shaft with lit runners during the drop.
function retractingPlatform(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float aperture; varying float shutter;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nshutter=aperture;');
    shader.fragmentShader='varying float shutter;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
      float shaft=0.;
      float runner=0.;
      vec2 hatchUv=vMapUv;
      if(shutter>0. && vMapUv.y>.02){
        float d=abs(vMapUv.x-.5)-shutter*.5;
        hatchUv.x=.5+sign(vMapUv.x-.5)*max(d,0.);
        shaft=1.-step(0.,d);
        runner=(1.-smoothstep(.002,.009,abs(d)))*.58;
        runner+=shaft*(.8+.2*cos(70.*vMapUv.x))*
          (1.-smoothstep(.002,.007,abs(abs(vMapUv.y-.328)-.235)));
      }
      diffuseColor*=texture2D(map,hatchUv);`)
      .replace('#include <opaque_fragment>',`
      outgoingLight=mix(outgoingLight,vec3(.004,.003,.009),shaft)+runner*vec3(1.,.52,.14);
      #include <opaque_fragment>`);
  };
  return material;
}

// The cup pivots over its bottom edge then rolls onto the rim. Each book
// receives the impulse from the one beneath it. All pieces stay in two draws.
function looseProps(material) {
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float propId; attribute vec4 impact;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float angle=1.57*impact.w+.25*impact.y;
      mat2 tip=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
      if(propId==1.) objectNormal.xy=tip*objectNormal.xy;`)
      .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(propId==1.){
        vec2 pivot=vec2(1.106,.865);
        transformed.xy=pivot+tip*(position.xy-pivot);
        transformed.y+=.081*impact.x;
        transformed.z+=.07*impact.w;
      }else if(propId==6.){
        vec2 source=vec2(.93,-.063);
        transformed.xz=mix(source,position.xz,smoothstep(.68,1.,impact.w));
      }else if(propId>1.){
        float layer=propId-1.;
        transformed.y+=impact.x*(.018+.04*layer);
        transformed.x+=.03*layer*impact.y;
        transformed.z+=.028*layer*impact.z;
      }`);
  };
  return material;
}

function furniture() {
  const tray=new Batch(), body=new Batch(), trim=new Batch(), equipment=new Batch(true);
  const gold=new Batch(true), lcd=new Batch(), light=new Batch(), paper=new Batch();
  tray.slab(brass,0,.009,0,3.6,.012,2.31,.33);
  tray.slab(ink,0,.017,0,3.54,.012,2.25,.31);
  tray.slab(bronze,0,.025,0,3.39,.011,2.10,.29);
  tray.slab(glass,0,.032,0,3.37,.012,2.08,.28);

  // Pedestals with inset drawers, floating slab, three gilded ribs per wing.
  for(const side of [-1,1]) {
    const x=side*1.15;
    body.slab(glass,x,.116,-.28,.60,.15,.82,.06);
    trim.slab(brass,x,.192,-.28,.64,.035,.86,.07);
    body.slab(ink,x,.464,-.28,.64,.51,.86,.07);
    for(const y of [.335,.58]) {
      body.box(graphite,x,y,.156,.46,.218,.03);
      trim.box(brass,x,y+.043,.185,.23,.021,.027);
    }
    for(const off of [-1,0,1]) trim.box(bronze,x+side*.325,.45,-.28+off*.128,.022,.49,.028);
  }
  body.box(ink,0,.485,-.696,1.77,.45,.07);
  body.slab(ink,0,.733,-.28,3.10,.114,1.025,.15);
  trim.slab(edge,0,.79,-.28,3.245,.038,1.145,.18);
  body.slab(graphite,0,.832,-.28,3.23,.064,1.13,.18);
  body.slab(glass,0,.867,-.20,1.79,.009,.78,.09);
  light.box(0xffbd72,0,.693,.234,2.79,.013,.012);
  // Suspended display arms, broad main display, rotated portrait display.
  const screens=[[-.13,1.355,-.54,1.27,.635,0],[.781,1.299,-.44,.39,.73,-.39]];
  for(const [x,y,z,w,h,yaw] of screens) {
    gold.slab(brass,x,.889,z,.31,.027,.225,.032,yaw);
    equipment.box(ink,x,1.11,z-.057,.075,.45,.074,yaw);
    gold.box(brass,x,y,z,w+.048,h+.048,.043,yaw);
    const panel = (batch,c,dist,pw,ph,d) => batch.box(c,x+Math.sin(yaw)*dist,y,z+Math.cos(yaw)*dist,pw,ph,d,yaw);
    panel(equipment,glass,.012,w+.03,h+.03,.066);
    const screen=h>w?decal(w,h,512,0,128,256):decal(w,h,0,0,512,256);
    lcd.add(screen,0xffffff,x+Math.sin(yaw)*.047,y,z+Math.cos(yaw)*.047,yaw);
    panel(equipment,ink,-.038,w*.67,h*.76,.04);
    panel(gold,bronze,-.062,.18,.025,.013);
  }
  // Personal effects.
  equipment.box(0xb7b9bf,-.135,.894,.027,.644,.043,.215,.04);
  paper.add(decal(.616,.19,640,128,128,128),0xffffff,-.135,.917,.027,.04,-PI/2);
  paper.add(decal(.183,.183,640,0,128,128),0xffffff,-.719,1.033,-.475,0,-.126,.093);
  equipment.add(new T.SphereGeometry(1,10,4,0,PI*2,0,PI/2).scale(.052,.055,.073),bone,.345,.88,.032,-.11);
  equipment.add(new T.CylinderGeometry(.044,.044,.018,9).scale(1,1,1.47),ink,.345,.881,.032,-.11);
  equipment.box(glass,.348,.933,.005,.012,.008,.028,-.11);
  equipment.box(glass,-.135,.899,.134,.19,.004,.003,.04);
  for(let i=0;i<4;i++) {
    equipment.piece=i+2;
    const y=.891+i*.045;
    equipment.box(i%2?0x673950:ink,-1.14,y,-.36,.38,.044,.515,.13*i);
    equipment.box(bone,-1.14,y+.002,-.345,.368,.031,.511,.13*i);
  }
  equipment.piece=gold.piece=1;
  const profile=[[.061,0],[.069,.013],[.081,.176],[.079,.182],[.073,.18],[.07,.144]];
  const cup=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),16);
  equipment.add(cup,ink,1.187,.865,-.133);
  gold.add(new T.CylinderGeometry(.082,.082,.014,16,1,true),brass,1.187,1.038,-.133);
  equipment.add(new T.CircleGeometry(.073,16),0x1d0b0b,1.187,1.024,-.133,0,-PI/2);
  gold.add(new T.TorusGeometry(.048,.011,4,9),brass,1.265,.979,-.133);
  equipment.piece=6;
  for(const [x,z,w,h] of [[.83,-.062,.174,.10],[.71,.026,.086,.067],[.609,.112,.017,.014],[.642,.093,.025,.018]]) {
    equipment.add(new T.CircleGeometry(1,12).scale(w,h,1),0x260e0c,x,.874,z,.17,-PI/2);
  }
  equipment.piece=gold.piece=0;
  // Cantilevered desk light.
  equipment.slab(ink,-1.382,.884,-.61,.237,.035,.20,.032);
  gold.box(edge,-1.32,1.19,-.61,.029,.629,.026,0,0,-.22);
  gold.box(brass,-1.129,1.497,-.61,.466,.061,.116);
  light.box(0xffe7af,-1.129,1.46,-.601,.45,.04,.105);

  // A low empty swivel chair, angled away from a hastily abandoned desk.
  for(let i=0;i<5;i++) {
    const a=i*PI*.4;
    trim.box(brass,-.11+.129*Math.sin(a),.143,.65+.129*Math.cos(a),.044,.038,.29,a);
    body.box(ink,-.11+.25*Math.sin(a),.092,.65+.25*Math.cos(a),.064,.091,.069,a);
  }
  trim.add(new T.CylinderGeometry(.034,.055,.30,8),edge,-.11,.283,.65);
  body.slab(0x402738,-.11,.474,.65,.57,.114,.54,.08,-.47);
  trim.box(brass,-.235,.706,.9,.467,.578,.082,-.47,.1);
  body.box(0x462942,-.235,.718,.891,.451,.537,.121,-.47,.1);
  body.box(0x381f35,-.252,.717,.938,.376,.418,.049,-.47,.1);
  for(const i of [-1,0,1]) trim.box(brass,-.269+.033*i,.727,.974+.017*i,.012,.278-.075*Math.abs(i),.015,-.47,.1);
  for(const i of [-1,1]) {
    trim.box(brass,-.11+.265*i,.543,.649+.135*i,.03,.187,.031,-.47);
    body.box(0x452938,-.11+.265*i,.645,.649+.135*i,.076,.052,.369,-.47);
  }
  finish(tray,true); finish(body,false);
  return {tray,body,trim,equipment,gold,lcd,light,paper};
}

const smooth = t => {t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t);};
export default function build(ctx) {
  const root=new T.Group();
  root.name='Employee workstations';
  ctx.scene.add(root);
  const meshList=[];
  function batch(name,b,material) {
    const mesh=new T.InstancedMesh(b.geometry(),material,N);
    mesh.name='Workstations • '+name;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    meshList.push(mesh);
    root.add(mesh);
    return mesh;
  }
  const solids = (metalness,roughness)=>new T.MeshStandardMaterial({metalness,roughness,vertexColors:true});
  const metal=solids(.76,.29), wood=solids(.18,.43), map=terminal(ctx.state?.roster);
  const {tray,body,trim,equipment,gold,lcd,light,paper}=furniture();
  const sheet=surfaces();
  function surface(metalness,roughness) {
    const m=solids(metalness,roughness);
    m.map=m.aoMap=sheet;
    m.aoMapIntensity=.77;
    return m;
  }
  const hatch=batch('Recessed hatches',tray,retractingPlatform(surface(.41,.53)));
  const aperture=new T.InstancedBufferAttribute(new Float32Array(N),1);
  hatch.geometry.setAttribute('aperture',aperture);
  const structure=[batch('Cabinets',body,surface(.19,.51)),batch('Gold leaf',trim,metal)];
  const desktop=[batch('Equipment',equipment,looseProps(wood)),batch('Display trim',gold,looseProps(metal.clone()))];
  const impulse=new T.InstancedBufferAttribute(new Float32Array(N*4),4);
  for(const mesh of desktop) mesh.geometry.setAttribute('impact',impulse);
  const panels=batch('Identity and metrics',lcd,displayMaterial(map,true));
  const decals=batch('Paper and keys',paper,displayMaterial(map,false));
  desktop.push(decals);
  const tile=new T.InstancedBufferAttribute(new Float32Array(N*4),4);
  panels.geometry.setAttribute('tile',tile);
  decals.geometry.setAttribute('tile',tile);
  const lamps=batch('Desk lights',light,new T.MeshBasicMaterial({vertexColors:true,color:new T.Color().setScalar(2.3)}));
  const stations=ANGLES.map((deg,i)=>{
    const a=deg*PI/180;
    return {i,x:R*Math.sin(a),z:R*Math.cos(a),a:a+PI,shake:0,hits:0,spill:0};
  });
  const m=new T.Matrix4(), zero=new T.Matrix4().makeScale(0,0,0);
  function update(state,dt=0) {
    const camera=ctx.camera?.position;
    const cameraR=camera?Math.hypot(camera.x,camera.z):0;
    const scale=cameraR>17?17/cameraR:1;
    const clearance=4.1+Math.min(6,Math.max(0,cameraR-17))*.45;
    const gone=state.mode==='win' ? N : (state.index||0);
    let live=0;
    for(const s of stations) {
      const victory=state.mode==='victory' && s.i===gone;
      const blocked=!victory && camera && camera.y<8.2 && cameraR>15.45 && Math.hypot(s.x-camera.x*scale,s.z-camera.z*scale)<clearance;
      const sink=s.i<gone ? 1 : victory ? smooth((state.modeTime-1.96)/.51) : 0;
      const open=victory?smooth((state.modeTime-1.825)/.20)*(1-smooth((state.modeTime-2.425)/.13)):0;
      if(aperture.getX(s.i)!==open) {aperture.setX(s.i,open);aperture.needsUpdate=true;}
      m.makeRotationY(s.a).setPosition(s.x,0,s.z);
      hatch.setMatrixAt(s.i,blocked ? zero : m);
      s.shake=Math.max(0,s.shake-dt);
      if(s.hits>0) s.spill=Math.min(1,s.spill+dt*2.35);
      // Compact the surviving workstations. The final shot costs one draw,
      // even though it contains all eight floor plates.
      if(blocked || sink>=1) continue;
      const slot=live++;
      const y=-1.8*sink;
      m.setPosition(s.x,y,s.z);
      for(const mesh of structure) mesh.setMatrixAt(slot,m);
      const wave=s.shake*Math.sin(s.shake*16.53)*(state.reduceFX?.28:1);
      const jump=1.6*Math.abs(wave);
      if(s.shake>0) m.setPosition(s.x,y+jump*.026,s.z);
      impulse.setXYZW(slot,jump,wave,Math.min(1,.5*s.hits)*smooth(s.spill),smooth(s.spill));
      for(const mesh of desktop) mesh.setMatrixAt(slot,m);
      const blackout=victory?Math.max(0,Math.min(1,(state.modeTime-1.76)/.16)):0;
      const cracked=s.hits>1?1:0;
      tile.setXYZW(slot,(s.i%2)*.5,-Math.floor(s.i/2)*.25,blackout,cracked);
      // One brief brownout per impact. Leave the displays steady in reduced FX.
      const off=(victory && state.modeTime>1.92) || (!state.reduceFX && s.shake>.38 && s.shake<.525);
      lamps.setMatrixAt(slot,off?zero:m);
      panels.setMatrixAt(slot,off?zero:m);
    }
    for(const mesh of meshList) {
      if(mesh!==hatch) mesh.count=live;
      mesh.instanceMatrix.needsUpdate=true;
    }
    impulse.needsUpdate=tile.needsUpdate=true;
  }
  const offStrike=ctx.on?.('strike',({x,z,zones=[],phase})=>{
    for(const s of stations) {
      if(s.i<(ctx.state?.index||0)||s.shake>.12) continue;
      if(zones.some(zone=>contains(zone,s.x,s.z,2.7)) ||
        Math.hypot(s.x-x,s.z-z)<(phase===2?5:4)) {
        s.shake=.57;
        s.hits++;
        ctx.emit?.('deskHit',{x:s.x,z:s.z,index:s.i,phase});
      }
    }
  });
  // Keep combat damage across duels. Restart and training reset the room.
  const offDuel=ctx.on?.('duel',({index,practice})=>{
    for(const s of stations) {
      s.shake=0;
      if(!index||practice) s.hits=s.spill=0;
    }
  });
  const offPhase=ctx.on?.('phase',({phase})=>{
    if(phase!==2)return;
    for(const s of stations) {
      if(s.i<(ctx.state?.index||0)) continue;
      s.shake=.77;
      ctx.emit?.('deskHit',{x:s.x,z:s.z,index:s.i,phase,transform:true});
    }
  });
  update(ctx.state||{},0);
  return {update,dispose(){
    offStrike?.();offPhase?.();offDuel?.();
    root.removeFromParent();
    for(const m of meshList) {m.geometry.dispose();m.dispose();}
    for(const material of new Set(meshList.map(m=>m.material))) material.dispose();
    map.dispose();sheet.dispose();
  }};
}
