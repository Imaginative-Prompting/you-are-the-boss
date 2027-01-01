// The paper side of THE TIDAL WAVE (attack: src/attacks/p1/tidalmemo.js): the breaker itself and the memos that stay lying around.
// The loose sheets are real litter: they slide out with the tide, get dropped by the wave, and flutter when a chair or a roll goes past.
import * as THREE from 'three';
import {PaperWave,paperTextures} from '../attacks/p1/tidalmemo/wave.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,damp=(a,b,l,dt)=>a+(b-a)*(1-Math.exp(-l*dt));

const LN=620;
function makeLitter(){
  const {atlas}=paperTextures(),g=new THREE.InstancedBufferGeometry(),p=new THREE.PlaneGeometry(.44,.585,2,3).rotateX(-Math.PI/2);
  g.index=p.index;for(const k of['position','normal','uv'])g.setAttribute(k,p.attributes[k]);
  const A=new Float32Array(LN*4),B=new Float32Array(LN*2);let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<LN;i++){A[i*4]=(r()*2-1);A[i*4+1]=(r()*2-1);A[i*4+2]=r();A[i*4+3]=r();B[i*2]=(r()*4)|0;B[i*2+1]=r();}
  g.setAttribute('aL',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('aK',new THREE.InstancedBufferAttribute(B,2));g.instanceCount=LN;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),1e4);
  const U={uT:{value:0},uDir:{value:new THREE.Vector4(0,1,-10,0)},uPull:{value:0},uFront:{value:-99},uMode:{value:0},uShow:{value:0},uHalf:{value:new THREE.Vector2(17.6,12.6)},uB:{value:new THREE.Vector4()},uE:{value:new THREE.Vector4()},uGapL:{value:new THREE.Vector2(0,0)}};
  const m=new THREE.MeshStandardMaterial({map:atlas,color:0xb9b2a4,roughness:.9,envMapIntensity:.6,side:THREE.DoubleSide});
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
      attribute vec4 aL;attribute vec2 aK;uniform float uT,uPull,uFront,uMode,uShow;uniform vec4 uDir,uB,uE;uniform vec2 uHalf,uGapL;
      vec2 gust(vec2 p,vec4 o,inout float lift,inout float turn){vec2 d=p-o.xy;float q=exp(-dot(d,d)*.55)*o.z;lift+=q*(.25+.75*aL.w);turn+=q*2.*(aL.z-.5);return normalize(d+1e-3)*q*.9;}`)
    .replace('#include <beginnormal_vertex>',`
      vec2 P=aL.xy*uHalf;float f=dot(P,uDir.xy);float lift=0.,turn=aL.z*6.283,sc=1.;
      if(uMode<.5){                         // the tide goes out: everything slides to where the wave will rise
        float k=clamp(uPull*1.75-aL.z*.75,0.,1.);k=k*k;float dd=f-uDir.z;
        P-=uDir.xy*dd*k*step(0.,dd);P+=vec2(-uDir.y,uDir.x)*sin(uT*3.+aL.w*30.)*.25*sin(k*3.14159);
        lift+=sin(k*3.14159)*.55*aL.w;turn+=k*7.*(aL.w-.5);sc=smoothstep(0.,.25,uShow*1.4-aL.w*.3)*(1.-smoothstep(.96,1.,k));
      }else{                                // the wave has been here
        float b=uFront-f-1.2-aL.w*2.4;float on=smoothstep(0.,3.4,b);float fall=1.-on;
        lift+=fall*fall*2.3*step(.001,on);turn+=fall*5.*(aL.w-.5);P+=vec2(sin(uT*4.+aL.z*20.),cos(uT*3.+aL.w*20.))*fall*.4*step(.001,on);sc=smoothstep(0.,.08,on)*uShow;
      }
      P+=gust(P,uB,lift,turn);P+=gust(P,uE,lift,turn);
      float cs=cos(turn),sn=sin(turn);float wob=min(1.,lift*1.6);
      vec3 q=position*sc;q.y+=(.05+.12*wob)*(aK.y-.35)*(q.x*q.x+q.z*q.z)*4.;
      float tx=wob*sin(uT*7.+aL.w*50.)*.8,tz=wob*cos(uT*6.+aL.z*50.)*.8;
      vec3 N=normalize(vec3(tz,1.,tx));q.y+=-(q.x*tz+q.z*tx);
      vec3 objectNormal=vec3(N.x*cs+N.z*sn,N.y,-N.x*sn+N.z*cs);`)
    .replace('#include <begin_vertex>',`vec3 transformed=vec3(q.x*cs+q.z*sn+P.x,q.y+.012+aK.y*.02+lift,-q.x*sn+q.z*cs+P.y);`)
    .replace('#include <uv_vertex>',`#include <uv_vertex>
      vMapUv=(uv+vec2(mod(aK.x,2.),1.-floor(aK.x*.5)))*.5;`);};
  m.customProgramCacheKey=()=>'tidal-litter';
  const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;o.name='memos on the floor';return {o,U};
}

export default {
  id:'tidal', order:42,
  init(G){
    const w=new PaperWave({sheets:3900}),w2=new PaperWave({sheets:1500,body:[90,30]}),lt=makeLitter();G.scene.add(w.group);G.scene.add(w2.group);G.scene.add(lt.o);w2.set({h:.001});w2.body.castShadow=false;const g3=w2.group.clone();G.scene.add(g3);let h2=0,f2=0;
    w.set({h:.001,glow:.3});
    let state='off',h=0,hTo=0,frames=0,shape='flat',f=0,yaw=0,D=null,litLife=0,back=false,t=0;
    const L=lt.U,P={bx:0,bz:0,ex:0,ez:0};
    const setShape=(s,sec)=>{if(s!==shape){shape=s;w.morph(s,sec);}};
    const place=()=>{if(!D)return;const y=back?yaw+Math.PI:yaw;w.group.rotation.y=y;w.group.position.set(D.ux*f,0,D.uz*f);w2.group.rotation.y=yaw;w2.group.position.set(D.ux*f2,0,D.uz*f2);g3.rotation.y=yaw;g3.position.set(D.ux*(f2-3.6),-.35,D.uz*(f2-3.6));};
    const api=G.tidal={wave:w,litter:lt,
      begin(o){D=o;yaw=o.yaw;f=o.f;back=false;state='rise';h=0;hTo=0;shape='';setShape('flat',.01);w2.morph('swell',.01);h2=0;f2=f-3.6;w2.set({w:o.hw*2+1.4,ends:0,rag:1,spray:.5,gapW:o.gapW,gap:o.gap,glow:.4});w.set({w:o.hw*2+1.4,gap:o.gap,gapW:o.gapW,ends:0,rag:1,spray:.4});w.group.visible=true;
        L.uDir.value.set(o.ux,o.uz,o.f,0);L.uMode.value=0;L.uPull.value=0;L.uShow.value=litLife>0?1:0;litLife=30;place();},
      frame(o){f=o.f;if(o.back!=null)back=o.back;const g=back?-(o.gap??0):o.gap;w.set({gap:back?999:g,flow:clamp((o.speed||4)*.105,.25,1.7),glow:o.glow??.6,spray:clamp(.35+(o.speed||0)*.055,.4,1.35),rag:o.stall?1+o.stall*.5:1});
        if(!back){const hl=D.hl;f2=f-3.6;h2=damp(h2,o.tide!=null?0:o.shape==='crash'?h2*.8:2.3*clamp((f2+hl)/2,0,1),.12*60,1/60);w2.set({gap:g,flow:clamp((o.speed||4)*.1,.25,1.5),glow:(o.glow??.6)*.7});}
        h=o.h;setShape(o.shape||'curl',o.shape==='stand'?.18:o.shape==='curl'?.2:.24);
        if(o.tide!=null){L.uPull.value=o.tide;L.uShow.value=Math.min(1,L.uShow.value+.06);}
        else if(!back){if(L.uMode.value<.5){L.uMode.value=1;L.uShow.value=1;}L.uFront.value=f;}
        place();},
      crash(){state='crash';setShape('crash',.2);w.set({spray:1.5,flow:1.6});},
      settle(){state='pile';setShape('pile',.24);hTo=3.7;w.set({flow:.1,spray:.12,glow:.12});L.uFront.value=99;t=0;},
      backwash(o){state='back';back=true;f=o.f;setShape('swell',.2);w.set({gap:999,spray:.6});place();},
      dugout(){if(state==='pile')state='fall';},
      release(){if(state==='pile')return;if(state!=='off')state='fall';if(L.uMode.value<.5){L.uMode.value=1;L.uFront.value=99;}},
      clear(){state='off';h=h2=0;w.group.visible=w2.group.visible=g3.visible=false;litLife=Math.min(litLife,.6);}
    };
    const wipe=()=>{litLife=Math.min(litLife,1.2);if(state!=='off')state='fall';};
    G.bus.on('phase',d=>{if(d&&d.n===2){api.clear();litLife=0;}});G.bus.on('half',()=>{litLife=0;api.clear();});G.bus.on('run',wipe);G.bus.on('state',d=>{if(d.to==='title'&&d.from!=='boot'){api.clear();litLife=0;}});
    this._u=(dt,raw)=>{
      frames++;
      if(state==='off'){if(frames>3)w.group.visible=w2.group.visible=g3.visible=false;}                    // three frames at load: that compiles it
      else{t+=dt;if(state==='fall'){h=damp(h,0,5.5,dt);if(h<.06){state='off';h=0;w.group.visible=false;}}
        if(state==='pile'){h=damp(h,hTo,10,dt);if(t>3.2)state='fall';}
        if(!G.combat?.run||G.combat.run.def.id!=='tidalmemo'){if(state!=='fall'&&state!=='pile'&&state!=='off')state='fall';}
        w.set({h:Math.max(.001,h)});w.update(dt);if(state!=='rise'&&state!=='crash')h2=damp(h2,0,6,dt);w2.group.visible=h2>.05;g3.visible=h2>.05&&D&&f2-3.6>-D.hl;if(h2>.05){w2.set({h:h2});w2.update(dt);}}
      L.uT.value+=dt;litLife-=dt;const vis=litLife>0||frames<4;lt.o.visible=vis;
      if(vis){if(L.uMode.value>.5)L.uShow.value=clamp(litLife/1.2,0,1);
        const b=G.boss,e=G.emp,k=1/Math.max(dt,1e-3);
        if(b){const v=Math.hypot(b.pos.x-P.bx,b.pos.z-P.bz)*k;P.bx=b.pos.x;P.bz=b.pos.z;L.uB.value.set(P.bx,P.bz,damp(L.uB.value.z,b.pos.y>.4?0:clamp(v/5,0,1.1),9,dt),0);}
        if(e){const v=Math.hypot(e.pos.x-P.ex,e.pos.z-P.ez)*k;P.ex=e.pos.x;P.ez=e.pos.z;L.uE.value.set(P.ex,P.ez,damp(L.uE.value.z,clamp(v/9,0,.9),9,dt),0);}}
    };
  },
  update(G,dt,raw){this._u?.(dt,raw);}
};
