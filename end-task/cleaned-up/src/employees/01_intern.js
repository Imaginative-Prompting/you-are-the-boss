// GAG: Kevin, intern, day three. First week = last week. Brings coffee to the boss fight, rolls at absolutely everything,
//      the coffee tray never spills. One WELCOME balloon for every run in which you already beat him: he remembers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { contains } from '../core/combat.js';

/* one mesh out of many little ones: [geometry, colour|null (keeps its own), position?, rotation?, scale?] */
const _m=new THREE.Matrix4(), _e=new THREE.Euler(), _qq=new THREE.Quaternion();
export function bake(parts, uv){
  return mergeGeometries(parts.map(([g,c,p=[0,0,0],r=[0,0,0],s=[1,1,1]])=>{
    g=g.index?g.toNonIndexed():g.clone(); g.morphAttributes={};
    g.applyMatrix4(_m.compose(new THREE.Vector3(...p),_qq.setFromEuler(_e.set(...r)),new THREE.Vector3(...s)));
    const n=g.attributes.position.count;
    if(c!=null){ const a=new Float32Array(n*3), k=new THREE.Color(c); for(let i=0;i<n;i++) k.toArray(a,i*3); g.setAttribute('color',new THREE.BufferAttribute(a,3)); }
    for(const x of Object.keys(g.attributes)) if(!['position','normal','color',uv&&'uv'].includes(x)) g.deleteAttribute(x);
    return g; }),false);
}
const mats={}, geos={}; const geoOnce=(k,f)=>geos[k]||(geos[k]=f());
const std=(k,o)=>mats[k]||(mats[k]=new THREE.MeshStandardMaterial(o));

/* ---------------------------------------------------------------- memory over runs */
export function mem(G){
  const s = G.save || (G.save = {});
  return s.kevin || (s.kevin = { beaten:0, met:0, selfies:0, umbrellas:0 });
}

/* ---------------------------------------------------------------- textures */
const texCache = {};
function canvasTex(key, w, h, draw){
  if(texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width=w; c.height=h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return texCache[key] = t;
}
const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

/* ---------------------------------------------------------------- the lobby umbrella: closed / open / inside out */
export function buildUmbrella(){
  const g = new THREE.Group(); g.name='umbrella';
  const L = 1.02, GORES = 8, SEG = GORES*4, RINGS = 9;
  const pos=[], open=[], flip=[], col=[], idx=[];
  const cA = new THREE.Color('#0f7f86'), cB = new THREE.Color('#f3efe4');
  for(let i=0;i<=RINGS;i++){
    const u=i/RINGS;
    for(let k=0;k<=SEG;k++){
      const a=k/SEG*Math.PI*2, gore=k/SEG*GORES, f=gore-Math.floor(gore), sag=Math.sin(f*Math.PI);
      // closed: pleated bundle, a little fatter in the middle, tied near the rim
      const pleat = 1+.42*Math.cos(a*GORES), rc=(.012+.05*Math.sin(Math.min(1,u*1.15)*Math.PI*.82))*pleat;
      const tw = a+u*.9;
      pos.push(Math.cos(tw)*rc, L-u*.7, Math.sin(tw)*rc);
      // open dome with sagging cloth between the ribs
      const ro=.68*Math.sin(u*1.32)*(1-.07*sag*u), yo=L-.03-.34*(1-Math.cos(u*1.45))+.03*sag*u*u;
      open.push(Math.cos(a)*ro, yo, Math.sin(a)*ro);
      // the wind got it
      const wob=Math.sin(a*3)*.06*u, rf=.5*Math.pow(u,.8)*(1-.12*sag*u), yf=L-.12+.42*Math.pow(u,1.7)+wob;
      flip.push(Math.cos(a)*rf, yf, Math.sin(a)*rf);
      const c=(Math.floor(gore)%2)?cA:cB; col.push(c.r,c.g,c.b);
    }
  }
  for(let i=0;i<RINGS;i++) for(let k=0;k<SEG;k++){ const a=i*(SEG+1)+k, b=a+SEG+1; idx.push(a,b,a+1, b,b+1,a+1); }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const n0=geo.attributes.normal.clone();
  const nrm=arr=>{ const t=new THREE.BufferGeometry(); t.setAttribute('position',new THREE.Float32BufferAttribute(arr,3)); t.setIndex(idx); t.computeVertexNormals(); return t.attributes.normal; };
  geo.setAttribute('normal', n0);
  geo.morphAttributes.position=[new THREE.Float32BufferAttribute(open,3), new THREE.Float32BufferAttribute(flip,3)];
  geo.morphAttributes.normal=[nrm(open), nrm(flip)];
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0), 1.1);
  const cloth=new THREE.Mesh(geo, new THREE.MeshStandardMaterial({vertexColors:true, side:THREE.DoubleSide, roughness:.62, metalness:.02}));
  cloth.castShadow=true; cloth.name='cloth'; cloth.morphTargetInfluences=[0,0];
  const solid=new THREE.Mesh(geoOnce('umbSolid',()=>bake([
    [new THREE.CylinderGeometry(.009,.009,L+.02,8),'#c9ced4',[0,L/2,0]], [new THREE.ConeGeometry(.012,.09,8),'#c9ced4',[0,L+.05,0]],
    [new THREE.CylinderGeometry(.019,.019,.2,10),'#7a4522'], [new THREE.TorusGeometry(.052,.018,8,16,Math.PI*1.08),'#7a4522',[0,-.1,.052],[0,Math.PI/2,Math.PI]] ])),
    std('umbSolid',{vertexColors:true,roughness:.32,metalness:.25})); solid.castShadow=true; g.add(solid);
  g.add(cloth);
  g.userData={ cloth, open:0, flip:0, wantOpen:0, wantFlip:0 };
  return g;
}

/* ---------------------------------------------------------------- the coffee order: four cups in a cardboard tray */
export const CUPS=['BRENDA','OAT','DECAF','BOSS'];
export function buildTray(){
  const g=new THREE.Group(); g.name='tray';
  // one atlas: four sleeves, one white, one lid, one cardboard field
  const map=canvasTex('coffee',512,320,(x,w,h)=>{
    CUPS.forEach((n,i)=>{ x.fillStyle='#8a5a33'; x.fillRect(0,i*64,w,64); x.strokeStyle='rgba(40,20,8,.35)'; for(let k=0;k<w;k+=8){ x.beginPath(); x.moveTo(k,i*64); x.lineTo(k,i*64+64); x.stroke(); }
      x.fillStyle='#fff6e6'; x.fillRect(w*.13,i*64+10,w*.24,44); x.fillRect(w*.63,i*64+10,w*.24,44); x.fillStyle='#1c120b'; x.font='bold 32px "Comic Sans MS","Marker Felt",cursive'; x.textAlign='center'; x.textBaseline='middle'; x.fillText(n,w*.25,i*64+33); x.fillText(n,w*.75,i*64+33); });
    x.fillStyle='#f8f4ec'; x.fillRect(0,256,170,64); x.fillStyle='#2b1c14'; x.fillRect(170,256,170,64); x.fillStyle='#b9926a'; x.fillRect(340,256,172,64); });
  const mat=std('coffee',{map,roughness:.62});
  const spot=(q,u)=>{ q=q.index?q.toNonIndexed():q.clone(); const a=q.attributes.uv; for(let i=0;i<a.count;i++) a.setXY(i,u,.1); return q; };
  const base=new THREE.Mesh(geoOnce('trayBase',()=>bake([[spot(new THREE.BoxGeometry(.25,.035,.25),.83),null,[0,.02,0]],
    ...[[0,.12,.25,.012],[0,-.12,.25,.012],[.12,0,.012,.25],[-.12,0,.012,.25]].map(([x,z,w,d])=>[spot(new THREE.BoxGeometry(w,.05,d),.83),null,[x,.05,z]])],true)),mat);
  base.castShadow=true; g.add(base);
  const cups=CUPS.map((n,i)=>{
    const geo=geoOnce('cup'+i,()=>{ const sl=new THREE.CylinderGeometry(.0415,.0365,.062,20,1,true), a=sl.attributes.uv; for(let k=0;k<a.count;k++) a.setY(k,1-(i*64+64-a.getY(k)*64)/320);
      return bake([[spot(new THREE.LatheGeometry([[0,0],[.031,0],[.043,.135],[.045,.14]].map(p=>new THREE.Vector2(...p)),20),.16),null],[sl,null,[0,.066,0]],[spot(new THREE.CylinderGeometry(.041,.047,.02,20),.5),null,[0,.147,0]]],true); });
    const c=new THREE.Mesh(geo,mat); c.position.set(i%2?.058:-.058,.03,i<2?.058:-.058); c.castShadow=true; g.add(c); return c; });
  g.userData={cups};
  return g;
}

/* ---------------------------------------------------------------- new-hire propeller hat */
export function buildBeanie(){
  const g=new THREE.Group(); g.name='beanie';
  const cols=['#e2453c','#f2b632','#1f8f94','#f3efe4'], R=.128, pos=[],col=[],idx=[]; const W=32,H=9;
  for(let i=0;i<=H;i++){ const p=i/H*Math.PI*.5; for(let k=0;k<=W;k++){ const a=k/W*Math.PI*2;
    pos.push(Math.cos(a)*Math.sin(p+.0001)*R*1.0, Math.cos(p)*R*.82, Math.sin(a)*Math.sin(p+.0001)*R*1.08);
    const c=new THREE.Color(cols[Math.floor(k/W*8)%4]); col.push(c.r,c.g,c.b);} }
  for(let i=0;i<H;i++) for(let k=0;k<W;k++){ const a=i*(W+1)+k,b=a+W+1; idx.push(a,a+1,b, b,a+1,b+1); }
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); geo.setIndex(idx); geo.computeVertexNormals();
  const vc=std('vc',{vertexColors:true,roughness:.7,side:THREE.DoubleSide});
  const cap=new THREE.Mesh(geoOnce('beanie',()=>bake([[geo,null],[new THREE.TorusGeometry(R*1.03,.011,8,32),'#e2453c',[0,0,0],[Math.PI/2,0,0],[1,1.06,1]],[new THREE.CylinderGeometry(.005,.005,.06,8),'#d8dde2',[0,R*.82+.025,0]]])),vc); cap.castShadow=true; g.add(cap);
  const prop=new THREE.Group(); prop.position.y=R*.82+.055;
  prop.add(new THREE.Mesh(geoOnce('prop',()=>{ const bl=new THREE.Shape(); bl.moveTo(0,-.012); bl.quadraticCurveTo(.07,-.032,.13,-.012); bl.quadraticCurveTo(.145,0,.13,.014); bl.quadraticCurveTo(.07,.02,0,.012);
    const bg=new THREE.ExtrudeGeometry(bl,{depth:.004,bevelEnabled:false}), one=c=>bake([[bg,c,[0,0,0],[-Math.PI/2+.32,0,0]]]), A=one('#e2453c'), B=one('#f2b632'); B.rotateY(Math.PI); return mergeGeometries([A,B],false); }),vc));
  const disc=new THREE.Mesh(new THREE.CircleGeometry(.14,28),new THREE.MeshBasicMaterial({color:'#ffd9a0',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false})); disc.rotation.x=-Math.PI/2; prop.add(disc);
  g.add(prop); g.userData={prop,disc,w:2};
  return g;
}

/* ---------------------------------------------------------------- backpack with everything he owns */
function buildPack(){
  const g=new THREE.Group(); g.name='backpack';
  const rb=(w,h,d,r)=>{ const s=new THREE.Shape(), x=w/2-r,y=h/2-r; s.absarc(x,y,r,0,Math.PI/2); s.absarc(-x,y,r,Math.PI/2,Math.PI); s.absarc(-x,-y,r,Math.PI,Math.PI*1.5); s.absarc(x,-y,r,Math.PI*1.5,Math.PI*2);
    const e=new THREE.ExtrudeGeometry(s,{depth:d-.03,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:3,curveSegments:6}); e.translate(0,0,-(d-.03)/2); return e; };
  const vc=std('vc',{});
  const body=new THREE.Mesh(geoOnce('pack',()=>bake([[rb(.32,.42,.17,.08),'#d9702a',[0,0,-.1]],[rb(.24,.17,.07,.04),'#2d3440',[0,-.09,-.205]],[new THREE.BoxGeometry(.2,.012,.01),'#f2b632',[0,-.03,-.247]],
    [new THREE.CylinderGeometry(.062,.062,.4,18),'#3f6fb5',[0,.27,-.1],[0,0,Math.PI/2]],[new THREE.TorusGeometry(.065,.008,6,18),'#2d3440',[-.13,.27,-.1],[0,Math.PI/2,0]],[new THREE.TorusGeometry(.065,.008,6,18),'#2d3440',[.13,.27,-.1],[0,Math.PI/2,0]]])),vc);
  body.castShadow=true; g.add(body);
  const duck=new THREE.Mesh(geoOnce('duck',()=>bake([[new THREE.SphereGeometry(.038,14,10),'#ffd21f',[0,-.04,0],[0,0,0],[1,.8,1.25]],[new THREE.SphereGeometry(.025,12,10),'#ffd21f',[0,.002,-.026]],[new THREE.ConeGeometry(.012,.025,8),'#ff7a1a',[0,0,-.056],[-Math.PI/2,0,0]],[new THREE.CylinderGeometry(.002,.002,.05,4),'#222222',[0,.03,0]]])),vc);
  duck.position.set(.13,.03,-.25); g.add(duck);
  g.userData={duck}; return g;
}

/* ---------------------------------------------------------------- WELCOME balloons: one for every run he has survived losing */
const BCOL=['#e2453c','#1f8f94','#f2b632','#7a58c9','#e8739b','#3f8f4f'];
const BTXT=['WELCOME!','WELCOME\nBACK','AGAIN?','STILL\nHERE','HANG IN\nTHERE','SIX','LUCKY\nSEVEN','EMPLOYEE\nOF THE DAY','NINE\nLIVES','TEN\nYEARS*'];
export function buildBalloon(i){
  const col=BCOL[i%BCOL.length], txt=BTXT[i%BTXT.length];
  const t=canvasTex('bal'+(i%10),512,256,(x,w,h)=>{ x.fillStyle=col; x.fillRect(0,0,w,h);
    for(let k=0;k<26;k++){ x.fillStyle=`rgba(255,255,255,${.05+.1*Math.random()})`; x.beginPath(); x.arc(Math.random()*w,Math.random()*h,3+Math.random()*7,0,7); x.fill(); }
    x.fillStyle='#fff'; x.textAlign='center'; x.textBaseline='middle'; const L=txt.split('\n'), fs=L.length>1?46:(txt.length>7?44:58); x.font=`900 ${fs}px ${FONT}`;
    for(const cx of [w*.25,w*.75]) L.forEach((s,j)=>x.fillText(s,cx,h*.5+(j-(L.length-1)/2)*fs*1.02)); });
  const g=new THREE.Group();
  const m=new THREE.Mesh(new THREE.SphereGeometry(.27,28,20),new THREE.MeshPhysicalMaterial({map:t,roughness:.2,metalness:.35,clearcoat:1,clearcoatRoughness:.12,emissive:new THREE.Color(col),emissiveIntensity:.12}));
  m.scale.set(1,1.02,.62); m.castShadow=true; const k=new THREE.Mesh(new THREE.ConeGeometry(.022,.04,8),m.material); k.position.y=-.285; g.add(m,k);
  g.userData={ v:new THREE.Vector3(), ph:i*1.7, i };
  return g;
}
const _a=new THREE.Vector3(), _b=new THREE.Vector3(), _q=new THREE.Quaternion();
export class Balloons{
  constructor(G,n){ this.G=G; this.list=[]; this.free=false; this.t=0; this.g=new THREE.Group(); this.g.name='kevinBalloons'; G.scene&&G.scene.add(this.g);
    this.lineG=new THREE.BufferGeometry(); this.max=12; this.lp=new Float32Array(this.max*7*2*3); this.lineG.setAttribute('position',new THREE.BufferAttribute(this.lp,3));
    this.line=new THREE.LineSegments(this.lineG,new THREE.LineBasicMaterial({color:'#f5efe0',transparent:true,opacity:.75})); this.line.frustumCulled=false; this.g.add(this.line);
    for(let i=0;i<Math.min(n,this.max);i++){ const b=buildBalloon(i); this.list.push(b); this.g.add(b); } }
  place(p){ this.list.forEach((b,i)=>{ b.position.set(p.x+Math.sin(i*2.4)*.3*Math.sqrt(i),p.y+1.0+.12*i,p.z+Math.cos(i*2.4)*.3*Math.sqrt(i)); b.userData.v.set(0,0,0); }); }
  pop(){ const b=this.list.pop(); if(!b) return null; const p=b.position.clone(); this.g.remove(b); try{ this.G.fx&&this.G.fx.spawn('sparks',p,{n:18,color:'#ffffff',size:.5}); this.G.sfx&&this.G.sfx('balloon-pop',{pos:p,vol:.9}); }catch(e){} return p; }
  release(){ this.free=true; this.line.visible=false; }
  update(dt,anchor){ dt=Math.min(dt,.05); this.t+=dt; let o=0; const n=this.list.length;
    for(let i=0;i<n;i++){ const b=this.list[i], u=b.userData, v=u.v;
      if(this.free||!anchor){ v.y+=(1.5-v.y)*dt*1.5; v.x*=1-dt; v.z*=1-dt; v.x+=Math.sin(this.t*.7+u.ph)*dt*.25; v.z+=Math.cos(this.t*.6+u.ph)*dt*.25; b.position.addScaledVector(v,dt); const top=8.62; if(b.position.y>top){ b.position.y=top; v.y*=-.18; }
        const A=this.G.arena||{hx:18,hz:13}; b.position.x=THREE.MathUtils.clamp(b.position.x,-A.hx,A.hx); b.position.z=THREE.MathUtils.clamp(b.position.z,-A.hz,A.hz); }
      else { const rr=.2*Math.sqrt(i), hx=anchor.x+Math.sin(i*2.4)*rr, hz=anchor.z+Math.cos(i*2.4)*rr, hy=anchor.y+.92+.2*Math.sqrt(i)+Math.sin(this.t*1.6+u.ph)*.03;
        const K=26,D=5.2; v.x+=((hx-b.position.x)*K-v.x*D)*dt; v.y+=((hy-b.position.y)*K*1.2-v.y*D)*dt; v.z+=((hz-b.position.z)*K-v.z*D)*dt; b.position.addScaledVector(v,dt);
        b.position.y=Math.max(.45,b.position.y);
        // string: gentle curve in 6 pieces
        const px=b.position.x,py=b.position.y-.3,pz=b.position.z; let lx=anchor.x,ly=anchor.y,lz=anchor.z;
        for(let s=1;s<=6;s++){ const k=s/6, sag=Math.sin(k*Math.PI)*.07; const X=anchor.x+(px-anchor.x)*k-v.x*.02*sag, Y=anchor.y+(py-anchor.y)*k-sag, Z=anchor.z+(pz-anchor.z)*k-v.z*.02*sag; const L=this.lp; L[o++]=lx;L[o++]=ly;L[o++]=lz;L[o++]=X;L[o++]=Y;L[o++]=Z; lx=X;ly=Y;lz=Z; } }
      b.rotation.set(THREE.MathUtils.clamp(v.z*.12,-.6,.6), Math.sin(this.t*.5+u.ph)*.6, THREE.MathUtils.clamp(-v.x*.12,-.6,.6)); }
    this.lineG.setDrawRange(0,o/3); this.lineG.attributes.position.needsUpdate=true; }
  dispose(){ this.g.parent&&this.g.parent.remove(this.g); }
}

/* ---------------------------------------------------------------- the employee */
const cl=THREE.MathUtils.clamp, damp=THREE.MathUtils.damp;
export function dressKevin(G,rig,o={}){
  const m=mem(G), day=3+m.beaten;
  rig.dress({ height:1.74, build:.18, fem:.05, age:.02, skin:'#e0ab86', hair:{style:'messy',color:'#8a4b22'}, beard:'none', eyes:'#5a7f4a',
    top:{type:'shirt',color:'#eef1f4',pattern:'plain',sleeves:'short',tie:'#e2453c'}, bottom:{type:'trousers',color:'#b39b74'}, shoes:{type:'sneaker',color:'#e2453c'},
    lanyard:'#1f8f94', badge:{name:'KEVIN',title:'DAY '+day}, ...(o.dress||{}) });
}



/* ---------------------------------------------------------------- his thumb */
function incoming(G,e,within){ for(const th of G.threats||[]){ if(th.done||th.dead) continue; const at=(th.at==null?G.t:th.at)-G.t; if(at>within||at<-.6) continue;
    if(th.shape==='proj'||th.kind==='proj'){ const dx=e.pos.x-(th.x||0), dz=e.pos.z-(th.z||0), v=th.vel||{x:th.vx||0,z:th.vz||0}; if(dx*dx+dz*dz<16&&dx*v.x+dz*v.z>0) return th; continue; }
    let c=false; try{ c=contains(th,e.pos.x,e.pos.z,th.shape==='wave'?1.6:.7); }catch(_){ } if(c) return th; } return null; }
function rollDir(G,e,x){ const rnd=G.rng||Math.random, b=Math.atan2(G.boss.pos.x-e.pos.x,G.boss.pos.z-e.pos.z), r=rnd(); let a=b+Math.PI;            // away
  if(r<.38) a=b+Math.PI/2+.25; else if(r<.5) a=b-Math.PI/2; else a+=(rnd()-.5)*1.1; if(rnd()<x*.8) a=b+(rnd()<.5?1:-1)*(.35+rnd()*.5);                 // left is a habit; later: through
  const X=(G.arena.hx||18)-1.4, Z=(G.arena.hz||13)-1.4, nx=e.pos.x+Math.sin(a)*4, nz=e.pos.z+Math.cos(a)*4; if((Math.abs(nx)>X||Math.abs(nz)>Z)&&rnd()<.55+x*.4) a=Math.atan2(-e.pos.x,-e.pos.z)+(rnd()-.5);   // sometimes simply into the wall
  return [Math.sin(a),Math.cos(a)]; }
function bark(G,e,key){ const l=e.def.lines[key]; if(!l) return; let ok=0; try{ ok=G.empVoice&&G.empVoice.bark&&G.empVoice.bark(key); }catch(_){ } if(!ok&&G.say) G.say(e.def.id,l[Math.floor(Math.random()*l.length)],{emp:e,kind:key}); }
// behind the umbrella: small, on bent knees, canopy towards the boss
const COWER={ shR:[-.85,0,-.12], elR:[-.3,0,0], shL:[-1.0,0,.25], elL:[-1.5,0,0], spine:[.38,0,0], chest:[.22,0,0], neck:[-.1,0,0], head:[.12,0,0], hipL:[-1.0,0,.06], knL:[1.45,0,0], ftL:[-.4,0,0], hipR:[-.55,0,-.06], knR:[1.35,0,0], ftR:[-.2,0,0], pos:[0,-.2,0] };
const posed=(G,e,p,t)=>{ if(!G.headless&&e.rig&&e.rig.pose) try{ e.rig.pose(p,t); }catch(_){ } };
const unpose=(G,e)=>{ if(G.headless||!e.rig) return; const an=e.rig.anim; try{ if(an&&an.fk&&an._fkOut) an._fkOut(); }catch(_){ } };
function setup(G,e){ const K=e.k, m=mem(G), prep=!!(G.mods&&G.mods.prepared); K.set=1; K.t0=G.t; m.met++; const x=K.x=Math.min(.95,Math.min(.5,m.beaten*.07)+(prep?.4:0)), s=e.skill, L=(a,b)=>a+(b-a)*x;
  Object.assign(s,{ react:L(.36,.24), dodge:L(.3,.85), greed:L(.5,.25), through:L(.1,.6), hold:L(.05,.6), learn:L(.15,.8), reserve:L(6,30), aggression:L(.62,.6) }); e.noReflex=x<.3; K.prep=prep; if(prep) bark(G,e,'prepared');
  if(m.beaten>0&&!G.practice){ const w=someone(G); if(w) chat(G,w,pick(['wait. didnt Kevin leave last time?','he counts the balloons. one for every time.','is that Kevin again','somebody tell HR that Kevin is back','more balloons every time. nobody talks about it.']),{delay:2.5}); } }
// the photo is real: one frame from where his camera is, developed, dated, and posted in the call
let RT=null, camS=null;
// the pixels are read back without stopping the game (they come a few pictures later) and developed in slices; then done(canvas), or done(null) without a photo
export function snap(G,e,done=()=>{}){ const R=G.renderer; if(G.headless||!R||!R.readRenderTargetPixelsAsync){ done(null); return null; }
  try{ const w=400,h=225; RT=RT||new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType}); camS=camS||new THREE.PerspectiveCamera(64,w/h,.05,90);
    const y=e.yaw, sx=Math.sin(y), cz=Math.cos(y), bx=G.boss.pos.x-e.pos.x, bz=G.boss.pos.z-e.pos.z, d=Math.hypot(bx,bz)||1;
    camS.position.set(e.pos.x+sx*.98-cz*.42,1.86,e.pos.z+cz*.98+sx*.42); camS.lookAt(e.pos.x+bx/d*1.2,1.62,e.pos.z+bz/d*1.2); camS.rotateZ(-.1); camS.updateMatrixWorld();
    const old=R.getRenderTarget(), au=R.shadowMap.autoUpdate, buf=new Uint16Array(w*h*4), day=3+mem(G).beaten; R.shadowMap.autoUpdate=false; R.setRenderTarget(RT); R.clear(); R.render(G.scene,camS); R.setRenderTarget(old); R.shadowMap.autoUpdate=au;
    const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'), im=x.createImageData(w,h), D=im.data, hf=THREE.DataUtils.fromHalfFloat; let j=0;
    const slice=()=>{ for(const end=Math.min(h,j+38);j<end;j++) for(let i=0;i<w;i++){ const s=((h-1-j)*w+i)*4, o=(j*w+i)*4, u=i/w-.5, v=j/h-.5, vg=(1.5-(u*u+v*v)*1.5); for(let k=0;k<3;k++){ const q=Math.max(0,hf(buf[s+k]))*1.5*vg*(k===2?.86:1), t=(q*(2.51*q+.03))/(q*(2.43*q+.59)+.14); D[o+k]=255*Math.pow(Math.min(1,Math.max(0,t)),1/2.2); } D[o+3]=255; }
      if(j<h) return void setTimeout(slice,0);
      x.putImageData(im,0,0); x.font='700 17px "Courier New",monospace'; x.textAlign='right'; x.shadowColor='#ff3c00'; x.shadowBlur=7; x.fillStyle='#ffb347'; x.fillText("'97  DAY "+day,w-14,h-14); done(c); };
    R.readRenderTargetPixelsAsync(RT,0,0,w,h,buf).then(slice).catch(err=>{ console.warn('kevin: no photo',err); done(null); }); return c; }
  catch(err){ console.warn('kevin: no photo',err); done(null); return null; } }
const pick=a=>a[Math.floor(Math.random()*a.length)];
export function chat(G,who,text,o){ try{ if(typeof G.chat==='function') G.chat(who,text,o); else if(G.meeting&&G.meeting.chat) G.meeting.chat(who,text); }catch(_){ } }
const someone=G=>{ const l=(G.chat&&G.chat.alive?G.chat.alive():[]).filter(i=>i!==(G.emp&&G.emp.def.id)); return l.length?pick(l):null; };
const FKS={ shR:[-1.72,0,-.32], elR:[-.3,0,0], shL:[-.75,0,.3], elL:[-1.15,0,0], spine:[-.1,.1,0], chest:[-.05,.1,0], head:[-.12,-.16,.14] };
function* selfie(G,e,AI){ const K=e.k; K.shot=1; K.pose='selfie'; bark(G,e,'selfie'); const b=()=>Math.atan2(G.boss.pos.x-e.pos.x,G.boss.pos.z-e.pos.z); let done=0;
  try{ if(!G.headless){ e.rig.pose&&e.rig.pose(FKS,.28); e.rig.mood&&e.rig.mood('happy'); }
    for(let t=0;t<1.9;t+=AI.dt){ const y=b()+Math.PI-.3; e.yaw+=Math.atan2(Math.sin(y-e.yaw),Math.cos(y-e.yaw))*Math.min(1,AI.dt*9);
      if(!done&&t>1.15){ done=1; mem(G).selfies++; G.sfx('camera-shutter',{pos:e.pos,vol:1}); G.flash&&G.flash('#ffffff',.22); const id=e.def.id, c=snap(G,e,c=>{ chat(G,id,pick(['first week!!','me and the boss :D','new job new me']),{now:1,...(c?{kind:'clip',frames:[c]}:{})}); const w=someone(G); if(w) chat(G,w,pick(['Kevin. Behind you.','Kevin NO','please crop me out next time','he is RIGHT behind you','ok that is a good one though']),{delay:.7}); }); G.bus.emit('kevin',{what:'selfie',emp:e,photo:c}); }
      yield; } }
  finally{ K.shot=0; K.pose=null; if(!G.headless&&e.rig){ e.rig.mood&&e.rig.mood('scared'); unpose(G,e); } } }

/* ---------------------------------------------------------------- everything that moves on him (browser only, called by src/systems/kevin.js) */
const _up=new THREE.Vector3(0,1,0), _f=new THREE.Vector3(), _qp=new THREE.Quaternion(), _q2=new THREE.Quaternion();
export function kevinVisuals(G,e,dt){
  const r=e.rig, V=r&&r.kevin; if(!V||!V.umb) return; const K=e.k||(e.k={}), t=(V.t=(V.t||0)+dt), caf=K.caf||0;
  // umbrella: closed <-> open <-> inside out
  const U=V.umb.userData, wo=K.umb==='open'?1:0, wf=K.umb==='broken'?1:0;
  U.open+=(wo-U.open)*Math.min(1,dt*(wo?26:14)); U.flip+=(wf-U.flip)*Math.min(1,dt*22);
  const m=U.cloth.morphTargetInfluences; m[0]=U.open*(1-U.flip)*(1+.06*Math.sin(t*31)*U.open); m[1]=U.flip*(1+(wf?.05*Math.sin(t*9):0));
  // the coffee never spills: the tray stays level, whatever he does
  if(V.tray&&V.tray.parent){ V.tray.parent.getWorldQuaternion(_qp).invert(); const yaw=e.yaw!=null?e.yaw:r.root.rotation.y; _q2.setFromAxisAngle(_up,yaw+Math.sin(t*2.1)*.12);
    V.tray.quaternion.copy(_qp).multiply(_q2); V.tray.position.set(0,0,0).applyQuaternion(_qp); _f.set(0,.05,.03).applyQuaternion(V.tray.quaternion); V.tray.position.copy(_f);
    const sip=e.state==='heal'&&e.t<1.12; V.tray.visible=K.tray!==false&&!sip; if(V.cup) V.cup.visible=sip; if(V.cam){ V.cam.visible=K.pose==='selfie'; V.umb.visible=K.pose!=='selfie'; } const left=K.cups==null?3:K.cups; V.tray.userData.cups.forEach((c,i)=>{ c.visible=i===3?!(K.latte&&(e.state!=='attack'||!e.cur||e.cur.m.id!=='latte'||e.t>.62)):i>=3-left; if(caf) c.position.y=.03+Math.abs(Math.sin(t*37+i*2))*.004*caf; }); }
  // propeller: idles, whirrs when he rolls, howls on coffee
  const H=V.hat.userData, roll=e.rolling||e.state==='roll'||e.act==='roll', w=(K.crash>0?.4:3)+caf*15+(roll?42:0)+(K.over>0?60:0);
  H.w+=(w-H.w)*Math.min(1,dt*6); H.prop.rotation.y+=H.w*dt; H.disc.material.opacity=cl((H.w-18)/60,0,.5);
  // rubber duck on a string
  const D=V.pack.userData.duck; if(e.vel||e.pos){ const p=e.pos||r.root.position; V.lp=V.lp||p.clone(); const sp=Math.min(9,p.distanceTo(V.lp)/Math.max(dt,.001)); V.lp.copy(p); D.rotation.set(Math.sin(t*9)*.05*sp,0,Math.sin(t*7.3)*.06*sp); }
  // too much coffee: he vibrates
  if(caf&&r.j&&dt>0){ const a=.012*caf*(K.over>0?2.4:1); r.j.head.rotation.z+=Math.sin(t*71)*a; r.j.chest.rotation.y+=Math.sin(t*63+1)*a*.6; }
  // balloons
  if(!V.balloons&&K.nBal){ V.balloons=new Balloons(G,K.nBal); r.back.getWorldPosition(_a); V.balloons.place(_a); }
  if(V.balloons&&!V.balloons.free){ r.root.updateWorldMatrix(true,true); r.back.getWorldPosition(_a); _a.y+=.28; V.balloons.update(dt,_a); }
}

export default {
  id:'intern', order:1, hint:'He rolls the moment your arm goes up. Keep the button held, and let go when he has rolled.', name:'KEVIN', title:'Intern, day three', years:0.01,
  hp:100, stamina:88, heals:3, healAmount:.15, gasp:1.7, forces2:false, kevin:true, voice:'will', how:'nervous, eager',
  skill:{ react:.36, dodge:.30, greed:.5, spacing:4.6, aggression:.62, whiff:.32, learn:.15, through:.1, hold:.05, healAt:.5, healDist:4, reserve:6 },

  // stands there like a waiter who has been handed a sword
  anim:{ stance:{ hip:[0,-.06,0], rot:[0,-16,0], spine:[9,0,0], R:[.02,-.6,.45], Rw:[.12,.78,.6], L:[.16,-.3,.56], Lw:[0,.35,.93], Le:[.5,-.85,-.1], fL:[.11,0,.14], fLr:[0,-6], fR:[-.13,0,-.15], fRr:[0,-26] }, bounce:1.5, energy:1.35, slouch:.15 },
  look(G,rig){
    dressKevin(G,rig); if(G.headless||typeof document==='undefined') return;
    const umb=buildUmbrella(), tray=buildTray(), hat=buildBeanie(), pack=buildPack();
    rig.gripR&&rig.gripR.add(umb); rig.gripL&&rig.gripL.add(tray); (rig.headTop||rig.j.head).add(hat); hat.position.set(0,-.03,-.004); hat.rotation.set(-.1,0,.07); (rig.back||rig.j.chest).add(pack);
    const cup=new THREE.Mesh(tray.userData.cups[0].geometry,tray.userData.cups[0].material); cup.position.set(0,-.07,0); cup.visible=false; cup.castShadow=true; rig.gripL&&rig.gripL.add(cup);
    const cam=new THREE.Mesh(geoOnce('cam',()=>bake([[new THREE.BoxGeometry(.115,.068,.034),'#ffd21f'],[new THREE.BoxGeometry(.117,.03,.036),'#1f8f94'],[new THREE.CylinderGeometry(.017,.017,.012,16),'#15181d',[0,.002,.02],[Math.PI/2,0,0]],[new THREE.BoxGeometry(.028,.018,.006),'#fdfdf4',[.036,.022,.018]],[new THREE.CylinderGeometry(.006,.006,.008,10),'#e2453c',[-.036,.038,0]]])),std('vc',{})); cam.visible=false; cam.position.set(0,.03,0); rig.gripR&&rig.gripR.add(cam);
    rig.kevin={umb,tray,hat,pack,cup,cam,balloons:null};
  },

  moves:[
    { id:'poke',  type:'light', range:1.9, windup:.30, active:.10, recover:.34, dmg:13, stamina:10, chain:'poke2', anim:'thrust', lunge:1.1 },
    { id:'poke2', range:1.9, windup:.24, active:.10, recover:.40, dmg:13, stamina:11, chain:'bonk',  anim:'slash2', lunge:.9 },
    { id:'bonk',  type:'heavy', range:2.0, windup:.66, active:.12, recover:.85, dmg:26, stamina:18, anim:'heavy', lunge:1.2, w:.35 },
    { id:'runin', type:'run', range:2.2, min:3, windup:.42, active:.14, recover:.62, dmg:18, stamina:15, anim:'running', lunge:4.2, w:.9 },
    // he pokes the air: too far away, by a metre, every time
    { id:'air',   range:1.4, windup:.28, active:.10, recover:.5, dmg:10, stamina:13, chain:'air2', anim:'slash1', w:0, when:()=>0 },
    { id:'air2',  range:1.4, windup:.24, active:.10, recover:.6, dmg:10, stamina:14, anim:'slash2' },
    // the fourth cup says BOSS. It was always for you
    { id:'latte', type:'special', range:15, min:4.5, windup:.62, active:.1, recover:.5, dmg:24, stamina:12, anim:'throw', w:0, when:()=>0, proj:{ speed:17, r:.4, dmg:24, mesh:G=>{ const t=buildTray(), c=t.userData.cups[3]; const h=new THREE.Group(); c.position.set(0,-.07,0); h.add(c); h.scale.setScalar(1.7); return h; } } },
    { id:'selfie', w:0, when:()=>0, stamina:0, windup:.1, recover:.1, *run(G,e,AI){ yield* selfie(G,e,AI); } },
  ],

  /* ---- the way he plays: PANIC. Not the shared reflexes, his own thumb. x = what he has learned over all your runs */
  start(G,e){ e.k={ cups:3, caf:0, umb:'ok', over:0, crash:0, panic:0, gapT:0, flinchAt:0, twitch:2.5, x:0, nBal:Math.min(10,1+mem(G).beaten), rolled:0 }; e.noReflex=true; },
  update(G,e,dt){
    const K=e.k, rnd=G.rng||Math.random; if(!K.set) setup(G,e);
    const x=K.x, d=Math.hypot(G.boss.pos.x-e.pos.x,G.boss.pos.z-e.pos.z);
    // coffee
    if(K.over>0){ K.over-=dt; e.st=Math.max(e.st,40); e.speedMul=1.62; if(K.over<=0){ K.crash=3.2; e.speedMul=1; K.panic=0; e.stagger&&e.stagger(3.2,{anim:'exhausted'}); e.st=0; bark(G,e,'crash'); G.bus.emit('kevin',{what:'crash',emp:e}); } }
    else if(K.crash>0){ K.crash-=dt; if(e.state!=='hurt'&&e.state!=='down') K.crash=0; }
    else e.speedMul=1+K.caf*.11;
    // the umbrella: no breath left and something is coming down on him
    if(K.umb==='ok'&&(e.state==='exhausted'||(e.st<8&&e.state==='free'))&&K.crash<=0){ const th=incoming(G,e,.75); if(th&&rnd()<.4){ K.umb='open'; K.umbT=1.5; posed(G,e,COWER,.12); e.yaw=Math.atan2(G.boss.pos.x-e.pos.x,G.boss.pos.z-e.pos.z); G.sfx('umbrella-open',{pos:e.pos,vol:.8}); } }
    if(K.umb==='open'&&((K.umbT-=dt)<=0||(e.state!=='exhausted'&&e.state!=='free'&&e.state!=='hurt'))){ K.umb='ok'; unpose(G,e); }
    if(e.state==='dead'||K.crash>0) return;
    // something moved -> roll. Then roll again. Then roll, to be safe.
    if(K.flinchAt&&G.t>=K.flinchAt){ K.flinchAt=0; K.panic=Math.max(K.panic,1+Math.floor(rnd()*rnd()*4.2*(1-x)+.2)); K.brave=0; }
    if(!K.panic&&!K.flinchAt){ const th=incoming(G,e,.6-.25*x); if(th&&th!==K.lastTh&&!(K.brave>0&&rnd()<.9)){ K.lastTh=th; if(rnd()>.12) K.flinchAt=G.t+Math.max(.05,e.skill.react*.6+(rnd()-.5)*.24*(1-x)); } }
    K.brave=Math.max(0,(K.brave||0)-dt); if(K.was&&!K.panic&&e.state==='free'){ K.was=0; if(rnd()<.8) K.brave=2.8; } if(K.panic) K.was=1;
    if((K.twitch-=dt)<=0){ K.twitch=3+rnd()*4+x*9; if(d<8&&e.state==='free'&&rnd()<.8-x) K.panic=Math.max(K.panic,1+(rnd()<.3?1:0)); }
    if(K.panic>0&&(e.state==='free'||(e.state==='roll'&&e.t>.42)||(e.state==='attack'&&e.cur&&e.t>e.cur.m.windup+.1))){
      e.pad.light=e.pad.heavy=e.pad.special=e.pad.heal=false; e.pad.move=null;
      if((K.gapT-=dt)<=0){ K.gapT=e.state==='roll'?.3:.04+rnd()*.1; if(e.st<=5&&K.over<=0){ K.panic=0; } else { const v=rollDir(G,e,x); e.pad.mx=v[0]; e.pad.mz=v[1]; e.pad.dodge=true; e.interrupted=true; K.panic--; K.rolled++; } } }
  },
  onBossAttack(G,e,d){ const K=e.k; if(!K||K.crash>0) return; const rnd=G.rng||Math.random, D=Math.hypot(G.boss.pos.x-e.pos.x,G.boss.pos.z-e.pos.z);
    // rolls when the arm goes UP, not when it comes down: that is why a held blow always gets him
    if(K.brave>0&&rnd()<.75) return; if(D<9.5&&rnd()<.86-K.x*.62) K.flinchAt=G.t+Math.max(.12,e.skill.react+(rnd()-.5)*.4*(1-K.x)); },
  onHurt(G,e,dmg,o){ const K=e.k; if(!K) return; o=o||{};
    if(K.umb==='open'&&!o.unblockable&&!o.grab&&!o.dot){ const from=o.from||G.boss.pos, a=Math.atan2(from.x-e.pos.x,from.z-e.pos.z), off=Math.abs(Math.atan2(Math.sin(a-e.yaw),Math.cos(a-e.yaw)));
      if(off<1.9){ K.umb='broken'; mem(G).umbrellas++; e.vel.x=-Math.sin(a)*13; e.vel.z=-Math.cos(a)*13; e.stagger&&e.stagger(.8); e.vel.x=-Math.sin(a)*13; e.vel.z=-Math.cos(a)*13; e.inv=.35; G.sfx('umbrella-flip',{pos:e.pos,vol:1}); G.fx.spawn('sparks',{x:e.pos.x,y:1.3,z:e.pos.z},{n:14,color:'#e8f6f5'}); bark(G,e,'umbrella'); G.bus.emit('kevin',{what:'umbrella',emp:e}); return 'negate'; } }
    if(K.shot){ K.shot=0; G.bus.emit('kevin',{what:'photobomb',emp:e}); }
    K.ouch=1; const rnd=G.rng||Math.random; if(rnd()<.8-K.x) K.panic=2; },
  onHit(G,e,m){ if(m&&m.id==='latte'){ G.fx.spawn('sparks',{x:G.boss.pos.x,y:1.9,z:G.boss.pos.z},{n:30,color:'#7a4a24',size:.7}); G.bus.emit('kevin',{what:'latte',emp:e}); chat(G,someone(G),pick(['did he just give him the coffee','two sugars','that was his ACTUAL order']),{delay:.5}); } },
  onHealed(G,e){ const K=e.k; K.cups=Math.max(0,K.cups-1); K.caf++; e.skill.react=Math.max(.2,e.skill.react-.03); if(K.caf>=3){ K.over=6.5; G.bus.emit('kevin',{what:'overload',emp:e}); } },
  end(G,e){ const V=e.rig&&e.rig.kevin; if(V&&V.balloons&&!V.balloons.free){ V.balloons.dispose(); V.balloons=null; } },

  *brain(G,e,AI){
    const K=e.k, rnd=AI.rnd, x=K.x, B=G.boss, hpK=e.hp/e.maxHp;
    if(!K.hello){ K.hello=1; yield* AI.approach(6.5,{sprint:false,max:1.4}); e.play&&e.play('wave',.9); yield* AI.wait(.55); return; }
    // too much coffee: zigzag, three times too fast, hits everything
    if(K.over>0){ yield* AI.strafe(.16+rnd()*.2,rnd()<.5?1:-1,{run:true,sprint:true,dist:2.4,watch:false}); if(AI.gap()<4){ yield* AI.approach(1.2,{max:.4,sprint:true}); yield* AI.combo(2+Math.floor(rnd()*2),'poke'); } return; }
    // it hurt, so he drinks. Right here. In front of you.
    if(e.heals>0&&((K.ouch&&rnd()<.8-x*.6)||hpK<.35)){ K.ouch=0; if(rnd()<.18+x) yield* AI.retreat(5+x*6,{max:1.6}); yield* AI.heal(); return; } K.ouch=0;
    // the picture for his mum
    if(!K.pic&&K.t0&&G.t-K.t0>9&&AI.gap()>4.5&&!B.cur&&rnd()<.3){ K.pic=1; yield* AI.move('selfie'); return; }
    // it worked! so now he is a hero, for two seconds
    if(K.brave>0||(AI.opening()>.2&&rnd()<.85)){ if(yield* AI.approach(1.2,{max:2.2,sprint:e.st>14})){ yield* AI.combo(2+Math.floor(rnd()*2),rnd()<.2?'bonk':'poke'); K.brave=0; if(rnd()<.5) K.panic=1; } return; }
    const g=AI.gap();
    // you keep away? then you get yours
    if(!K.latte&&K.t0&&G.t-K.t0>7&&g>5&&g<14&&rnd()<.45){ K.latte=1; bark(G,e,'latte'); yield* AI.move('latte'); return; }
    if(rnd()<.17*(1-x)&&g<6.5&&g>2.6){ yield* AI.approach(2.7,{max:.7}); yield* AI.combo(1+Math.floor(rnd()*2),'air'); return; }
    if(rnd()<.72+x*.1&&e.st>26){ if(g>3.6&&g<6.4&&rnd()<.55){ yield* AI.move('runin'); } else if(yield* AI.approach(1.2,{max:1.8})) yield* AI.combo(1+Math.floor(rnd()*(2.4-x)),'poke'); if(rnd()<.6) K.panic=1; return; }
    // lost: walks in curves, stops, looks for the tutorial
    if(rnd()<.2) { e.play&&rnd()<.5&&e.play('taunt',.8); yield* AI.wait(.25+rnd()*.3*(1-x)); } else yield* AI.strafe(.35+rnd()*.7,rnd()<.7?1:-1,{dist:4+rnd()*2.4});
  },

  lines:{
    enter:['Hi! Is this the onboarding?','Nobody gave me a login. So I brought coffee.','Day three! Where do I put the coffees?'],
    hit:['Is this in the job description?','Ow! Do we have dental?','I am not even paid!'],
    land:['I did a thing! Did anybody see that?','Is this what they call synergy?'],
    dodge:['I panicked and it worked!','Rolling! Rolling! Still rolling!','They said I should be agile!'],
    heal:['This one was for Brenda.','Oat milk. Come on, oat milk.','Third coffee. I can hear colors.'],
    exhausted:['Time out. Can we do a time out?','I need to sit down. Where do I sit?'],
    lowhp:['Is it too late to do my thesis instead?'],
    taunt:['Is there a tutorial?','Can I put this on my resume?','Could you do that again, but slower?','My mentor left. Are you my mentor?'],
    phase2:['Nobody mentioned this at the interview!'],
    umbrella:['That was the company umbrella!'],
    latte:['This one is yours. Extra hot.'],
    crash:['I am crashing. I am so crashing.'],
    selfie:['Selfie with the boss! First week!'],
    prepared:['I watched a tutorial. All nine hours.'],
    die:['So, do I still get the tote bag?','Best three days of my life.'],
    win:['Hi everyone. Quick update. I am the boss now?','Does anybody know how the printer works?'],
  },
};
