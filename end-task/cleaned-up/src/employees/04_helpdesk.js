// GAG: DALE TONE (say it: dial tone), Tier One support. Everything is a support call. He heals by turning HIMSELF off and on again,
// far too early and right in your face. The receiver on its coiled cord is his flail; he hooks it to your chair ("Stay on the line"),
// and if you SPIN while you're on the line you wind the cord up and reel him in. When he wins: "Problem found. It was between the keyboard and the chair."
import * as THREE from 'three';
// two clips only he has: he powers DOWN (slumps, arms dead) and boots with a jerk; and the heave on the cord
import('../emp/anim.js').then(({CLIPS})=>{ if(!CLIPS)return;
  CLIPS.reboot={len:1.35,keys:[[0,null],[.13,{hip:[0,-.12,-.03],spine:[34,0,0],head:[38,0,0],look:0,R:[-.08,-.98,.1],L:[.08,-.98,.1],Rw:[0,-1,.15],Lw:[0,-1,.15]},'in'],[.72,{hip:[0,-.15,-.03],spine:[38,0,4],head:[42,0,0]},'io'],[.92,{hip:[0,.03,0],spine:[-12,0,0],head:[-20,0,0],look:.2,R:[-.6,-.6,.25],L:[.6,-.6,.25],Rw:[-.3,.5,.8]},'back'],[1.1,{spine:[4,0,0],head:[0,0,0],look:1},'io'],[1.35,null,'io']]};
  CLIPS.pull={len:.55,keys:[[0,null],[.12,{hip:[0,-.12,.06],spine:[16,0,0],R:[.1,-.05,.92],L:[-.05,-.12,.86],Rw:[0,.3,.95]},'out'],[.4,{hip:[0,-.24,-.24],spine:[-24,0,0],head:[8,0,0],R:[-.15,-.35,.2],L:[.15,-.35,.2],fL:[.15,0,.36],fR:[-.17,0,-.3]},'io'],[.55,null,'io']]};
}).catch(()=>{});

/* ------------------------------------------------ materials + small builders (made once) */
let MATS=null;
function mats(){ if(MATS)return MATS;
  const M=(c,r=.55,m=0,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
  MATS={
    beige:M('#d8cba6',.48), beige2:M('#b9ab86',.6), dark:M('#23241f',.5), key:M('#efe8d2',.4), rubber:M('#191a1b',.8),
    cord:M('#cfc19a',.42), cable:M('#2f7fff',.4), cable2:M('#ff9a2e',.45), strap:M('#2b2620',.85), steel:M('#a9b0b6',.28,.95),
    red:M('#c0281e',.4), note:M('#ffe768',.85), lcd:M('#0b1a0e',.3,0,{emissive:'#5dff8d',emissiveIntensity:.9}),
    glassEdge:M('#0c0f0d',.15,.2)
  };
  return MATS; }
function rbox(w,h,d,r,mat){ // rounded box without an addon: extruded rounded rectangle
  const s=new THREE.Shape(),x=-w/2,y=-h/2; r=Math.min(r,w/2-.001,h/2-.001);
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const b=Math.min(r*.6,d*.2),g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:4});
  g.translate(0,0,-(d-2*b)/2);const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m;}
const at=(m,x,y,z,rx=0,ry=0,rz=0)=>{m.position.set(x,y,z);m.rotation.set(rx,ry,rz);return m;};
const cyl=(r1,r2,h,mat,seg=14)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat);m.castShadow=true;return m;};

// everything static in a group becomes ONE mesh with vertex colours (draw calls: 9 for the whole man's gear)
let BAKED=null;
function bake(g,keep=[]){ BAKED=BAKED||new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.02}); g.updateMatrixWorld(true);
  const inv=g.matrixWorld.clone().invert(),P=[],N=[],C=[],M=new THREE.Matrix4(),I=new THREE.Matrix4(),V=new THREE.Vector3(),NM=new THREE.Matrix3(),dead=[];
  g.traverse(o=>{ if(!o.isMesh||keep.includes(o))return;dead.push(o);const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=geo.attributes.position,n=geo.attributes.normal,c=o.material.color;
    for(let k=0,cnt=o.isInstancedMesh?o.count:1;k<cnt;k++){M.copy(inv).multiply(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(k,I);M.multiply(I);}NM.getNormalMatrix(M);
      for(let i=0;i<p.count;i++){V.fromBufferAttribute(p,i).applyMatrix4(M);P.push(V.x,V.y,V.z);V.fromBufferAttribute(n,i).applyMatrix3(NM).normalize();N.push(V.x,V.y,V.z);C.push(c.r,c.g,c.b);}}});
  for(const o of dead)o.parent.remove(o);
  const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));b.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  const m=new THREE.Mesh(b,BAKED);m.castShadow=true;m.receiveShadow=true;g.add(m);return g; }

/* ------------------------------------------------ the receiver: oversized, it's a flail head */
function buildHandset(){ const m=mats(),g=new THREE.Group();
  const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.25,.02),new THREE.Vector3(0,-.17,-.055),new THREE.Vector3(0,0,-.085),new THREE.Vector3(0,.17,-.055),new THREE.Vector3(0,.25,.02)]);
  const body=new THREE.Mesh(new THREE.TubeGeometry(curve,18,.048,10),m.beige);body.scale.set(1.25,1,1);body.castShadow=true;g.add(body);
  for(const s of[-1,1]){ const c=at(cyl(.098,.082,.085,m.beige,20),0,s*.235,.045,Math.PI/2+s*.28,0,0);g.add(c);
    const f=at(cyl(.078,.078,.012,m.dark,20),0,s*.24+s*.012,.09,Math.PI/2+s*.28,0,0);g.add(f);}
  g.add(at(cyl(.02,.026,.07,m.rubber,8),0,-.33,.02));
  return bake(g); }

/* ------------------------------------------------ the phone itself: buckler on the left forearm. Face = +Y, long axis = Z */
function buildBase(){ const m=mats(),g=new THREE.Group(); const w=.30,l=.40;
  const s=new THREE.Shape();s.moveTo(-l/2,0);s.lineTo(l/2,0);s.lineTo(l/2,.045);s.lineTo(-l/2+.05,.115);s.quadraticCurveTo(-l/2,.12,-l/2,.07);s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:w-.03,bevelEnabled:true,bevelThickness:.015,bevelSize:.012,bevelSegments:2});geo.translate(0,0,-(w-.03)/2);
  const body=new THREE.Mesh(geo,m.beige);body.rotation.y=-Math.PI/2;body.castShadow=true;g.add(body);
  const keys=new THREE.InstancedMesh(new THREE.BoxGeometry(.038,.018,.03),m.key,12),o=new THREE.Object3D();let i=0;
  const slope=Math.atan2(.07,.35);
  for(let r=0;r<4;r++)for(let c=0;c<3;c++){const z=.13-r*.046;o.position.set(.035+(c-1)*.052,.052+(.2-z)*.2+.012,z);o.rotation.set(slope,0,0);o.updateMatrix();keys.setMatrixAt(i++,o.matrix);}
  g.add(keys);
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(.15,.012,.045),m.lcd),.035,.106,-.075,slope));
  for(const s of[-1,1])g.add(at(rbox(.085,.05,.06,.015,m.beige2),-.095,.115-s*.018,s*.135,slope));
  const led=new THREE.Mesh(new THREE.SphereGeometry(.017,10,8),new THREE.MeshStandardMaterial({color:'#300',emissive:'#ff2a18',emissiveIntensity:2}));led.position.set(.115,.125,-.14);g.add(led);
  const note=at(new THREE.Mesh(new THREE.PlaneGeometry(.085,.085),m.note),.09,.062,.155,-Math.PI/2+slope,0,.2);g.add(note);
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(.075,.014,6,18),m.strap),0,-.05,-.06));g.add(at(new THREE.Mesh(new THREE.TorusGeometry(.075,.014,6,18),m.strap),0,-.05,.08));
  bake(g,[led]); g.userData.led=led; return g; }

/* ------------------------------------------------ CRT on the back = his status, readable whenever he runs away from you */
function buildCRT(){ const m=mats(),g=new THREE.Group();
  const cv=document.createElement('canvas');cv.width=256;cv.height=192;const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  g.add(at(rbox(.56,.47,.17,.035,m.beige),0,0,-.20));
  const hood=rbox(.44,.37,.26,.05,m.beige2);g.add(at(hood,0,-.005,-.03));
  for(let i=0;i<5;i++)g.add(at(new THREE.Mesh(new THREE.BoxGeometry(.3,.008,.02),m.dark),0,.188,-.10+i*.03));
  const bez=rbox(.47,.37,.03,.03,m.dark);g.add(at(bez,0,.02,-.285));
  const sg=new THREE.PlaneGeometry(.415,.315,10,8),p=sg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)/.2075,y=p.getY(i)/.1575;p.setZ(i,.022*(1-x*x*.6)*(1-y*y*.6));}sg.computeVertexNormals();
  const smat=new THREE.MeshStandardMaterial({color:'#020503',roughness:.12,metalness:0,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:1.35});
  const scr=at(new THREE.Mesh(sg,smat),0,.02,-.303,0,Math.PI,0);g.add(scr);
  for(let i=0;i<3;i++)g.add(at(cyl(.011,.011,.02,i?m.dark:m.red,8),.13+i*.045,-.198,-.29,Math.PI/2));
  for(const s of[-1,1]){const st=new THREE.Mesh(new THREE.TorusGeometry(.17,.022,6,16,Math.PI*1.15),m.strap);st.scale.set(1,1.15,.55);g.add(at(st,s*.15,.0,.17,0,Math.PI/2,Math.PI*.92));}
  const knot=new THREE.Mesh(new THREE.TorusGeometry(.085,.016,6,20),m.cable);g.add(at(knot,-.27,-.12,-.08,0,Math.PI/2,0));
  bake(g,[scr]); g.userData={cv,tex,smat,state:'',prog:-1}; return g; }
const FONT='"Lucida Console","Courier New",monospace';
function crt(g,state,prog=0){ if(!g)return; const u=g.userData,pq=Math.round(prog*14); if(u.state===state&&u.prog===pq)return; u.state=state;u.prog=pq;
  const c=u.cv.getContext('2d'),W=256,H=192; const T=(t,x,y,s,col,al='center')=>{c.font='bold '+s+'px '+FONT;c.textAlign=al;c.fillStyle=col;c.fillText(t,x,y);};
  c.fillStyle='#04120a';c.fillRect(0,0,W,H);
  if(state==='fight'){T('TIER 1',128,62,44,'#6dffa0');T('> ONLINE_',128,112,30,'#3fd677');T('NOW SERVING: YOU',128,158,21,'#2fa35a');}
  else if(state==='hold'){c.fillStyle='#2a1c00';c.fillRect(0,0,W,H);T('PLEASE',128,82,56,'#ffc23a');T('HOLD',128,142,62,'#ffc23a');}
  else if(state==='off'){c.fillStyle='#000';c.fillRect(0,0,W,H);c.fillStyle='#c8ffe0';c.fillRect(98,94,60,3);}
  else if(state==='boot'){T('RESTARTING',128,70,34,'#eafff2');c.strokeStyle='#eafff2';c.lineWidth=4;c.strokeRect(28,96,200,34);c.fillStyle='#6dffa0';for(let i=0;i<pq;i++)c.fillRect(34+i*13.6,102,10.5,22);T('DO NOT UNPLUG',128,166,20,'#7fbf98');}
  else if(state==='line'){c.fillStyle='#1c0303';c.fillRect(0,0,W,H);T('ON THE',128,82,50,'#ff6a4a');T('LINE',128,144,64,'#ff6a4a');}
  else if(state==='panic'){c.fillStyle='#250404';c.fillRect(0,0,W,H);T('!!!',128,96,84,'#ff4b38');T('NO RESTARTS LEFT',128,152,21,'#ff8a70');}
  else if(state==='crash'){c.fillStyle='#0a32c8';c.fillRect(0,0,W,H);T(':-/',128,92,64,'#fff');T('RESTART FAILED',128,142,24,'#fff');}
  else if(state==='dead'){c.fillStyle='#0a32c8';c.fillRect(0,0,W,H);T('TICKET',128,84,46,'#fff');T('CLOSED',128,136,46,'#fff');}
  c.fillStyle='rgba(0,0,0,.22)';for(let y=0;y<H;y+=4)c.fillRect(0,y,W,1.5); u.tex.needsUpdate=true; }

/* ------------------------------------------------ the coiled cord: one tube with real coils, rebuilt from 12 path points */
const SEG=300,RAD=4,COILS=62;
class Cord{
  constructor(){ const n=(SEG+1)*RAD; this.pos=new Float32Array(n*3);this.nor=new Float32Array(n*3);const idx=[];
    for(let i=0;i<SEG;i++)for(let j=0;j<RAD;j++){const a=i*RAD+j,b=i*RAD+(j+1)%RAD,c=a+RAD,d=b+RAD;idx.push(a,c,b,b,c,d);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('normal',new THREE.BufferAttribute(this.nor,3).setUsage(THREE.DynamicDrawUsage));g.setIndex(idx);
    this.mesh=new THREE.Mesh(g,mats().cord);this.mesh.frustumCulled=false;this.mesh.castShadow=true;
    this.P=Array.from({length:12},()=>new THREE.Vector3());this.L=Array.from({length:12},()=>new THREE.Vector3());this.lag=Array.from({length:12},()=>new THREE.Vector3());this.first=true;this.inv=new THREE.Matrix4(); }
  // a = phone, h = hand, e = receiver (world). slack part a..h = P0..P4, whip part h..e = P4..P11
  update(root,a,h,e,dt,sag=.5,taut=0){ const P=this.P,k=Math.min(1,dt*(taut?26:11));
    for(let i=0;i<12;i++){ let x,y,z; if(i<=4){const t=i/4;x=a.x+(h.x-a.x)*t;z=a.z+(h.z-a.z)*t;y=a.y+(h.y-a.y)*t-sag*4*t*(1-t);}
      else{const t=(i-4)/7;x=h.x+(e.x-h.x)*t;z=h.z+(e.z-h.z)*t;y=h.y+(e.y-h.y)*t-(taut?.05:.16)*4*t*(1-t);}
      const l=this.lag[i]; if(this.first||i===0||i===4||i===11)l.set(x,y,z);else{l.x+=(x-l.x)*k;l.y+=(y-l.y)*k;l.z+=(z-l.z)*k;} if(l.y<.03)l.y=.03; P[i].copy(l);}
    this.first=false; this.inv.copy(root.matrixWorld).invert(); for(let i=0;i<12;i++)this.L[i].copy(P[i]).applyMatrix4(this.inv);
    const L=this.L,pos=this.pos,nor=this.nor; let len=0;for(let i=1;i<12;i++)len+=L[i].distanceTo(L[i-1]);
    const R=Math.max(.012,.034*Math.min(1,2.6/Math.max(.5,len))),r=.0105; let q=0;
    for(let s=0;s<=SEG;s++){ const u=s/SEG*11,i=Math.min(10,u|0),f=u-i,p0=L[Math.max(0,i-1)],p1=L[i],p2=L[i+1],p3=L[Math.min(11,i+2)],f2=f*f,f3=f2*f;
      const c=(A,B,C,D)=>.5*(2*B+(C-A)*f+(2*A-5*B+4*C-D)*f2+(3*B-A-3*C+D)*f3),dd=(A,B,C,D)=>.5*((C-A)+(4*A-10*B+8*C-2*D)*f+(9*B-3*A-9*C+3*D)*f2);
      const x=c(p0.x,p1.x,p2.x,p3.x),y=c(p0.y,p1.y,p2.y,p3.y),z=c(p0.z,p1.z,p2.z,p3.z);let tx=dd(p0.x,p1.x,p2.x,p3.x),ty=dd(p0.y,p1.y,p2.y,p3.y),tz=dd(p0.z,p1.z,p2.z,p3.z);
      let tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl; let rx=0,ry=1,rz=0;if(Math.abs(ty)>.9){rx=1;ry=0;}
      let nx=ty*rz-tz*ry,ny=tz*rx-tx*rz,nz=tx*ry-ty*rx,nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;const bx=ty*nz-tz*ny,by=tz*nx-tx*nz,bz=tx*ny-ty*nx;
      const an=s/SEG*COILS*6.28318,ca=Math.cos(an),sa=Math.sin(an),ends=Math.min(1,s/6,(SEG-s)/6),ox=nx*ca+bx*sa,oy=ny*ca+by*sa,oz=nz*ca+bz*sa,RR=R*ends;
      for(let j=0;j<RAD;j++){const ph=j/RAD*6.28318,cp=Math.cos(ph),sp=Math.sin(ph),vx=ox*cp+tx*sp,vy=oy*cp+ty*sp,vz=oz*cp+tz*sp;pos[q]=x+ox*RR+vx*r;nor[q++]=vx;pos[q]=y+oy*RR+vy*r;nor[q++]=vy;pos[q]=z+oz*RR+vz*r;nor[q++]=vz;} }
    const g=this.mesh.geometry;g.attributes.position.needsUpdate=true;g.attributes.normal.needsUpdate=true; }
}

/* ------------------------------------------------ dressing */
function look(G,rig){
  rig.dress({height:1.78,build:.36,age:.3,skin:'#d3a07c',hair:{style:'messy',color:'#5a3a22'},beard:'stubble',eyes:'#5b7a52',
    hat:'headset',top:{type:'shirt',color:'#bfe0cc',inner:'#ffffff',pattern:'plain',sleeves:'short',tie:'#1f5a44'},bottom:{type:'trousers',color:'#7d6f52'},
    shoes:{type:'sneaker',color:'#e9e6dc'},lanyard:'#ff8a2a',badge:{name:'DALE',title:'TIER 1'}});
  if(G&&G.headless||typeof document==='undefined')return;
  const m=mats(),d=rig.dale={};
  d.crt=buildCRT();d.crt.position.set(0,-.02,-.10);d.crt.rotation.x=.06;rig.back.add(d.crt);crt(d.crt,'fight');
  d.base=buildBase();const arm=new THREE.Group();arm.position.set(.062,-.13,.0);arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,-1),new THREE.Vector3(1,0,0),new THREE.Vector3(0,-1,0)));arm.add(d.base);rig.j.elL.add(arm);
  d.port=new THREE.Object3D();d.port.position.set(-.13,.06,.19);d.base.add(d.port);
  // busy light on the headset: green = on, amber = please hold, red = on the line
  const lamp=new THREE.Group();lamp.add(at(cyl(.006,.006,.15,m.rubber,6),0,.06,0));
  d.lampMat=new THREE.MeshStandardMaterial({color:'#0c2a16',emissive:'#4dff8a',emissiveIntensity:2.4,roughness:.3});
  d.lamp=at(cyl(.030,.030,.06,d.lampMat,12),0,.16,0);lamp.add(d.lamp);lamp.add(at(cyl(.034,.034,.014,m.dark,12),0,.123,0));
  bake(lamp,[d.lamp]);lamp.position.set(-.05,-.02,-.02);lamp.rotation.z=.12;rig.headTop.add(lamp);
  // belt: spare cable, take-a-number dispenser with a paper tongue, screwdriver
  const belt=new THREE.Group();
  const coil=new THREE.Group();for(let i=0;i<4;i++){const t=new THREE.Mesh(new THREE.TorusGeometry(.085+i*.004,.011,6,22),i%2?m.cable:m.cable2);t.position.set(0,0,i*.012);t.rotation.z=i;t.castShadow=true;coil.add(t);}
  coil.position.set(-.17,-.10,-.10);coil.rotation.y=-1.35;belt.add(coil);
  const disp=new THREE.Group();disp.add(rbox(.10,.12,.06,.03,m.red));disp.add(at(new THREE.Mesh(new THREE.PlaneGeometry(.045,.10),m.key),0,-.10,.028,-.18));disp.position.set(.155,-.07,-.03);disp.rotation.y=.9;belt.add(disp);
  belt.add(at(cyl(.011,.011,.12,m.cable2,8),.10,-.05,.015,0,0,.12));belt.add(at(cyl(.004,.004,.09,m.steel,6),.115,-.15,.015,0,0,.12));
  bake(belt);rig.belt.add(belt);
  // the receiver and its cord live under rig.root in world space
  d.hand=buildHandset();d.hand.matrixAutoUpdate=true;rig.root.add(d.hand);d.cord=new Cord();rig.root.add(d.cord.mesh);
  d.p=new THREE.Vector3();d.v=new THREE.Vector3();d.a=new THREE.Vector3();d.h=new THREE.Vector3();d.t=new THREE.Vector3();d.q=new THREE.Quaternion();d.q2=new THREE.Quaternion();d.up=new THREE.Vector3(0,1,0);d.dir=new THREE.Vector3();d.ang=0;d.init=false;d.mode='held';d.blend=1;
}

/* ------------------------------------------------ where the receiver is, every frame (runs after the body's own animation) */
const lerp=(a,b,t)=>a+(b-a)*t, cl=(x,a=0,b=1)=>x<a?a:x>b?b:x, eo=t=>1-(1-t)*(1-t), hyp=Math.hypot, TAU=Math.PI*2;
const wrap=a=>{a=(a+Math.PI)%TAU;return a<0?a+Math.PI:a-Math.PI;};
function animReceiver(G,e,dt){
  const rig=e.rig,d=rig&&rig.dale; if(!d||!d.hand)return; const m=e.dale||(e.dale=newMem());
  rig.root.updateMatrixWorld(true); d.port.getWorldPosition(d.a); rig.gripR.getWorldPosition(d.h);
  const yaw=e.yaw??rig.root.rotation.y,s=Math.sin(yaw),c=Math.cos(yaw),T=d.t,B=G.boss&&G.boss.pos; let taut=0,sag=.34,k=1,fly=false;
  if(e.state==='heal'){ if(!m.healAnim){m.healAnim=true;e.play?.('reboot',1.35);G.sfx?.('dale-off',{pos:e.pos,vol:.8});} } else if(m.healAnim){m.healAnim=false;if(e.state!=='dead'&&e._healed)G.sfx?.('dale-boot',{pos:e.pos,vol:.8});}
  // hold music: comes out of the receiver whenever he runs off to restart himself, and goes on where it stopped last time
  const hold=(m.flee||e.state==='heal')&&!e.dead&&G.state!=='over'; if(hold!==!!m.holdOn){ m.holdOn=hold; if(hold){m.holdT=G.rt||0;m.holdH=G.audio?.play?.('dale-hold',{bus:'sfx',pos:d.p,vol:.75,loop:true,offset:(m.holdPos||0)%7.5});}
    else{m.holdPos=(m.holdPos||0)+(G.rt||0)-(m.holdT||0);m.holdH?.stop?.(.12);m.holdH=null;} }
  const D=B?hyp(B.x-e.pos.x,B.z-e.pos.z):6,mv=e.state==='attack'&&e.cur&&e.cur.m.whip?e.cur.m:null;
  if(m.line&&B){ T.set(B.x-Math.sin(yaw)*.7,.75+Math.sin((G.t||0)*19)*.05,B.z-Math.cos(yaw)*.7);taut=1;sag=.2;fly=true; }
  else if(mv){ fly=true;const A=mv.windup-.09,A1=mv.windup+(mv.active||.1),t=e.t;
    if(t<A){ d.ang+=dt*(16+18*t/Math.max(.1,A));const r=.62;T.set(d.h.x+s*Math.cos(d.ang)*r,Math.max(.2,d.h.y+.25+Math.sin(d.ang)*r),d.h.z+c*Math.cos(d.ang)*r);sag=.4;k=.9; }
    else{ taut=1;const p=cl((t-A)/(A1-A)),q=t>A1?eo(cl((t-A1)/Math.max(.12,e.cur.len-A1))):0,R=lerp(.7,Math.min(D-.35,mv.range+1.2),Math.sin(Math.min(1,p*1.15)*Math.PI/2))*(1-q)+.55*q;
      if(mv.whip==='slam'){const an=lerp(2.2,0,eo(p));T.set(e.pos.x+s*R*Math.cos(an),Math.max(.14,1.1*(1-p)+R*Math.sin(an)*.85+.14),e.pos.z+c*R*Math.cos(an));}
      else if(mv.whip==='thrust'){T.set(e.pos.x+s*R,1.3+.3*Math.sin(Math.PI*p),e.pos.z+c*R);}
      else{const dir=mv.whip==='slashL'?-1:1,an=yaw+dir*lerp(1.5,-.35,p)-dir*q*.9;T.set(e.pos.x+Math.sin(an)*R,1.15+.2*Math.sin(p*3),e.pos.z+Math.cos(an)*R);} } }
  else if(m.reel>0){ T.set(B.x,.9,B.z);taut=1;fly=true; }
  else if(e.state==='dead'||e.state==='down'||e.state==='heal'||e.state==='exhausted'){ T.set(d.h.x+s*.28,.09,d.h.z+c*.28);k=.15;fly=true; }
  else if((e.state==='free')&&B&&D>3.4&&!m.flee){ const f=7+3*cl((9-D)/6);d.ang+=dt*f;const r=.66;T.set(d.h.x+s*Math.cos(d.ang)*r-c*.16,Math.max(.13,d.h.y+Math.sin(d.ang)*r),d.h.z+c*Math.cos(d.ang)*r+s*.16);sag=.42;fly=true;k=.8; }
  else { T.copy(d.h);k=.62; }
  if(!d.init||d.p.distanceToSquared(T)>400){d.p.copy(T);d.init=true;d.cord.first=true;}
  d.p.lerp(T,1-Math.pow(1-Math.min(.98,k),dt*60));
  d.cord.inv.copy(rig.root.matrixWorld).invert();
  if(fly){ d.dir.copy(d.p).sub(d.h);if(d.dir.lengthSq()<1e-4)d.dir.set(0,1,0);d.dir.normalize();d.q.setFromUnitVectors(d.up,d.dir); } else rig.gripR.getWorldQuaternion(d.q);
  rig.root.getWorldQuaternion(d.q2).invert();d.q2.multiply(d.q);d.hand.quaternion.slerp(d.q2,Math.min(1,dt*24));d.hand.position.copy(d.p).applyMatrix4(d.cord.inv);
  d.cord.update(rig.root,d.a,d.h,d.p,dt,sag,taut);
  // lamp on the headset + the screen on his back say what he is doing
  const t=G.rt??G.t??0,blink=Math.sin(t*11)>0?1:.12; let col='#4dff8a',I=2.4,st='fight',pg=0;
  if(e.dead||e.state==='dead'){col='#2b5bff';I=.8;st='dead';}
  else if(m.crash>0){col='#ff3018';I=4*blink;st='crash';}
  else if(e.state==='heal'){col='#ffb020';I=3.5*blink;st=e.t<.3?'off':'boot';pg=cl((e.t-.3)/.7);}
  else if(m.flee){col='#ffb020';I=4*blink;st='hold';}
  else if(m.line||m.reel>0){col='#ff3018';I=4;st='line';}
  else if(m.noHeals){col='#ff3018';I=3.2*blink;st='panic';}
  if(m.lampCol!==col){m.lampCol=col;d.lampMat.emissive.set(col);} d.lampMat.emissiveIntensity=I; crt(d.crt,st,pg);
  d.base.userData.led.material.emissiveIntensity=e.heals>0?2.4:.1;
}
const newMem=()=>({tries:0,holdOn:false,line:null,reel:0,crash:0,flee:false,noHeals:false,fails:0,fake:false,lampCol:'',promoted:false,said:0});
const speak=(G,e,kind)=>{const l=e.def.lines[kind];if(l&&l.length){e._said=G.rt;G.say?.(e.def.id,l[Math.floor((G.rng?G.rng():Math.random())*l.length)],{emp:e,kind});}};

// the call watches him: the first hook gives the counter away, in the words of a colleague who should have stayed quiet
const chat=(G,who,text,o)=>{ if(G.headless||typeof G.chat!=='function')return; try{G.chat(who,text,o||{});}catch(err){} };

export default {
  id:'helpdesk',order:4,hint:'He turns himself off and on again far too early, right in front of you: hit him then. And when his cord has you, hold {spin}.',name:'DALE TONE',title:'Tier One Support',years:2,tier:2,hp:100,stamina:100,heals:3,healAmount:.45,forces2:false,
  voice:'river',how:'tired phone support',healTag:'RESTARTING',
  skill:{react:.29,dodge:.68,greed:.66,spacing:4.2,aggression:.95,whiff:.14,learn:.3,healAt:.7,healDist:4.5,reserve:22,through:.3,hold:.25},
  moves:[
    {id:'dial',sfx:'dale-cord',name:'Dial',type:'light',range:3.3,windup:.3,active:.12,recover:.24,dmg:13,stamina:12,chain:'dial2',anim:'slash1',whip:'slashR',arc:2.4,lunge:1.7,w:1.2},
    {id:'dial2',sfx:'dale-cord',name:'Dial again',type:'light',range:3.3,windup:.22,active:.12,recover:.26,dmg:13,stamina:12,chain:'dial3',anim:'slash2',whip:'slashL',arc:2.4,lunge:1.2},
    {id:'dial3',sfx:'dale-cord',name:'Hang up',type:'heavy',range:3.6,windup:.46,active:.14,recover:.6,dmg:26,stamina:22,anim:'heavy',whip:'slam',arc:.9,lunge:1},
    {id:'redial',sfx:'dale-cord',name:'Redial',type:'light',range:6.2,min:3,windup:.42,active:.14,recover:.4,dmg:13,stamina:13,cd:.9,anim:'whip',whip:'thrust',arc:.6,w:.9},
    {id:'hook',sfx:'dale-cord',name:'Stay on the line',type:'special',range:7.4,min:2.6,windup:.66,active:.16,recover:.32,dmg:10,stamina:16,cd:7.5,anim:'whip',whip:'thrust',arc:.5,w:.9,when:(G,e)=>e.hp>30&&!e.dale?.line?1:.2},
    {id:'bash',name:'Escalate',type:'light',range:1.5,windup:.26,active:.1,recover:.3,dmg:13,stamina:14,anim:'shield',arc:1.8,lunge:.8,w:.6,when:(G,e,c)=>c.gap<1.6?1:0},
    {id:'slamdown',sfx:'dale-cord',name:'Final notice',type:'jump',range:4.4,windup:.46,active:.16,recover:.75,dmg:36,stamina:24,anim:'jump',whip:'slam',arc:1.2,lunge:3.5,w:0,when:()=>0}
  ],
  look,
  lines:{
    enter:['Tier One support. Did you open a ticket?','Thanks for holding. I held for two years.','Hi. I am calling about your extended chair warranty.'],
    hit:['Ow. I am logging that.','That is a hardware issue.','Is it plugged in? It is plugged in.'],
    land:['Issue escalated.','Did that resolve your problem?'],
    dodge:['Cannot reproduce.','Out of scope.','Works on my machine.'],
    heal:['Have you tried turning me off and on again?','Restarting. Do not unplug me.','Please hold. Please, please hold.'],
    hook:['Stay on the line.'],reel:['No, no, no. Hang up. Hang up!'],empty:['Out of restarts. Escalating!'],
    exhausted:['I am putting myself on hold.'],lowhp:['This is above my tier.'],
    taunt:['Your call is important to us.','You are first in the queue.','Can you describe the problem? Is it you?'],
    fake:['That was a scheduled restart.'],
    hurt:['Ow. I am logging that.','That is a hardware issue.','Is it plugged in? It is plugged in.'],
    die:['Ticket closed.','How would you rate this call?'],
    win:['Problem found. It was between the keyboard and the chair.','Hi all, Dale here. Everybody is unlocked again.']
  },

  start(G,e){
    const m=e.dale=newMem(),sv=G.save?(G.save.dale||(G.save.dale={n:0,healKills:0,reeled:0})):{n:0,healKills:0,reeled:0}; m.sv=sv; sv.n++;
    // killed on the restart twice or more? He was promoted for it. Tier Two fakes the restart to bait your swing.
    m.promoted=sv.n>=4&&sv.healKills>=2; this.title=e.title=m.promoted?'Tier Two Support (promoted)':'Tier One Support';
    if(m.promoted){Object.assign(e.skill,{dodge:.68,react:.28,healDist:7});}
    const r=e.rig; if(r&&r.update&&!G.headless){const u=r.update;r.update=dt=>{u.call(r,dt);animReceiver(G,e,dt);};}
  },
  viewUpdate(G,e,dt){animReceiver(G,e,dt);},

  // ---- the cord as a real thing between two bodies: runs every tick, also headless
  update(G,e,dt){
    const m=e.dale,b=G.boss; if(!m||!b)return; m.crash=Math.max(0,m.crash-dt);
    if(m.reel>0){ m.reel-=dt;const dx=b.pos.x-e.pos.x,dz=b.pos.z-e.pos.z,D=hyp(dx,dz)||1;
      if(D>(b.radius||1)+1.15&&m.reel>0){const v=17;e.vel.x=dx/D*v;e.vel.z=dz/D*v;e.state='hurt';e.t=0;e.lock=.6;}
      else{m.reel=0;e.vel.set(0,0,0);G.combat?.hurtEmp?.(26,{atk:{id:'reel_in',name:'REELED IN'},from:b.pos,ignoreInv:true,kb:3});if(!e.dead)e.stagger(1.5,{anim:'knockdown'});G.bus?.emit('reeledIn',{emp:e});} return; }
    const L=m.line; if(!L)return; L.t+=dt; const dx=e.pos.x-b.pos.x,dz=e.pos.z-b.pos.z,D=hyp(dx,dz)||1,ux=dx/D,uz=dz/D;
    if(e.dead||L.t>3.4||D>13||e.state==='down'||e.state==='hurt'||e.state==='grabbed'||b.state==='transform'){m.line=null;return;}
    const yv=Math.max(Math.abs(b.yawV||b.spinRate||0),b.phase===2&&b.coil>.2?7:0); if(yv>3)L.wind+=yv*dt;else L.wind=Math.max(0,L.wind-dt*.6);
    if(L.wind>3.5){ // the chair turned: the cord winds up and he comes with it
      m.line=null;m.reel=.9;m.sv.reeled++;speak(G,e,'reel');if(!m.t2){m.t2=1;chat(G,'hr','Dale. Let go of the phone.',{react:{laugh:3}});}G.sfx?.('dale-reel',{pos:b.pos});G.shake?.(.35,.3);e.interrupted=true;return; }
    if(L.pull>0&&D>3){ L.pull-=dt;if(b.vel){b.vel.x+=ux*19*dt;b.vel.z+=uz*19*dt;} }
    const away=-(b.vel?.x||0)*ux-(b.vel?.z||0)*uz; if(away>1&&D>5){e.pos.x-=ux*away*.85*dt;e.pos.z-=uz*away*.85*dt;} // you drag him across the carpet
  },
  onHit(G,e,mv){ if(mv.id==='hook'&&e.dale){e.dale.line={t:0,wind:0,pull:0};speak(G,e,'hook');G.hud?.prompt?.('[spin] &nbsp;<b>HOLD: REEL HIM IN</b>',1.7);G.bus?.emit('daleHook',{emp:e});if(!e.dale.t1){e.dale.t1=1;chat(G,'sysadmin','Dale has him on the line. Nobody tell him the chair spins.');}G.sfx?.('dale-cord',{pos:G.boss.pos});} },
  onHurt(G,e,dmg){ const m=e.dale; if(!m)return; m.line=null;
    if(e.state==='heal'&&!e._healed){ e.heals=Math.max(0,e.heals-1);m.fails++;m.crash=1.3;m.killT=G.t;m.fake=false;if(m.fails===1)chat(G,'sysadmin','You cannot restart while he is looking at you.');return dmg*1.25; } // restart failed: it hurts more and the restart is gone
    m.killT=-9; },
  end(G,e){ e.dale?.holdH?.stop?.(.05); },
  onDeath(G,e){ const m=e.dale;if(!m)return;m.holdH?.stop?.(.3);m.holdH=null;m.holdOn=false;if(m.killT===G.t||m.crash>1)m.sv.healKills++;m.line=null;m.flee=false; },
  onBossAttack(G,e){ const m=e.dale;if(m&&m.fake&&e.state==='heal'){m.fake=false;m.bait=true;} },

  *brain(G,e,AI){
    const m=e.dale||(e.dale=newMem()),r=AI.rnd,hp=e.hp/e.maxHp;
    // on the line: heave, heave, then jump on top of you. He is rooted meanwhile, that is the price.
    if(m.line){ const d0=e.skill.dodge;e.skill.dodge=d0*.55;
      for(let i=0;i<2&&m.line;i++){ m.line.pull=.42;e.play('pull',.55);if(!(yield* AI.wait(.55)))break; }
      e.skill.dodge=d0; if(m.line&&AI.gap()<5.6&&e.st>20){ m.line=null;yield* AI.move('slamdown'); } else m.line=null; return; }
    // PANIC: heals the moment the bar isn't full any more, much too close. Every failed restart teaches him two more metres.
    if(e.heals>0&&hp<e.skill.healAt+e.tilt*.12){ m.flee=true; const far=Math.min(12,e.skill.healDist+m.fails*2.4+(m.promoted?2:0));
      const ok=yield* AI.retreat(far,{sprint:e.st>6,max:.9+m.fails*.5}); m.flee=false; if(!ok&&r()<.55)return;
      if(++m.tries===3)chat(G,'accountant','That is three restarts in one minute.');
      yield* AI.heal(); if(e.hp/e.maxHp<.62&&e.heals>0&&r()<.5)yield* AI.heal(); return; }
    if(e.heals<=0&&!m.noHeals&&hp<.75){ m.noHeals=true;speak(G,e,'empty');Object.assign(e.skill,{aggression:.95,greed:.85,spacing:3.6});e.speedMul=1.08; }
    // promoted: acts out a restart at range and waits for your swing
    if(m.promoted&&AI.gap()>4&&r()<.05&&e.st>50){ m.flee=true;yield* AI.wait(.5);m.flee=false;speak(G,e,'fake');yield* AI.approach(3,{sprint:true,max:1});yield* AI.combo(3,'dial');return; }
    // his favourite: the hook, from the edge of its reach
    if(AI.gap()>2.8&&AI.gap()<7&&(e.cds.hook||0)<=G.t&&e.st>45&&r()<.3){ yield* AI.move('hook');return; }
    yield* AI.default();
  }
};
