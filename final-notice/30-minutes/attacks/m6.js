// Layoff Wave • embossed notices unfolding into three progressively wider paper cuts.
// Every motion is a pure function of the attack clock, including the drifting foil.
// This also makes held-input redirects and hit stops freeze the entire burst together.
import { drawEmblem } from '../arena/emblem.js';

const { sin, cos, PI, abs, min, max, pow } = Math;
const clamp = t => max(0, min(t, 1));
function ease(a, b, t) {
  const p = clamp((t-a)/(b-a));
  return p*p*(3-2*p);
}
const mix = (a,b,t) => a + (b-a)*t;

function letterhead(T) {
  // Grayscale foil press. White is recessed ink, black is polished gold.
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 448;
  const c = canvas.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0,0,320,448);
  c.strokeStyle = '#fff';
  c.lineWidth = 3;
  c.strokeRect(13,44,294,392);
  c.lineWidth = 1;
  c.strokeRect(18,49,284,382);
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.font = 'bold 16px sans-serif';
  c.fillText('H A L C Y O N',160,95);
  drawEmblem(c,160,66,47);
  c.fillRect(36,110,248,4);
  c.font = 'bold 66px serif';
  c.fillText('NOTICE',160,175,246);
  c.fillRect(36,191,248,4);
  c.font = 'bold 17px sans-serif';
  c.fillText('O F   T E R M I N A T I O N',160,217,246);
  c.fillStyle='#bbb';
  for(let j=0;j<2;++j) {
    for(let i=0;i<5;++i) c.fillRect(37,242+j*69+i*10,i===4?105:246,4);
  }
  c.save();
  c.translate(227,362);
  c.rotate(-.27);
  c.fillStyle = '#fff';
  c.fillRect(-66,-21,132,42);
  c.font='bold 26px sans-serif';
  c.fillStyle = '#000';
  c.fillText('FINAL',0,10);
  c.restore();
  c.lineWidth=2.5;
  c.beginPath();
  c.moveTo(42,403);
  c.bezierCurveTo(85,395,44,338,50,391);
  c.bezierCurveTo(56,415,100,349,82,391);
  c.bezierCurveTo(68,425,151,371,120,401);
  c.lineTo(187,396);
  c.stroke();
  c.fillRect(37,413,246,2);
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function notices(T, group, clock) {
  // A real corrugated profile and razor teeth silhouette the sheets edge-on.
  const vertices=[], uv=[], indices=[];
  for(let j=0; j<=5; ++j) {
    for(let i=0; i<=16; ++i) {
      const u=i/16, v=j/5-(j===5 && i%2 ? .074:0);
      vertices.push(u-.5, 1.4*(v-.5), (.5-abs(u-.5))*.18-.034*sin(v*PI));
      uv.push(u,v);
      if(i<16 && j<5){
        const k=j*17+i;
        indices.push(k,k+1,k+17,k+1,k+18,k+17);
      }
    }
  }
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  shape.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{press:{value:letterhead(T)}, clock},
    side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec2 vUV;
      varying vec3 vEye, vHot;
      void main() {
        vUV=uv;
        vHot=instanceColor;
        vec3 paper=position;
        paper.z+=.028*sin(clock*13.0+uv.y*4.0+vHot.y*17.0)*uv.y;
        vec4 view=modelViewMatrix*instanceMatrix*vec4(paper,1.);
        vEye=view.xyz;
        gl_Position=projectionMatrix*view;
      }
    `,
    fragmentShader:`
      uniform float clock;
      uniform sampler2D press;
      varying vec2 vUV;
      varying vec3 vEye,vHot;
      void main() {
        vec3 N=normalize(cross(dFdx(vEye),dFdy(vEye)));
        float shine=pow(abs(dot(N,normalize(vec3(.6,.8,1.)))),6.);
        float foil=.5+.5*sin(9.*(vUV.x-1.5*vUV.y)+vHot.y*17.-clock*9.);
        float ink=texture2D(press,vUV).r;
        vec3 copper=vec3(.79,.29,.049);
        vec3 gold=vec3(2.12,1.29,.43);
        vec3 tint=mix(copper,gold,.19+shine*.55+foil*.31);
        tint+=vec3(1.4,1.,.5)*pow(foil,12.);
        tint=mix(tint,vec3(.105,.026,.055),ink*.94);
        vec2 uvEdge=min(vUV,1.-vUV);
        float edge=1.-smoothstep(.007,.022,min(uvEdge.x,uvEdge.y));
        edge=max(edge,smoothstep(.904,.93,vUV.y));
        tint+=vec3(3.4,1.9,.6)*edge+vHot.x*vec3(3.2,1.95,.7)*(.85-.52*ink);
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  mat.addEventListener('dispose',()=>mat.uniforms.press.value.dispose());
  const letters=new T.InstancedMesh(shape,mat,32);
  letters.frustumCulled=false;
  letters.instanceMatrix.setUsage(T.DynamicDrawUsage);
  letters.setColorAt(0,new T.Color(1,0,0));
  letters.instanceColor.setUsage(T.DynamicDrawUsage);
  letters.name='Halcyon • termination notices';
  group.add(letters);
  return letters;
}

// A single streaming mesh for the hot paper edges, sweep fronts and floor light.
// Each strip is a centerline sampled at STEPS+1 stations with independent widths.
const STEPS=16;
function streamers(T, group) {
  const cap=96;
  const geo=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(3*cap*2*(STEPS+1)),3);
  const widthHeat=new T.BufferAttribute(new Float32Array(2*cap*2*(STEPS+1)),2);
  geo.setAttribute('position',xyz.setUsage(T.DynamicDrawUsage));
  geo.setAttribute('uv',widthHeat.setUsage(T.DynamicDrawUsage));
  const index=[];
  for(let i=0;i<cap;i++) {
    for(let j=0;j<STEPS;j++) {
      const a=2*(i*(STEPS+1)+j);
      index.push(a,a+1,a+2, a+1,a+3,a+2);
    }
  }
  geo.setIndex(index);
  const mat=new T.ShaderMaterial({
    transparent:true, side:T.DoubleSide, depthWrite:false, forceSinglePass:true,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 trace;
      void main() {
        trace=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 trace;
      void main(){
        float d=abs(trace.x);
        float aa=min(fwidth(trace.x),.5);
        float core=(1.-smoothstep(.0,.09+aa,d))*.09/(.09+aa);
        float halo=max(1.-d,0.);
        float heat=trace.y;
        vec3 rgb=vec3(6.8,5.1,2.8)*core + vec3(2.65,1.08,.17)*halo*halo*halo;
        gl_FragColor=vec4(rgb*max(1.,heat),min(1.,heat));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const lines=new T.Mesh(geo,mat);
  lines.renderOrder=5;
  lines.frustumCulled=false;
  lines.name='Layoff Wave • cutting paths';
  group.add(lines);
  let p=0;
  return {
    begin(){ p=0; },
    station(x,y,z,dx,dy,dz,glow) {
      xyz.setXYZ(p,x-dx,y-dy,z-dz);
      widthHeat.setXY(p++,-1,glow);
      xyz.setXYZ(p,x+dx,y+dy,z+dz);
      widthHeat.setXY(p++,1,glow);
    },
    end() {
      lines.visible=p>0;
      geo.setDrawRange(0, p*STEPS*3/(STEPS+1));
      if(!p) return;
      xyz.clearUpdateRanges();
      xyz.addUpdateRange(0,p*3);
      xyz.needsUpdate=true;
      widthHeat.clearUpdateRanges();
      widthHeat.addUpdateRange(0,p*2);
      widthHeat.needsUpdate=true;
    }
  };
}

function foil(T,group) {
  // Angular strips of chaff; the asymmetrical fold catches light as they turn.
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -.47,-.3,0,  .2,-.42,.12,  -.2,.49,0,
    -.2,.49,0,  .2,-.42,.12,  .48,.16,-.27
  ],3));
  geometry.setAttribute('color',new T.Float32BufferAttribute([
    1,.8,.41,  1,.8,.49,  1,1,.74,
    .68,.29,.054,  .64,.33,.06,  .41,.16,.047
  ],3));
  const m=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  const shards=new T.InstancedMesh(geometry,m,192);
  shards.name='Layoff Wave • chaff';
  shards.frustumCulled=false;
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shards.setColorAt(0,new T.Color());
  shards.instanceColor.setUsage(T.DynamicDrawUsage);
  group.add(shards);
  return shards;
}

export function make(T,group) {
  const clock={value:0};
  const cards=notices(T,group,clock);
  const trail=streamers(T,group);
  const bits=foil(T,group);
  const obj=new T.Object3D(), color=new T.Color();
  const hands=[new T.Vector3(),new T.Vector3()];
  let seed=6247;
  function random(){ seed=(seed*16807)%2147483647; return seed/2147483647; }
  const flakes=Array.from({length:192},()=>({
    lane:random()-.5,reach:random(),spin:random()*2*PI,fall:random(),
    height:random(),size:random(),delay:random(),zip:random(),
  }));
  function place(batch, x,y,z, rx,ry,rz, sx,sy,sz) {
    obj.position.set(x,y,z);
    obj.rotation.set(rx,ry,rz,'YXZ');
    obj.scale.set(sx,sy,sz);
    obj.updateMatrix();
    batch.setMatrixAt(batch.count,obj.matrix);
    batch.setColorAt(batch.count,color);
    batch.count++;
  }
  // Filaments tied to the wrists open the notice fans like a pair of bellows.
  // Their inward pulse accelerates until the precise frame when the aim locks.
  function thread(side,x,y,z,row,t,heat) {
    if(heat<=.001) return;
    const wrist=hands[side<0?0:1];
    const easeIn=clamp(heat+.3);
    const arc=.10+.21*row;
    for(let j=0;j<=STEPS;j++){
      const u=j/STEPS;
      const hump=sin(PI*u);
      const p=mix(wrist.x,x,u) + side*arc*.35*hump;
      const q=mix(wrist.y,y-.28,u) - arc*hump;
      const v=mix(wrist.z,z,u) + arc*.42*hump;
      const flicker=.43+.57*pow(.5+.5*cos(10*u-19*t+row*4),4);
      trail.station(p,q,v,-side*.02*hump,.041*easeIn,.018,heat*flicker);
    }
  }
  function paperStorm(t, zone) {
    const wave=zone.index;
    const age=t-zone.at;
    // If the next wave's timing changes, don't fan the last stack in front
    // of the second shot before it's out of his hand.
    const onset=wave===0?-.77:wave===1?-.54:-.50;
    if(age<onset || age>.72) return;
    const R=zone.range, safe=zone.inner||0, x0=zone.x, z0=zone.z;
    const yaw=zone.yaw, angle=zone.angle;
    const launch=ease(-.171,-.078,age);
    const flash=ease(-.084,-.012,age)*(1-ease(.014,.092,age));
    const flare=ease(-.17,-.112,age)*(1-ease(-.11,-.03,age));
    const count=wave===0?7:wave===1?9:14;
    const stage=wave===2?7:count;
    for(let i=0; i<count; i++) {
      const side=wave===2?(i<7?-1:1):wave===0?-1:1;
      const row=side<0?1-(i%stage)/(stage-1):(i%stage)/(stage-1);
      const lane=i/(count-1)-.5;
      const a=lane*angle-yaw;
      const dx=sin(a), dz=-cos(a);
      const seed=flakes[wave*20+i];
      const delta=age-seed.delay*.014;
      const open=ease(onset+row*.106,onset+.229+row*.106,age);
      if(open<=0) continue;
      // Waiting like a hand of cards. The leading hand flares, then folds shut.
      const clocking=sin(8*t+row*1.43);
      const fan=1.12*row-.26;
      const anchorX=side*(.68+open*(.37+row*1.35)+.17*flare);
      const anchorY=1.07+open*(.75-.3*row+.08*sin(fan*PI)+.054*clocking);
      const anchorZ=-.56+.83*row+.08*clocking;
      if(row===0||row===1||row===.5)
        thread(side,anchorX,anchorY,anchorZ,row,t,open*(1-launch)*(.55+.8*flare));
      const skip=safe>0?ease(-.146,-.049,age):0;
      const startX=x0+(safe>0?safe*dx:side*.44);
      const startY=1.21;
      const startZ=z0+(safe>0?safe*dz:-.73);
      const u=clamp((delta+.103)/.146);
      const progress=u*u*(1.63-.63*u);
      const bend=(wave===0?1:wave===1?-1:side)*.17;
      const lift=.2+.87*seed.height;
      const fade=1-ease(.025,.11,delta);
      if(fade>0){
        const h=sin(progress*PI);
        const scale=(wave===2 ? .69 : .62)*open*fade*(1-.22*sin(PI*skip));
        const rotZ=-side*fan*open+side*(1-open)*1.2;
        const fold=safe>0?skip:launch;
        const x=mix(mix(x0+anchorX,startX,fold),x0+dx*R,progress)+bend*h;
        const y=mix(mix(anchorY,startY,fold),.35+seed.fall*.66,progress)+h*lift*.37+1.32*sin(PI*skip);
        const z=mix(mix(z0+anchorZ,startZ,fold),z0+dz*R,progress);
        color.setRGB(.30*flare+flash,seed.spin,0);
        place(cards,x,y,z,mix(.01+.22*row,-1.49,launch)+h*.14,
          mix(-side*.12,-a,launch),mix(rotZ,sin(seed.spin)*.49,launch)+progress*PI*2,
          scale,scale*(1+.47*h),scale);
      }

      if(age<-.102||age>.37) continue;
      // A rolled, tapering cut. Its core spans the lane on the impact frame.
      const head=max(progress,ease(-.089,.007,age));
      const tail=ease(.009,.31,age);
      const after=(1-ease(.018,.24,age))*(.97+flash*.45);
      if(head>tail && after>0) {
        for(let j=0;j<=STEPS;j++){
          const f=j/STEPS, p=mix(tail,head,f), h=sin(p*PI);
          const w=(.119+seed.size*.097)*(1-.56*tail)*(.43+.57*sin(f*PI));
          const x=mix(startX,x0+dx*R,p)+bend*h;
          const y=mix(startY,.35+seed.fall*.66,p)+h*lift*.37;
          const z=mix(startZ,z0+dz*R,p);
          const twist=seed.spin+3.9*p;
          const b=after*(.56+.44*f)*ease(0,.21,f);
          trail.station(x,y,z,-dz*w*cos(twist),w*sin(twist),dx*w*cos(twist),b);
        }
      }
      // Thin pools of light on the floor linger just after the air has cleared.
      if(age<.34) {
        const fade=1-ease(.025,.34,age);
        for(let j=0;j<=STEPS;j++) {
          const f=j/STEPS,p=f*head;
          const w=.126+.22*seed.fall+.09*flash;
          const x=x0+dx*mix(safe,R,p), z=z0+dz*mix(safe,R,p);
          trail.station(x,.066,z,-dz*w,0,dx*w, (.17+.36*flash)*fade*sin(PI*f));
        }
      }
    }

    if(age>-.093 && age<.088) {
      // Serrated edge visible from a low camera even when the paper is edge-on.
      const r=mix(safe,R,ease(-.098,.023,age));
      const fade=ease(-.094,-.06,age)*(1-ease(.002,.088,age));
      for(let j=0; j<=STEPS;j++){
        const p=j/STEPS;
        const a=(p-.5)*angle-yaw;
        const s=sin(a),c=cos(a);
        const d=r*(j%2===0?1:.977);
        trail.station(x0+d*s,.57+.18*(j%2),z0-d*c,s*.13,.35,-c*.13,
          (.6+.37*flash)*fade);
      }
    }

    // Gilded corners tear off successively down the lane, then flutter to rest.
    if(age<-.098) return;
    const n=wave===0?35:wave===1?45:64;
    for(let j=0;j<n;j++) {
      const f=flakes[j+wave*64];
      const u=age+.078-.111*f.reach-.055*f.delay;
      const life=clamp(u/(.39+f.fall*.22));
      if(life<=0 || life>=1) continue;
      const a=angle*f.lane-yaw;
      const r=max(1.1,safe)+(R-max(1.1,safe)-2)*f.reach+u*(3.6+f.zip);
      const s=sin(a), c=cos(a);
      const drift=sin(u*7+f.spin)*u*1.58;
      const size=(.05+.104*f.size)*sin(pow(life,.64)*PI);
      const x=x0+s*r+drift*c,z=z0-c*r+drift*s;
      const y=.48+f.height*.83+u*(1.75+f.zip*3.4)-10.3*u*u;
      if(y<.045) continue;
      const light=1.46+.61*sin(9*u+f.spin)+3.1*flash;
      color.setRGB(light,light*.87,light*.72);
      place(bits,x,y,z,u*11+f.spin,a+life*8.1,life*9+f.spin,size,
        size*(.8+.93*f.fall),size);
    }
  }
  // A confirmed hit leaves one notice stuck to their lapel for the duration of
  // the stagger. A parry bats the sheet back. Rolls and whiffs leave no mark.
  function receipt(frame,zone) {
    const result=frame.results?.[zone.index];
    const age=frame.t-zone.at;
    const bounce=result==='block';
    if(age<0 || age>.465 || (!bounce && result!=='hit')) return;
    const side=zone.index===1?1:-1;
    const fly=clamp((age-(bounce ? 0 : .126))/(bounce ? .36 : .328));
    const size=(.32+.07*zone.index)*(1-ease(.55,1,fly));
    if(size<=.001) return;
    const x=frame.enemyX + side*(.128+.57*fly);
    const z=frame.enemyZ + .35 + fly*(bounce?2.1:.54);
    const y=1.1 + fly*(bounce?2.9:.78)-fly*fly*(bounce?3.2:1.66);
    color.setRGB(.7*(1-ease(0,.052,age)),.24,0);
    place(cards,x,y,z,-.18+fly*PI*.69,.22+fly*PI*1.48,
      side*(.21+fly*PI*.96),size,size,size);
  }
  // In triplicate. Land all three volleys to unfurl a little pair of paper
  // wings on the employee, echoing the six vanes of the company's insignia.
  function triplicate(frame,zone) {
    const age=frame.t-zone.at;
    if(age<.07 || age>.68 || frame.state?.reduceFX) return;
    if(frame.results?.[0]!=='hit'||frame.results[1]!=='hit'||frame.results[2]!=='hit') return;
    for(let i=0;i<6;i++) {
      const side=i<3?-1:1;
      const vane=i%3;
      const u=clamp((age-.07-.031*vane)/.54);
      if(!u||u>=1) continue;
      const rise=ease(0,.27,u);
      const release=ease(.43,1,u);
      const size=rise*(1-release)*(.24-.02*vane);
      const x=frame.enemyX+side*(.28+(.62-.12*vane)*rise+.79*release);
      const y=1+(.48-.23*vane)*rise+.76*release-.31*release*vane;
      const z=frame.enemyZ-.1-release*.34;
      const bank=-side*(1.04+.09*vane+.38*sin(u*2*PI));
      color.setRGB(.49*rise*(1-ease(.18,.45,u)),.52*vane,0);
      place(cards,x,y,z,-.21+release*5,side*(.24+release*3.1),bank,
        size*.79,size*1.81,size);
    }
  }
  return function update(f) {
    clock.value=f.t;
    cards.count=bits.count=0;
    if(f.rig?.rHand && f.rig?.lHand) {
      group.worldToLocal(f.rig.rHand.getWorldPosition(hands[0]));
      group.worldToLocal(f.rig.lHand.getWorldPosition(hands[1]));
    } else {
      hands[0].set(-.92,1.78,-.46);
      hands[1].set(.92,1.78,-.46);
    }
    trail.begin();
    if(f.state?.mode!=='victory') for(const zone of f.zones) paperStorm(f.t,zone);
    for(const strike of f.strikes) {
      paperStorm(f.t,strike);
      receipt(f,strike);
      if(strike.index===2) triplicate(f,strike);
    }
    trail.end();
    cards.visible=cards.count>0;
    bits.visible=bits.count>0;
    cards.instanceMatrix.needsUpdate=cards.instanceColor.needsUpdate=cards.visible;
    bits.instanceMatrix.needsUpdate=bits.instanceColor.needsUpdate=bits.visible;
  };
}
