// WORDART (s47) - slam / forward, phase 2.
// He types a word at them, in the ugliest effect the program ever had. Every letter is 3.6 m of extruded rainbow.
//  1. TYPE     a caret blinks where they'll be, a letter drops on it, again and again, in the rhythm of somebody typing. The letters stay standing.
//  2. JUSTIFY  (on release: hold to let them wait) all letters skid across the floor into one word, bent around the employee.
//  3. TOPPLE   the word falls over inwards like dominoes. Stick left/right on release = which end goes first, stick back = the whole word at once.
//  4. !        the exclamation mark comes down on whoever found the hole in the middle, and its dot rolls after them.
// The word is about them: their name, what they just did, or how the fight is going.
import * as THREE from 'three';

const H=3.6, DEEP=.3;                       // cap height in m, depth as part of the height
const R=5.0, SPAN=2.45;                     // radius and opening of the arc the word stands on

// ---- a heavy block alphabet, drawn by hand on a 100-unit cap height ------------------------------------------------
const GLYPH={
A:['M0,0L33,100L63,100L96,0L68,0L62,20L34,20L28,0Z','M40,41L56,41L48,70Z'],
B:['M0,0L0,100L48,100Q80,100,80,74Q80,58,66,52Q84,46,84,27Q84,0,50,0Z','M26,60L26,80L44,80Q54,80,54,70Q54,60,44,60Z','M26,20L26,41L46,41Q57,41,57,30.5Q57,20,46,20Z'],
C:['M84,36Q80,-2,44,-2Q0,-2,0,50Q0,102,44,102Q80,102,84,66L58,62Q56,80,44,80Q27,80,27,50Q27,20,44,20Q56,20,58,38Z'],
D:['M0,0L0,100L40,100Q86,100,86,50Q86,0,40,0Z','M27,22L27,78L38,78Q59,78,59,50Q59,22,38,22Z'],
E:['M0,0L0,100L72,100L72,77L27,77L27,62L66,62L66,40L27,40L27,23L73,23L73,0Z'],
F:['M0,0L0,100L70,100L70,77L27,77L27,60L64,60L64,37L27,37L27,0Z'],
G:['M88,8Q70,-2,47,-2Q0,-2,0,50Q0,102,48,102Q84,102,88,70L61,66Q58,80,47,80Q28,80,28,50Q28,19,48,19Q56,19,63,23L63,35L46,35L46,55L88,55Z'],
H:['M0,0L0,100L27,100L27,63L57,63L57,100L84,100L84,0L57,0L57,39L27,39L27,0Z'],
I:['M0,0L0,100L30,100L30,0Z'],
J:['M0,34L26,38Q26,20,35,20Q44,20,44,36L44,100L71,100L71,34Q71,-2,36,-2Q0,-2,0,34Z'],
K:['M0,0L0,100L27,100L27,63L54,100L86,100L54,60L88,0L57,0L36,38L27,27L27,0Z'],
L:['M0,0L0,100L27,100L27,24L70,24L70,0Z'],
M:['M0,0L0,100L36,100L52,46L68,100L104,100L104,0L79,0L79,70L60,0L44,0L25,70L25,0Z'],
N:['M0,0L0,100L27,100L59,44L59,100L85,100L85,0L59,0L26,57L26,0Z'],
O:['M46,-2Q0,-2,0,50Q0,102,46,102Q92,102,92,50Q92,-2,46,-2Z','M46,20Q64,20,64,50Q64,80,46,80Q28,80,28,50Q28,20,46,20Z'],
P:['M0,0L0,100L46,100Q84,100,84,67Q84,33,46,33L27,33L27,0Z','M27,54L27,79L42,79Q57,79,57,66.5Q57,54,42,54Z'],
Q:['M46,-2Q0,-2,0,50Q0,102,46,102Q92,102,92,50Q92,30,84,16L94,4L78,-10L66,3Q57,-2,46,-2Z','M46,20Q64,20,64,50Q64,80,46,80Q28,80,28,50Q28,20,46,20Z'],
R:['M0,0L0,100L48,100Q86,100,86,70Q86,48,66,41L90,0L59,0L39,37L27,37L27,0Z','M27,56L27,79L44,79Q59,79,59,67.5Q59,56,44,56Z'],
S:['M0,30L26,33Q28,19,43,19Q56,19,56,29Q56,36,44,39L30,43Q3,51,3,73Q3,102,42,102Q78,102,81,72L55,70Q53,81,41,81Q30,81,30,73Q30,67,41,64L56,60Q84,52,84,29Q84,-2,43,-2Q2,-2,0,30Z'],
T:['M26,0L26,77L0,77L0,100L80,100L80,77L54,77L54,0Z'],
U:['M0,100L27,100L27,36Q27,20,42,20Q57,20,57,36L57,100L84,100L84,36Q84,-2,42,-2Q0,-2,0,36Z'],
V:['M0,100L29,100L47,32L65,100L94,100L62,0L32,0Z'],
W:['M0,100L27,100L38,38L52,100L76,100L90,38L101,100L128,100L106,0L78,0L64,60L50,0L22,0Z'],
X:['M0,0L31,52L2,100L33,100L48,72L63,100L93,100L64,52L95,0L64,0L47,31L30,0Z'],
Y:['M30,0L30,38L-2,100L28,100L44,64L60,100L90,100L58,38L58,0Z'],
Z:['M0,0L0,22L43,77L3,77L3,100L80,100L80,78L37,23L81,23L81,0Z'],
'!':['M6,34L0,104L34,104L28,34Z'],
};
const trace=(path,str)=>{for(const m of str.matchAll(/([MLQZ])([^MLQZ]*)/g)){const n=(m[2].match(/-?\d+(?:\.\d+)?/g)||[]).map(v=>v/100);
  if(m[1]==='M')path.moveTo(n[0],n[1]);else if(m[1]==='L')path.lineTo(n[0],n[1]);else if(m[1]==='Q')path.quadraticCurveTo(n[0],n[1],n[2],n[3]);else path.closePath();}return path;};

const glyphs=new Map();                     // letter -> {geo, w}: built once, kept
function glyph(ch){let g=glyphs.get(ch);if(g)return g;
  const src=GLYPH[ch]||GLYPH.I,s=trace(new THREE.Shape(),src[0]);
  for(let i=1;i<src.length;i++)s.holes.push(trace(new THREE.Path(),src[i]));
  const geo=new THREE.ExtrudeGeometry(s,{depth:DEEP,curveSegments:7,bevelEnabled:true,bevelThickness:.025,bevelSize:.02,bevelOffset:-.02,bevelSegments:2});
  geo.computeBoundingBox();const b=geo.boundingBox,w=b.max.x-b.min.x;
  geo.translate(-(b.min.x+w/2),0,-DEEP/2);geo.clearGroups();
  const p=geo.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/w+.5;uv[i*2+1]=p.getY(i);}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));geo.computeBoundingSphere();
  g={geo,w};glyphs.set(ch,g);return g;}

// ---- the effect gallery: everybody has seen these on a birthday sign in the kitchen --------------------------------
const STYLES=[
  {id:'rainbow',dir:'x',stops:['#a01bff','#ff1f5a','#ff8a00','#ffe600','#27e04a','#12c8ff','#4a4cff'],side:'#5b5f78',glow:.42},
  {id:'sunset', dir:'y',stops:['#ff2a00','#ff7a00','#ffd400','#fff7b0'],side:'#8a2400',glow:.38},
  {id:'ocean',  dir:'y',stops:['#0a2bd6','#1290ff','#7fe9ff','#ffffff'],side:'#081a66',glow:.34},
  {id:'grape',  dir:'y',stops:['#ff3df2','#8a1bff','#35d6ff','#d8ffb0'],side:'#2b0a5e',glow:.42},
  {id:'chrome', dir:'y',stops:['#1b2030','#c9d6e8','#38435c','#ffffff','#8fa3c4'],side:'#3a4258',glow:.16,metal:.9},
];
let U=null;                                 // shared uniforms of the one material
let MAT=null,CARET=null,GRAB=null,LINE=null;
function materials(){if(MAT)return;
  U={uTex:{value:null},uSide:{value:new THREE.Color('#444')},uGlow:{value:.4},uGone:{value:0},uSel:{value:0}};
  for(const s of STYLES){const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');
    const g=s.dir==='x'?x.createLinearGradient(0,0,128,0):x.createLinearGradient(0,128,0,0);
    s.stops.forEach((k,i)=>g.addColorStop(i/(s.stops.length-1),k));x.fillStyle=g;x.fillRect(0,0,128,128);
    if(s.dir==='x'){const l=x.createLinearGradient(0,0,0,128);l.addColorStop(0,'rgba(255,255,255,.45)');l.addColorStop(.45,'rgba(255,255,255,0)');l.addColorStop(1,'rgba(40,0,80,.35)');x.fillStyle=l;x.fillRect(0,0,128,128);}
    s.tex=new THREE.CanvasTexture(c);s.tex.colorSpace=THREE.SRGBColorSpace;s.tex.anisotropy=4;}
  U.uTex.value=STYLES[0].tex;
  MAT=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.32,metalness:.12});
  MAT.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 waUv;varying vec2 vWa;varying float vFront;varying vec3 vWaW;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWa=waUv;vFront=smoothstep(.55,.8,abs(normal.z));')
      .replace('#include <project_vertex>','#include <project_vertex>\nvWaW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uTex;uniform vec3 uSide;uniform float uGlow,uGone,uSel;varying vec2 vWa;varying float vFront;varying vec3 vWaW;
float waH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`)
      .replace('#include <color_fragment>',`vec3 waC=texture2D(uTex,clamp(vWa,.01,.99)).rgb;
float waN=waH(floor(vWaW*5.));if(waN<uGone)discard;
diffuseColor.rgb=mix(uSide*(.55+.6*vWa.y),waC,vFront);`)
      .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=mix(uSide*.12,waC*uGlow,vFront);
totalEmissiveRadiance+=vec3(.25,.55,1.)*uSel*.5+vec3(1.,.95,.8)*step(waN,uGone+.09)*step(.001,uGone)*2.5;`);};
  MAT.customProgramCacheKey=()=>'wordart1';
  CARET=new THREE.MeshBasicMaterial({color:new THREE.Color(2.2,2.4,2.8),transparent:true,opacity:.95,depthWrite:false,fog:false});
  GRAB=new THREE.MeshBasicMaterial({color:0xffffff});LINE=new THREE.MeshBasicMaterial({color:0xdfe8ff,transparent:true,opacity:.85,depthWrite:false});}

// ---- the word as a thing in the room. Everything in it is a function of its own clock, so it can outlive the attack. ---
const out3=k=>1-Math.pow(1-k,3), clamp=(v,a,b)=>v<a?a:v>b?b:v;
let live=null;                              // one word at a time
class Word{
  constructor(G,text,style){this.G=G;this.T=0;this.text=text;this.L=[];this.end=1e9;this.sel=0;this.style=style;
    this.root=new THREE.Group();this.root.name='wordart';
    if(!G.headless){materials();U.uTex.value=style.tex;U.uSide.value.set(style.side);U.uGlow.value=style.glow;U.uGone.value=0;U.uSel.value=0;MAT.metalness=style.metal??.12;MAT.roughness=style.metal?.18:.32;}
    const chars=[...text].filter(c=>c!==' '),n=chars.length;let i=0;
    for(const ch of text){if(ch===' '){this.L[this.L.length-1].gap=.42;continue;}
      const g=GLYPH[ch]?ch:'I',w=G.headless?.8:glyph(g).w;
      const l={ch:g,w,i,n,gap:.07,land:1e9,slide:1e9,slideEnd:1e9,fall:1e9,hit:1e9,x:0,z:0,yaw:0,x1:0,z1:0,yaw1:0,tall:1+.3*Math.sin(Math.PI*(i+.5)/n),sx:1,landed:false,down:false};
      if(!G.headless)this.mesh(l,i,n);this.L.push(l);i++;}
    if(!G.headless){this.caret=new THREE.Group();const bar=new THREE.Mesh(box(),CARET);bar.scale.set(.09,H*1.06,.09);bar.position.y=H*.53;
      const a=new THREE.Mesh(box(),CARET);a.scale.set(.62,.09,.09);a.position.y=.05;const b=a.clone();b.position.y=H*1.06;this.caret.add(bar,a,b);this.caret.visible=false;this.root.add(this.caret);
      this.frame=new THREE.InstancedMesh(box(),GRAB,12);this.frame.visible=false;this.frame.frustumCulled=false;this.root.add(this.frame);
      G.scene.add(this.root);}
    if(live&&live!==this)live.kill();live=this;}
  mesh(l,i,n){const base=glyph(l.ch).geo,g=new THREE.BufferGeometry();g.index=base.index;g.attributes={...base.attributes};
    const s=base.attributes.uv.array,uv=new Float32Array(s.length);for(let k=0;k<s.length;k+=2){uv[k]=(i+s[k])/n;uv[k+1]=s[k+1];}
    g.setAttribute('waUv',new THREE.BufferAttribute(uv,2));g.boundingSphere=base.boundingSphere;
    const m=new THREE.Mesh(g,MAT);m.castShadow=true;m.receiveShadow=true;m.position.z=-DEEP*H/2;m.scale.setScalar(H);
    l.pivot=new THREE.Group();l.pivot.position.z=DEEP*H/2;l.pivot.add(m);l.g=new THREE.Group();l.g.add(l.pivot);l.g.visible=false;l.m=m;this.root.add(l.g);}
  // the caret goes there and the letter comes down on it after `delay`
  drop(i,x,z,yaw,delay){const l=this.L[i];l.x=x;l.z=z;l.yaw=yaw;l.gLand=this.G.t+delay;l.land=this.T+delay;l.t0=delay;this.cx=x;this.cz=z;this.cyaw=yaw;this.cT=this.T;}
  // where every letter belongs in the finished word, bent around cx,cz, readable from the boss
  layout(cx,cz,yaw){const L=this.L;this.lx=cx;this.lz=cz;this.lyaw=yaw;let W=0;for(const l of L)W+=l.w+l.gap;W-=L[L.length-1].gap;
    const span=Math.min(SPAN,W*.52),k=span*R/W;let a=-span/2;const f={x:Math.sin(yaw),z:Math.cos(yaw)},r={x:-Math.cos(yaw),z:Math.sin(yaw)},A=this.G.arena;
    for(const l of L){const half=l.w*k/R/2;a+=half;const c=Math.cos(a),s=Math.sin(a),ux=f.x*c+r.x*s,uz=f.z*c+r.z*s;
      l.x1=clamp(cx+ux*R,-A.hx+.6,A.hx-.6);l.z1=clamp(cz+uz*R,-A.hz+.6,A.hz-.6);l.yaw1=Math.atan2(cx-l.x1,cz-l.z1);l.wide=l.w*k;l.sx=k/H;a+=half+l.gap*k/R;}}
  point(p,yaw){this.cx=p.x;this.cz=p.z;this.cyaw=yaw+Math.PI;this.cT=this.T;}
  dust(l){const f=this.G.fx,s=Math.sin(l.yaw1),c=Math.cos(l.yaw1);for(let k=1;k<4;k+=1.3)f.spawn('dust',{x:l.x1+s*k,y:.15,z:l.z1+c*k},{n:6,size:1.1,color:0xcfe4ff});}
  justify(dur){for(const l of this.L){if(l.knocked)continue;l.gSlide=this.G.t;l.slide=this.T;l.slideEnd=this.T+dur;}this.boxT=this.T;}
  // letters are furniture as long as they stand: people have to go round them, and he can run into one and knock it over
  solid(b,knock){const e=this.G.emp,t=this.G.t;for(const l of this.L){if(l.bang||!(t>l.gLand+.04)||t>(l.gFall??1e9)||l.knocked)continue;if(l.gSlide!=null&&t<l.gSlide+.5&&t>l.gSlide)continue;
      const moved=l.gSlide!=null&&t>l.gSlide,x=moved?l.x1:l.x,z=moved?l.z1:l.z;
      if(e&&!e.grabbed&&e.hp>0){const dx=e.pos.x-x,dz=e.pos.z-z,d=Math.hypot(dx,dz);if(d<.95){const k=(.95-d)/(d||1);e.pos.x+=(d?dx:1)*k;e.pos.z+=dz*k;}}
      if(!moved&&l.gSlide==null){const dx=x-b.pos.x,dz=z-b.pos.z,d=Math.hypot(dx,dz);if(d<1.75&&(b.speed?.()||0)>1.6&&t>l.gLand+.3){l.knocked=true;l.yaw=Math.atan2(-dx,-dz);l.back=true;if(l.m){l.pivot.position.z*=-1;l.m.position.z*=-1;}l.fall=this.T;l.hit=this.T+.42;knock(l,Math.atan2(dx,dz),x,z);}}}}
  topple(i,delay,time){const l=this.L[i];l.gFall=this.G.t+delay-time;l.fall=this.T+delay-time;l.hit=this.T+delay;}
  update(dt){this.T+=dt;const T=this.T,G=this.G;if(G.headless)return;
    const gone=clamp((T-this.end)/.55,0,1);U.uGone.value=gone;if(gone>=1){this.kill();return;}
    this.sel+=((this.hold?1:0)-this.sel)*Math.min(1,dt*9);U.uSel.value=this.sel*(.6+.4*Math.sin(T*16));
    if(this.caret){const on=T-(this.cT??-9);this.caret.visible=this.cT!=null&&on<1.1&&(on<.3||(T*3.2)%1<.6);if(this.caret.visible){this.caret.position.set(this.cx,.03,this.cz);this.caret.rotation.y=this.cyaw;}}
    for(const l of this.L){const g=l.g;if(T<l.land-(l.t0||.5)){g.visible=false;continue;}g.visible=true;
      let x=l.x,z=l.z,yaw=l.yaw,y=0,sy=l.tall,sx=.62,rx=0,rz=0;
      if(T<l.land){const k=1-(l.land-T)/(l.t0||.5);y=17*(1-k*k);rz=(1-k)*((l.i&1)?.5:-.5);yaw+=(1-k)*1.6;sy*=1+.25*k;}
      else{const d=T-l.land;if(!l.landed){l.landed=true;this.onLand?.(l);}const q=Math.exp(-8*d)*Math.cos(30*d);sy*=1-.3*q;sx*=1+.22*q;}
      if(l.bang&&T>l.land+.1){const q=clamp((T-l.land-.1)/.24,0,1);y-=q*q*.34*H*l.tall;}      // the dot has rolled off: the bar drops to the floor
      if(this.hold&&T>l.land){rz+=Math.sin(T*47+l.i*2)*.022*this.sel;y+=Math.abs(Math.sin(T*31+l.i))*.05*this.sel;}
      if(T>l.slide){const k=clamp((T-l.slide)/(l.slideEnd-l.slide),0,1),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
        x+=(l.x1-x)*e;z+=(l.z1-z)*e;let dy=l.yaw1-yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));yaw+=dy*e;sx+=(l.sx-sx)*e;y+=Math.sin(k*Math.PI)*.35;rz+=Math.sin(k*Math.PI)*.16*((l.i<l.n/2)?1:-1);}
      if(T>l.fall){const k=clamp((T-l.fall)/(l.hit-l.fall),0,1);rx=k<1?Math.PI/2*Math.pow(k,2.4):Math.PI/2-Math.abs(Math.sin((T-l.hit)*17))*.13*Math.exp(-7*(T-l.hit));
        if(k>=1){const q=clamp((T-l.hit-.3)/.5,0,1);y-=q*q*(3-2*q)*DEEP*H*.8;}}        // printed into the floor, so nobody wades through them
      g.position.set(x,y,z);g.rotation.y=yaw;l.pivot.rotation.set(l.back?-rx:rx,0,rz);l.pivot.scale.set(sx,sy,1);}
    this.selection(T);
    const d=this.dot;if(d&&d.parent){d.getWorldPosition(V);const s=Math.hypot(V.x-d.px,V.z-d.pz);if(d.px!=null&&s<3&&s>1e-4){d.wheel.rotation.x+=s/.62;d.wheel.parent.rotation.y=Math.atan2(V.x-d.px,V.z-d.pz);}d.px=V.x;d.pz=V.z;}}
  // the frame with the eight little handles an object has when it's selected
  selection(T){const f=this.frame;if(!f)return;const t=T-(this.boxT??1e9);f.visible=t>0&&this.end>1e8;if(!f.visible)return;
    const L=this.L,a=L[0],b=L[L.length-1],k=out3(clamp(t/.3,0,1));let c=0;const cx=this.lx,cz=this.lz,w=R*1.28*k,h=H*1.42*k,yw=this.lyaw+Math.PI,cs=Math.cos(yw),sn=Math.sin(yw);
    const put=(u,v,sx,sy)=>{M.makeRotationY(yw);M.setPosition(cx+cs*u-Math.sin(this.lyaw)*-R*1.12,.1+v,cz-sn*u+Math.cos(this.lyaw)*R*1.12);S.set(sx,sy,.05);M.scale(S);f.setMatrixAt(c++,M);};
    for(const[u,v]of HANDLES)put(u*w,(v+1)/2*h,.24,.24);
    put(0,0,2*w,.035);put(0,h,2*w,.035);put(-w,h/2,.035,h);put(w,h/2,.035,h);f.count=c;f.instanceMatrix.needsUpdate=true;}
  finish(delay){this.end=Math.min(this.end,this.T+delay);if(this.G.headless&&live===this){live=null;this.dead=true;}}
  kill(){if(this.dead)return;this.dead=true;this.root.parent?.remove(this.root);for(const l of this.L)if(l.m){const g=l.m.geometry;g.attributes={waUv:g.attributes.waUv};g.index=null;g.dispose();}this.frame?.dispose();if(live===this)live=null;}
}
const V=new THREE.Vector3(),S=new THREE.Vector3(),M=new THREE.Matrix4(),HANDLES=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
let _box;const box=()=>_box||(_box=new THREE.BoxGeometry(1,1,1));

// words tick on their own: they go on falling while he is already doing the next thing
function hook(G){if(G._wordart)return;G._wordart=true;if(!G.headless)G.systems.push({id:'wordart',update(g,dt){live?.update(dt);}});
  G.bus.on('state',({to})=>{if(to!=='fight')live?.finish(0);});G.bus.on('empDead',()=>live?.finish(.4));
  G.bus.on('heal',()=>{seen.healed=G.t;});G.bus.on('exhausted',()=>{seen.gassed=G.t;});}

// ---- what he types ------------------------------------------------------------------------------------------------
const seen={healed:-99,gassed:-99,emp:null,used:0,last:''};
const STOCK=['FAREWELL','SYNERGY','TEAMWORK','GOODBYE','UPGRADE','LAST DAY','BE BOLD','DELETED','THANK YOU'];
const ABOUT={KEVIN:['BYE KEVIN','DAY THREE','NICE TRY'],BRADLEY:['NO DEAL','SOLD OUT','LOST LEAD'],RHONDA:['OFF TRACK','PARKED','NO ACTION'],DALE:['RESOLVED','REBOOT','TRY AGAIN'],
  PAM:['BAD FIT','EXIT TALK','GOODBYE'],SKIP:['SKIPPED','OFF BRAND','NO REACH'],TALLY:['WRITE OFF','PAST DUE','BALANCED'],JUSTINE:['CASE SHUT','OVERRULED','SIGNED'],CORA:['DENIED','OFFLINE','LOGGED OUT'],
  CONSTANCE:['ON HOLD','CALL BACK','REGRETS'],NIGHT:['GOOD NIGHT','LIGHTS OUT','SHIFT OVER'],TAYLOR:['PIVOT','NO BUDGET','NEXT STEPS'],PAT:['ENOUGH','FIVE PM','CLOCK OUT'],
  CONTRACTOR:['INVOICED','UNPAID','NET NINETY'],BOARD:['ADJOURNED','NO QUORUM','SEND HELP'],REPLACEMENT:['OUTDATED','ROLL BACK','BETA'],COPY:['PAPER JAM','OUT OF INK','DUPLICATE'],SCREEN:['YOU FROZE','MUTED','NO SIGNAL']};
function first(e){const t=String(e?.def?.name||e?.name||'').toUpperCase().split(/[^A-Z]+/).filter(w=>w.length>2&&!['THE','MRS','AND'].includes(w));return t[0]||'TEAM';}
function pickWord(G,b,e){const t=G.t,o=[];
  if(seen.emp!==e){seen.emp=e;seen.used=0;}
  seen.used++;
  const name=first(e);
  const own=ABOUT[name]||[];
  if(seen.used===1)return own[0]||(name.length<=5?'BYE '+name:name.slice(0,9));
  if(t-seen.healed<7)o.push('GET WELL','NO REFUND');
  if(t-seen.gassed<5)o.push('BURNOUT','OVERTIME');
  if(e&&e.hp<(e.maxHp||100)*.35)o.push('SO CLOSE','LAST DAY','ALMOST');
  if(b.hp<b.maxHp*.2)o.push('NOT FAIR','I AM FINE');
  if(own.length&&G.rng()<.55)o.push(...own.slice(1));
  const list=(o.length?o:STOCK).filter(w=>w!==seen.last);return G.pick(list.length?list:STOCK);}
const SAY={type:['Let me make this pop.','Bold choice.','This calls for a heading.','I made you a sign.'],
  go:['Justify.','Justify yourself.','Center. Align.'],bang:['With emphasis.','Exclamation mark.','And one of these.']};

const ICE=0xbfe6ff, NOW=0xff2d55;
export default {
  id:'wordart',name:'TITLE SLIDE',phase:2,btn:'heavy',dir:'f',cd:8,move:.5,
  desc:'Type a word at them, letter by letter, then tip it over.',
  tip:'Keep the button down: the word stands and waits while you fight on. Let go: it closes in and falls. Stick left/right = which end falls first, back = all at once.',
  // one letter, the caret and the handles, compiled while the game loads; the alphabet itself is cut out bit by bit afterwards
  prewarm(G){if(G.headless)return null;materials();const g=new THREE.Group(),w=glyph('O');const geo=w.geo.clone();geo.setAttribute('waUv',w.geo.attributes.uv);
    const m=new THREE.Mesh(geo,MAT);m.castShadow=m.receiveShadow=true;g.add(m,new THREE.Mesh(box(),CARET),new THREE.InstancedMesh(box(),GRAB,1));
    const rest=Object.keys(GLYPH);const next=()=>{const c=rest.pop();if(c){glyph(c);setTimeout(next,60);}};setTimeout(next,1500);return g;},
  *run(G,b,A){
    hook(G);
    if(!A.target)return;
    // --- windup: he rears up and clears his throat. The caret blinks where the first letter goes
    const e=A.target,text=pickWord(G,b,e);seen.last=text;
    const W=new Word(G,text,STYLES[seen.used===1?0:Math.floor(G.rng()*STYLES.length)]),n=W.L.length;
    A.pose('rear',.4);A.say(G.pick(SAY.type));A.track(2.4);A.sfx('clip-rise',{vol:.7});
    A.fork(function*(){while(!A.wound&&!W.dead){if(G.combat.run?.A!==A){W.kill();return;}W.point(A.predict(.36),A.angleTo());yield;}});
    yield* A.windup(.55,{keepTrack:true});
    if(!A.target){W.kill();return;}
    // never more than 60 from one word, however unlucky they are
    const all=[];let took=0;
    const cap=(d,g)=>Math.max(2,Math.min(d,(g==='type'?26:56)-took));
    const blow=o=>{const th=A.strike({...o,dmg:cap(o.dmg,o.group),onHit(){took+=th.dmg;for(const s of all)if(!s.hit)s.dmg=cap(s.dmg,s.o.group);}});all.push(th);return th;};
    W.onLand=l=>{A.sfx('wordart-slam',{pos:{x:l.x,y:1,z:l.z},vol:.8,rate:.88+.045*(l.i%7)});};
    A.fork(function*(){let t=0;while(!W.dead&&t<11){t+=(yield)||1/60;W.solid(b,(l,yaw,x,z)=>{A.sfx('wordart-slam',{pos:{x,y:1,z},rate:1.15,vol:.7});A.shake(.3,.2);
      blow({shape:'line',at:{x,z},yaw,len:H*l.tall+.3,w:1.7,delay:.42,dur:.1,dmg:20,kb:6,fx:'slam',color:NOW,breaks:true,why:'GREEDY'});});}});
    // --- typing. Nobody types evenly: two quick ones, a pause, three quick ones. One of four lands where a roll away ends
    const beat=clamp(1.62/n,.16,.25),A0=G.arena;let typed=false;
    try{for(let i=0;i<n;i++){
      const k=i%4,p=k===1?{x:e.pos.x,z:e.pos.z}:A.predict(i===0?.36:k===3?.3:.5),off=k===2?4.4:k===3?2:0,ang=A.angleTo()+(k===3?(G.rng()<.5?-1.57:1.57):(G.rng()-.5)*.7),j=.5;
      const x=clamp(p.x+Math.sin(ang)*off+(G.rng()-.5)*j,-A0.hx+1,A0.hx-1),z=clamp(p.z+Math.cos(ang)*off+(G.rng()-.5)*j,-A0.hz+1,A0.hz-1),delay=i?.54:.36;
      W.drop(i,x,z,Math.atan2(b.pos.x-x,b.pos.z-z)+(G.rng()-.5)*.45,delay);
      blow({shape:'circle',at:{x,z},r:1.5,delay,dmg:13,kb:3,fx:'slam',color:ICE,breaks:true,group:'type',gap:.85,why:k===2?'ROLLED AWAY':'OUT OF STAMINA',onImpact(){A.shake(.2,.16);}});
      A.pose(i%2?'rear':'point',.1);A.sfx('os-click',{vol:.8,rate:.9+G.rng()*.2});
      yield beat*((i%5===1)?2.2:(i%5===4)?1.5:.72);
    }typed=true;}finally{if(!typed)W.finish(.15);}      // knocked out of it: an unfinished word falls apart
    // --- from here the word is on its own and he is free: roll on, swing, and let go of the button when they stand right
    A.fork(function*(){
      let h=0;while(h<.36){h+=(yield)||1/60;if(b.queue?.btn==='heavy')b.queue=null;}   // pressed again: that's meant for the word
      if(A.holding){W.hold=true;G.bus.emit('hold',{id:'wordart',atk:this});h=0;while(A.holding&&h<3.2&&A.target)h+=(yield)||1/60;W.hold=false;G.bus.emit('release',{id:'wordart',atk:this,held:h});}
      const t=A.target;if(!t||W.dead)return;
      // JUSTIFY: every letter skids to its place in the word, through whoever is in between
      const c=A.predict(.35),yaw=Math.atan2(c.x-b.pos.x,c.z-b.pos.z),mx=G.input?.move?.x||0,my=G.input?.move?.y||0,slide=.46;
      W.layout(c.x,c.z,yaw);W.justify(slide);A.say(G.pick(SAY.go));G.cam?.frame?.({dist:2.6,height:1.7,fov:4},2.3,{in:.35,out:.7});A.sfx('os-bigclick');A.sfx('select-drag',{rate:2.6,vol:.6});
      for(const l of W.L){if(l.knocked)continue;const dx=l.x1-l.x,dz=l.z1-l.z,len=Math.hypot(dx,dz);if(len<1.2)continue;
        blow({shape:'line',at:{x:l.x,z:l.z},yaw:Math.atan2(dx,dz),len,w:1.1,delay:.42,dur:.1,dmg:8,kb:4,color:ICE,fx:false,sfx:'os-tick',group:'slide',gap:1,why:'NOWHERE TO GO'});}
      yield slide+.14;
      // TOPPLE: inwards, one after another
      const once=my<-.5,rev=mx<-.35?true:mx>.35?false:((t.pos.x-c.x)*-Math.cos(yaw)+(t.pos.z-c.z)*Math.sin(yaw))>0;
      const step=once?0:.09,base=once?.85:.62,last=base+(n-1)*step;
      A.sfx('wordart-topple',{vol:1});
      W.L.slice(0,n).forEach((l,i)=>{if(l.knocked)return;const o=rev?n-1-i:i,delay=base+o*step;W.topple(i,delay,once?.72:.52);
        blow({shape:'line',at:{x:l.x1,z:l.z1},yaw:l.yaw1,len:H*l.tall+.35,w:l.wide+.3,delay,dur:.1,dmg:26,kb:5,fx:o%2?false:'slam',color:NOW,breaks:true,group:'fall',gap:1.4,why:'NOWHERE TO GO',
          sfx:'clip-slam',onImpact(){W.dust(l);A.shake(once?.4:.26,.2);}});});
      W.finish(last+1.6);
      // and the exclamation mark for whoever found the hole in the middle
      yield Math.max(.05,last-.34);
      if(!A.target||(W.dead&&!G.headless))return;
      const q=A.predict(.5),B=new Bang(G,q.x,q.z,Math.atan2(b.pos.x-q.x,b.pos.z-q.z),.84,W);A.say(G.pick(SAY.bang));
      blow({shape:'circle',at:{x:q.x,z:q.z},r:2.3,delay:.84,dmg:34,kb:8,fx:'slam',color:NOW,breaks:true,why:'PANIC ROLL',onImpact(){A.shake(.6,.35);A.sfx('wordart-slam',{pos:{x:q.x,y:1,z:q.z},rate:.66,vol:1});B.land();
        const u=A.target?.pos;if(u)A.shoot({from:{x:q.x,y:.62,z:q.z},to:{x:u.x,y:.62,z:u.z},speed:8.5,r:.75,dmg:cap(12),homing:1.15,life:1.7,mesh:B.dot,align:false,kb:6,onStep(p){p.pos.y=.62;p.vel.y=0;},
          onEnd(p){G.fx.spawn('impact',{x:p.pos.x,y:.3,z:p.pos.z},{r:1.1,color:ICE});}});}});
      yield 1;}.bind(this));
    A.recover();A.track(0);A.pose('proud',.4);
    yield .95;                                // RECOVERY: he is admiring his font
  }
};

// the exclamation mark: its bar stays, its dot goes hunting
class Bang{constructor(G,x,z,yaw,delay,W){this.G=G;if(G.headless){this.dot=undefined;return;}
    const l={ch:'!',bang:true,w:glyph('!').w,i:0,n:1,gap:0,land:W.T+delay,t0:delay,slide:1e9,slideEnd:1e9,fall:1e9,hit:1e9,x,z,yaw,tall:1.45,sx:1,landed:false,down:false};
    W.mesh(l,0,1);W.L.push(l);l.x1=x;l.z1=z;this.W=W;this.l=l;W.cx=x;W.cz=z;W.cyaw=yaw;W.cT=W.T;
    const d=new THREE.Group(),h=new THREE.Group(),w=new THREE.Mesh(dotGeo(),MAT);w.castShadow=true;h.add(w);d.add(h);d.wheel=w;d.px=null;this.dot=d;d.position.set(0,.62,0);l.g.add(d);W.end=Math.max(W.end,W.T+delay+1.75);}
  land(){if(!this.W)return;this.W.dot=this.dot;}}
let _dot;function dotGeo(){if(_dot)return _dot;const g=new THREE.CylinderGeometry(.62,.62,1.05,24,1);g.rotateZ(Math.PI/2);const n=g.attributes.position.count,uv=new Float32Array(n*2).fill(.12);
  for(let i=0;i<n;i++){uv[i*2]=.2;uv[i*2+1]=(g.attributes.position.getY(i)/1.3+.5);}g.setAttribute('waUv',new THREE.BufferAttribute(uv,2));return _dot=g;}

export const _test={Word,STYLES,GLYPH,glyph,get live(){return live;}};
