// THE TIDAL WAVE: a breaking wave made of paper. One profile curve, evaluated in the vertex shader:
//   - a solid "body" sheet (mass, shadow, layered paper) and
//   - thousands of single memos that run up the back, over the lip and down the face.
// Everything is driven by a handful of uniforms, nothing is allocated per frame.
import * as THREE from 'three';

export const NP = 11;                      // control points of the cross-section (z = travel direction, y = up)
// the shapes the wave goes through. [z, y] pairs, both in units of the wave's height
export const SHAPES = {
  flat:  [[-3.2,0],[-2.4,.03],[-1.7,.05],[-1.0,.06],[-.4,.07],[.1,.07],[.5,.06],[.8,.05],[1.0,.04],[1.2,.02],[1.4,0]],
  swell: [[-2.6,0],[-1.9,.10],[-1.25,.34],[-.7,.66],[-.2,.86],[.18,.88],[.42,.72],[.55,.52],[.66,.32],[.8,.14],[1.05,0]],
  stand: [[-2.3,0],[-1.6,.13],[-.98,.48],[-.5,.86],[-.06,1.05],[.32,1.06],[.52,.90],[.46,.66],[.40,.42],[.48,.18],[.78,0]],
  curl:  [[-2.2,0],[-1.5,.12],[-.9,.46],[-.42,.84],[.08,1.06],[.62,1.04],[.98,.78],[.86,.52],[.34,.52],[.24,.2],[.66,0]],
  crash: [[-2.4,0],[-1.6,.10],[-.9,.34],[-.3,.62],[.3,.78],[.9,.70],[1.35,.38],[1.5,.12],[1.1,.20],[.7,.10],[1.3,0]],
  pile:  [[-.98,0],[-.76,.07],[-.52,.17],[-.31,.26],[-.1,.31],[.1,.32],[.23,.27],[.33,.2],[.43,.12],[.52,.05],[.62,0]],
};

// ---------------------------------------------------------------- paper textures (drawn here, in code)
function rnd(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const MONO='"Courier New",Courier,monospace', SERIF='"Times New Roman",Times,serif', SANS='Arial,Helvetica,sans-serif';
function drawPage(c,x,y,w,h,kind,r){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
  c.fillStyle=['#f6f1e4','#fbf9f2','#f3eee0','#faf4d8'][kind];c.fillRect(0,0,w,h);
  const u=w/100,ink='#23242c';
  c.fillStyle=ink;c.strokeStyle=ink;
  const lines=(x0,y0,x1,n,gap,a=.8)=>{c.globalAlpha=a;for(let i=0;i<n;i++){let px=x0;const end=i%5===4?x0+(x1-x0)*(.3+.4*r()):x1;while(px<end){const l=(3+r()*9);c.fillRect(px*u,(y0+i*gap)*u,Math.min(l,end-px)*u,1.7*u);px+=l+1.8;}}c.globalAlpha=1;};
  if(kind===0){                                   // the memo itself
    c.fillStyle='#000a8c';c.fillRect(0,0,w,13*u);
    c.fillStyle='#fff';c.font=`bold ${8.5*u}px ${SANS}`;c.fillText('PANEFUL',7*u,9.6*u);
    c.font=`${4.4*u}px ${SANS}`;c.textAlign='right';c.fillText('INTERNAL MEMO',93*u,8.6*u);c.textAlign='left';
    c.fillStyle=ink;c.font=`${5*u}px ${MONO}`;
    ['TO:   ALL STAFF (WAS: 4,812)','FROM: W. PORTCULLIS','DATE: TODAY. ALL OF IT.'].forEach((t,i)=>c.fillText(t,7*u,(23+i*7)*u));
    c.fillRect(7*u,41*u,86*u,.7*u);
    c.font=`bold ${11.5*u}px ${SERIF}`;c.fillText('The Tidal Wave',7*u,54*u);
    lines(7,61,93,14,4.6);
    c.font=`italic ${10*u}px ${SERIF}`;c.fillStyle='#000a8c';c.fillText('Will P.',58*u,(h/u)-7*u/u);
  }else if(kind===1){                             // badge please
    c.font=`bold ${12*u}px ${SERIF}`;c.fillText('NOTICE',7*u,17*u);
    lines(7,25,93,9,4.8);
    c.strokeStyle='#c01818';c.fillStyle='#c01818';c.lineWidth=1.8*u;c.save();c.translate(50*u,92*u);c.rotate(-.22);
    c.strokeRect(-38*u,-10*u,76*u,20*u);c.font=`bold ${14*u}px ${SANS}`;c.textAlign='center';c.fillText('LAST DAY',0,5*u);c.restore();
  }else if(kind===2){                             // a table and a chart going down
    c.font=`bold ${6.5*u}px ${SANS}`;c.fillText('Headcount',7*u,12*u);
    c.globalAlpha=.55;c.lineWidth=.6*u;for(let i=0;i<9;i++){c.strokeRect(7*u,(18+i*6)*u,86*u,6*u);}for(let i=1;i<5;i++){c.beginPath();c.moveTo((7+i*17.2)*u,18*u);c.lineTo((7+i*17.2)*u,72*u);c.stroke();}
    c.globalAlpha=1;c.lineWidth=2*u;c.strokeStyle='#c01818';c.beginPath();[[8,84],[22,88],[36,86],[50,97],[64,101],[78,117],[92,122]].forEach((p,i)=>i?c.lineTo(p[0]*u,p[1]*u):c.moveTo(p[0]*u,p[1]*u));c.stroke();
    lines(7,19.7,90,9,6,.5);
  }else{                                          // the P.S.
    lines(7,10,93,10,4.7);
    c.font=`italic bold ${26*u}px ${SERIF}`;c.fillStyle='#000a8c';c.fillText('P.S.',12*u,88*u);
    lines(12,98,88,4,4.8);
  }
  // soft shading at the rim, so single sheets read against each other
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(90,70,40,.16)');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.restore();
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
let _tex=null;
export function paperTextures(){
  if(_tex)return _tex;
  const r=rnd(35);
  const a=canvas(1024,1360),c=a.getContext('2d');           // atlas: 2 x 2 pages
  for(let i=0;i<4;i++)drawPage(c,(i%2)*512,(i>>1)*680,512,680,i,r);
  const atlas=new THREE.CanvasTexture(a);atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=8;
  const s=canvas(1024,1024),d=s.getContext('2d');           // tiling heap of paper for the wave's body and the piles
  d.fillStyle='#b9b09a';d.fillRect(0,0,1024,1024);
  for(let i=0;i<120;i++){
    const k=r()*4|0,x=r()*1024,y=r()*1024,rot=(r()-.5)*2.6,sc=.24+r()*.06;
    for(const ox of [-1024,0,1024])for(const oy of [-1024,0,1024]){
      const px=x+ox,py=y+oy;if(px<-190||px>1214||py<-190||py>1214)continue;
      d.save();d.translate(px,py);d.rotate(rot);
      d.fillStyle='rgba(40,28,14,.20)';d.fillRect(-256*sc-5,-340*sc-4,512*sc+13,680*sc+13);
      d.fillStyle='rgba(40,28,14,.25)';d.fillRect(-256*sc-2,-340*sc-1,512*sc+6,680*sc+6);
      d.drawImage(a,(k%2)*512,(k>>1)*680,512,680,-256*sc,-340*sc,512*sc,680*sc);
      d.fillStyle=`rgba(${r()<.5?'255,250,235':'60,46,24'},${r()*.16})`;d.fillRect(-256*sc,-340*sc,512*sc,680*sc);
      d.restore();
    }
  }
  const heap=new THREE.CanvasTexture(s);heap.colorSpace=THREE.SRGBColorSpace;heap.wrapS=heap.wrapT=THREE.RepeatWrapping;heap.anisotropy=8;
  return _tex={atlas,heap};
}

// ---------------------------------------------------------------- the shared shape, in GLSL
const COMMON=/*glsl*/`
uniform float uT,uW,uH,uGap,uGapW,uRag,uFlow,uGlow,uEnds;
uniform vec2 uP[${NP}];
float h1(float n){return fract(sin(n)*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
// how much of the wave stands at lateral position s (0 in the gap, 1 in the wall)
float wallAt(float s){
  float g=smoothstep(uGapW*.5-.15,uGapW*.5+1.5,abs(s-uGap));
  float e=mix(1.,smoothstep(uW*.5+.2,uW*.5-2.2,abs(s)),uEnds);
  return g*e;
}
vec2 cr(vec2 a,vec2 b,vec2 c,vec2 d,float t){float t2=t*t,t3=t2*t;return .5*((2.*b)+(-a+c)*t+(2.*a-5.*b+4.*c-d)*t2+(-a+3.*b-3.*c+d)*t3);}
vec2 prof(float v){
  float f=clamp(v,0.,.9999)*${(NP-1).toFixed(1)};int i=int(floor(f));float t=fract(f);
  vec2 b=uP[i],c=uP[min(i+1,${NP-1})];vec2 a=i>0?uP[i-1]:b*2.-c;vec2 d=i<${NP-2}?uP[i+2]:c*2.-b;
  return cr(a,b,c,d,t);
}
vec3 wavePos(float s,float v){
  float w=wallAt(s);
  float hh=uH*w*(.90+.20*n1(s*.32+uT*.45)+.08*sin(s*1.1+uT*1.7)*uRag);
  vec2 p=prof(v);
  float lead=(n1(s*.21+7.3-uT*.25)-.5)*1.7*uRag+(n1(s*.9+uT*.8)-.5)*.5*uRag;
  float z=p.x*hh*mix(.62,1.,w)+lead*w;
  return vec3(s,p.y*hh,z);
}`;

function patch(mat,U,body,kind){
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\n'+COMMON+body.head)
      .replace('#include <beginnormal_vertex>',body.normal||'#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>',body.position);
    if(body.uv)sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+body.uv);
    if(body.fragHead){
      sh.fragmentShader=sh.fragmentShader
        .replace('#include <common>','#include <common>\n'+body.fragHead)
        .replace('#include <map_fragment>',body.fragMap||'#include <map_fragment>')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+body.fragEmissive);
    }
  };
  mat.customProgramCacheKey=()=>'tidal-'+kind;
  return mat;
}

export class PaperWave{
  constructor({sheets=4600,body=[120,44]}={}){
    const {atlas,heap}=paperTextures();
    const pts=[];for(let i=0;i<NP;i++)pts.push(new THREE.Vector2());
    this.U={uT:{value:0},uW:{value:36},uH:{value:0},uGap:{value:0},uGapW:{value:4.6},uRag:{value:1},uFlow:{value:.5},uGlow:{value:0},uEnds:{value:0},uP:{value:pts},
      uGlowC:{value:new THREE.Color('#ffb35a')},uSpray:{value:1},uSize:{value:1}};
    this.group=new THREE.Group();this.group.name='tidalwave';
    this.shape=SHAPES.flat.map(p=>p.slice());this._from=this.shape.map(p=>p.slice());this._to=this._from;this._k=1;this._kd=1;
    this._apply();
    // --- body
    const g=new THREE.PlaneGeometry(1,1,body[0],body[1]);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);
    const bodyGL={
      head:`varying float vV;varying float vWall;`,
      normal:`
        float _s=position.x*uW;float _v=position.y+.5;
        vec3 _p=wavePos(_s,_v);
        vec3 _ds=wavePos(_s+.12,_v)-_p;vec3 _dv=wavePos(_s,min(_v+.012,1.))-wavePos(_s,max(_v-.012,0.));
        vec3 objectNormal=normalize(cross(_dv,_ds)+vec3(0.,1e-5,0.));
        vV=_v;vWall=wallAt(_s);`,
      position:`vec3 transformed=_p-objectNormal*.10;`,
      uv:`vMapUv=vec2(position.x*uW*.16,(position.y+.5)*2.6-uT*uFlow*1.1);`,
      fragHead:`varying float vV;varying float vWall;uniform float uGlow;uniform vec3 uGlowC;`,
      fragMap:`vec4 sampledDiffuseColor=texture2D(map,vec2(gl_FrontFacing?-vMapUv.x:vMapUv.x,vMapUv.y));diffuseColor*=sampledDiffuseColor;`,
      fragEmissive:`{float lip=smoothstep(.36,.52,vV)*smoothstep(.80,.60,vV);
        // light that comes through the thin lip, and darkness inside the barrel
        totalEmissiveRadiance+=diffuseColor.rgb*(.05+.30*lip)*vec3(1.,.86,.66)*(.35+.65*uGlow)+uGlowC*lip*uGlow*.35;
        float tube=smoothstep(.62,.74,vV)*smoothstep(.98,.84,vV);diffuseColor.rgb*=1.-.55*tube;
        if(vWall<.03)discard;}`,
    };
    const bm=patch(new THREE.MeshStandardMaterial({map:heap,color:0xc9c2b4,envMapIntensity:.6,roughness:.9,metalness:0,side:THREE.DoubleSide}),this.U,bodyGL,'body');
    this.body=new THREE.Mesh(g,bm);this.body.frustumCulled=false;this.body.castShadow=true;this.body.receiveShadow=true;
    this.body.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}),this.U,{
      head:'',position:`vec3 transformed=wavePos(position.x*uW,position.y+.5);`},'bodydepth');
    this.group.add(this.body);
    // --- single memos
    const sg=new THREE.InstancedBufferGeometry();const pg=new THREE.PlaneGeometry(.52,.69,1,4);
    sg.index=pg.index;for(const k of ['position','normal','uv'])sg.setAttribute(k,pg.attributes[k]);
    const r=rnd(1995),A=new Float32Array(sheets*4),B=new Float32Array(sheets*4);
    for(let i=0;i<sheets;i++){A[i*4]=r()-.5;A[i*4+1]=r();A[i*4+2]=r();A[i*4+3]=r();B[i*4]=r();B[i*4+1]=r();B[i*4+2]=r();B[i*4+3]=(r()*4)|0;}
    sg.setAttribute('aA',new THREE.InstancedBufferAttribute(A,4));sg.setAttribute('aB',new THREE.InstancedBufferAttribute(B,4));
    sg.instanceCount=sheets;sg.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);
    const sheetGL={
      head:`attribute vec4 aA;attribute vec4 aB;uniform float uSpray,uSize;varying float vK;varying float vLip;
        mat3 rot3(vec3 a,float t){float c=cos(t),s=sin(t);vec3 b=a*(1.-c);return mat3(b.x*a.x+c,b.x*a.y+s*a.z,b.x*a.z-s*a.y,b.y*a.x-s*a.z,b.y*a.y+c,b.y*a.z+s*a.x,b.z*a.x+s*a.y,b.z*a.y-s*a.x,b.z*a.z+c);}`,
      normal:`
        float _s=aA.x*uW;float _v=fract(aA.y+uT*uFlow*(.16+.10*aA.z));
        float lip=smoothstep(.34,.5,_v)*smoothstep(.86,.62,_v);
        vec3 _p=wavePos(_s,_v);
        vec3 _dv=normalize(wavePos(_s,min(_v+.02,1.))-wavePos(_s,max(_v-.02,0.))+vec3(0.,1e-4,1e-4));
        vec3 _ds=normalize(wavePos(_s+.2,_v)-_p);
        vec3 _n=normalize(cross(_dv,_ds));
        float w=wallAt(_s);
        float fl=uT*(3.+5.*aB.x)+aB.y*40.;
        // loose at the lip, lying flat on the back of the wave
        float loose=mix(.16,1.,lip)*(.5+.5*aA.w);
        mat3 fr=mat3(_ds,_dv,_n);
        mat3 rr=rot3(normalize(vec3(aB.x-.5,aB.y-.5,(aB.z-.5)*.4)+1e-3),(aA.w-.5)*2.2*loose+sin(fl)*.55*loose)*rot3(vec3(0.,0.,1.),(aB.z-.5)*3.6);
        mat3 M=fr*rr;
        vec3 q=vec3(position.xy,0.);float bend=.22*sin(fl*.7+position.y*3.)+.25*(aB.x-.5);q.z+=bend*(position.y*position.y)*1.7;
        float off=.02+.22*aA.z*aA.z+uSpray*lip*pow(aA.w,5.)*1.9;
        vec3 objectNormal=M*normalize(vec3(0.,-bend*position.y*3.,1.));
        vK=aB.w;vLip=lip*smoothstep(.0,.5,aA.w);`,
      position:`vec3 transformed=_p+_n*off+M*(q*uSize*mix(.0,1.,smoothstep(.02,.25,w))*(.82+.5*aB.y));
        transformed.z+=uSpray*lip*pow(aA.w,4.)*1.2*sin(fl*.31);`,
      uv:`vMapUv=(vec2(uv.x,uv.y)+vec2(mod(aB.w,2.),1.-floor(aB.w*.5)))*.5;`,
      fragHead:`varying float vK;varying float vLip;uniform float uGlow;uniform vec3 uGlowC;`,
      fragMap:`vec2 pu=vMapUv;if(!gl_FrontFacing){float cx=floor(pu.x*1.9999)*.5;pu.x=cx+.5-(pu.x-cx);}vec4 sampledDiffuseColor=texture2D(map,pu);diffuseColor*=sampledDiffuseColor;`,
      fragEmissive:`totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.88,.7)*(.06+.26*vLip*(.4+.6*uGlow))+uGlowC*vLip*uGlow*.22;`,
    };
    const sm=patch(new THREE.MeshStandardMaterial({map:atlas,color:0xd2ccbe,envMapIntensity:.6,roughness:.88,metalness:0,side:THREE.DoubleSide}),this.U,sheetGL,'sheets');
    this.sheets=new THREE.Mesh(sg,sm);this.sheets.frustumCulled=false;this.sheets.receiveShadow=true;
    this.group.add(this.sheets);
  }
  _apply(){const u=this.U.uP.value;for(let i=0;i<NP;i++)u[i].set(this.shape[i][0],this.shape[i][1]);}
  morph(name,sec=.5){for(let i=0;i<NP;i++){this._from[i][0]=this.shape[i][0];this._from[i][1]=this.shape[i][1];}this._to=SHAPES[name];this._k=0;this._kd=Math.max(sec,.001);return this;}
  update(dt){
    const U=this.U;U.uT.value+=dt;
    if(this._k<1){this._k=Math.min(1,this._k+dt/this._kd);const k=this._k*this._k*(3-2*this._k);
      for(let i=0;i<NP;i++){this.shape[i][0]=this._from[i][0]+(this._to[i][0]-this._from[i][0])*k;this.shape[i][1]=this._from[i][1]+(this._to[i][1]-this._from[i][1])*k;}
      this._apply();}
  }
  set({w,h,gap,gapW,glow,flow,rag,spray,ends}={}){const U=this.U;
    if(w!=null)U.uW.value=w;if(h!=null)U.uH.value=h;if(gap!=null)U.uGap.value=gap;if(gapW!=null)U.uGapW.value=gapW;if(glow!=null)U.uGlow.value=glow;
    if(flow!=null)U.uFlow.value=flow;if(rag!=null)U.uRag.value=rag;if(spray!=null)U.uSpray.value=spray;if(ends!=null)U.uEnds.value=ends;return this;}
  dispose(){this.body.geometry.dispose();this.sheets.geometry.dispose();this.body.material.dispose();this.sheets.material.dispose();this.body.customDepthMaterial.dispose();}
}
