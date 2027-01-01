import * as THREE from 'three';
import { contains } from '../combat/zones.js';
import { SUN } from './sky.js';

// A pane keeps the damage from earlier duels. The first impact fractures the
// laminate, a second sends the broken pieces out into the cloud layer.
function randomSequence(seed) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

function breakageAtlas() {
  // Four original patterns. R is a fracture lip, G is a missing piece,
  // B is the dark edge seen through the thickness of the laminate.
  const canvas=document.createElement('canvas');
  const size=192;
  canvas.width=size*4;
  canvas.height=size*3;
  const ctx=canvas.getContext('2d');
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.globalCompositeOperation='lighter';
  const rand=randomSequence(2018);
  function crack(x,y,u,v,thickness) {
    ctx.lineWidth=thickness*1.4;
    ctx.strokeStyle='#0000cf';
    ctx.beginPath();
    ctx.moveTo(x+1,y+1.8);ctx.lineTo(u+1,v+1.8);ctx.stroke();
    ctx.lineWidth=thickness;
    ctx.strokeStyle='#ff0000';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  }
  for(let variant=0;variant<4;variant++) {
    ctx.save();
    ctx.translate((.5+variant)*size,size*1.5);
    ctx.beginPath();ctx.rect(-size*.5,-size*1.5,size,size*3);ctx.clip();
    const count=12+variant*2;
    const rays=[];
    for(let i=0;i<count;i++) {
      const angle=(i+rand()*.61)*Math.PI*2/count;
      const reach=.77+rand()*.39;
      const points=[[0,0]];
      let x=0,y=0;
      for(let k=1;k<=8;k++) {
        const length=[0,10,26,39,57,78,104,140,180][k]*reach;
        const a=angle+(rand()-.5)*.16;
        const u=length*Math.sin(a),v=1.65*length*Math.cos(a);
        const thickness=(.72+rand()*.65)*(2.92-.255*k);
        crack(x,y,u,v,thickness);
        if(k>3 && rand()<.58) crack(x,y,x+41*Math.sin(a+.6),y+55*Math.cos(a+.6),.9);
        points.push([u,v]); x=u;y=v;
      }
      rays.push(points);
    }
    ctx.fillStyle='#00ff00';
    ctx.beginPath();
    for(let i=0;i<count;i++) ctx.lineTo(...rays[i][rand()>.66?3:4]);
    ctx.closePath();ctx.fill();
    for(let i=0;i<count;i++) {
      const next=(i+1)%count;
      for(let j=1;j<=6;j++) {
        if(j!==4 && rand()>.81-j*.067) continue;
        const k=rand()>.77 ? j+1 : j;
        crack(...rays[i][j],...rays[next][k],.67+rand()*1.6);
      }
    }
    ctx.restore();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.name='Spalled safety glass';
  return texture;
}

function panes(clock,phase,atlas,nearCut) {
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sun:{value:SUN},phase,clock,atlas:{value:atlas}},
    vertexShader:`
      attribute vec4 damage;
      varying vec3 vWall, vNormal;
      varying vec2 vUv;
      varying vec4 vBreak;
      void main(){
        vWall=position; vNormal=normal; vUv=uv;
        vBreak=damage;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vWall, vNormal;
      varying vec2 vUv;
      varying vec4 vBreak;
      uniform vec3 sun;
      uniform float phase, clock;
      uniform sampler2D atlas;
      void main() {
        ${nearCut}
        vec3 ray=normalize(vWall-cameraPosition);
        vec3 bounce=reflect(ray,vNormal);
        float f=1.-abs(dot(ray,vNormal));
        float edge=1.-smoothstep(.0,.05,min(vUv.x,1.-vUv.x));
        float sky=smoothstep(-.21,.61,bounce.y);
        float high=pow(max(0.,dot(sun,bounce)),35.);
        vec3 tint=mix(vec3(.022,.025,.059),vec3(.052,.10,.16),sky);
        tint+=vec3(1.4,.6,.21)*high;
        // Reflected sky, a blurred ceiling light and a secondary laminated edge.
        float horizon=1.-smoothstep(.08,.24,abs(bounce.y-.05));
        float reflectedLight=abs(bounce.y-.32-bounce.x*.064);
        float lightBand=1.-smoothstep(.0,.12,reflectedLight);
        tint+=vec3(.45,.21,.09)*horizon+vec3(.61,.48,.28)*lightBand;
        float alpha=.082+.28*f*f+.12*edge+.15*high+.05*lightBand;
        float haze=smoothstep(8.4,14.,vWall.y)+1.-smoothstep(.12,2.35,vWall.y);
        alpha+=haze*.19;
        tint*=1.-haze*.63;
        float stripe=abs(vWall.y-10.78);
        float rule=1.-smoothstep(.006,.022,min(stripe,min(abs(stripe-.06),abs(stripe-.12))));
        tint=mix(tint,vec3(.77,.54,.22),rule*.5);
        alpha+=rule*.17;
        tint+=phase*vec3(.095,.02,.12);
        float age=clock-vBreak.x;
        if(vBreak.y>.5 && age>=0. && abs(vWall.y-vBreak.z)<3.72){
          float u=vBreak.w<0.?1.-vUv.x:vUv.x;
          vec2 local=vec2((u-.5)*2.48,vWall.y-vBreak.z);
          float distanceToBreak=length(local);
          float reveal=smoothstep(0.,.32,age*28.+.06-distanceToBreak);
          float flash=1.-smoothstep(.0,.19,age);
          vec2 tex=vec2((abs(vBreak.w)-1.+clamp(u,.008,.992))*.25,.5+local.y/7.44);
          vec3 cracks=texture2D(atlas,tex).rgb;
          float glare=flash*reveal/(1.+distanceToBreak*distanceToBreak*1.45);
          float rim=cracks.r*reveal;
          float shadow=cracks.b*reveal;
          tint=mix(tint,vec3(.015,.017,.047),shadow);
          tint+=vec3(.72,.94,1.2)*rim*(.86+high+flash*3.);
          tint+=vec3(2.1,1.45,.7)*glare;
          alpha+=.32*shadow+rim*.44+glare*.65;
          if(vBreak.y>1.5) alpha*=1.-cracks.g*smoothstep(0.,.07,age);
        }
        gl_FragColor=vec4(tint,min(alpha,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function makeShards(clock,nearCut) {
  const random=randomSequence(771);
  const count=192;
  const position=new THREE.BufferAttribute(new Float32Array(count*9),3);
  const start=new THREE.BufferAttribute(new Float32Array(count*12),4).setUsage(THREE.DynamicDrawUsage);
  const motion=new THREE.BufferAttribute(new Float32Array(count*12),4).setUsage(THREE.DynamicDrawUsage);
  for(let i=0;i<count;i++) {
    const w=.021+random()**2*.203, h=w*(.81+random()*1.94);
    position.setXYZ(i*3,-w,-.5*h,0);
    position.setXYZ(i*3+1,w,.05*h,0);
    position.setXYZ(i*3+2,-random()*w,h,0);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',position);
  geometry.setAttribute('start',start);
  geometry.setAttribute('motion',motion);
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    uniforms:{clock},
    vertexShader:`
      attribute vec4 start, motion;
      varying vec3 vWall;
      varying float glint, fade;
      uniform float clock;
      void main(){
        float age=clock-start.w;
        if(start.w<.001 || age<0. || age>1.8) {gl_Position=vec4(3.,3.,3.,1.);return;}
        float a=motion.w*(age+.832), b=a*.717;
        vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
        vec3 piece=vec3(p.x*cos(b),p.y,p.x*sin(b));
        vec3 gravity=vec3(0.,-6.55*age*age,0.);
        vWall=start.xyz+motion.xyz*age+gravity+piece;
        glint=pow(abs(cos(a+b)),9.);
        fade=1.-smoothstep(.89,1.79,age);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(vWall,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vWall;
      varying float glint,fade;
      void main(){
        ${nearCut}
        gl_FragColor=vec4(mix(vec3(.025,.04,.1),vec3(2.7,2.5,1.77),glint),(.56+glint*.43)*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Blown glass fragments';
  mesh.frustumCulled=false;
  mesh.renderOrder=-101;
  mesh.visible=false;
  let next=0, last=-100;
  function burst({x,y,z},at) {
    last=Math.max(last,at);
    const l=Math.hypot(x,z);
    for(let i=0;i<32;i++) {
      const side=random()*9-4.5,normal=random()*7+1.4;
      const spin=random()*24-12,up=random()*10-3.3;
      const vx=(x*normal+z*side)/l,vz=(z*normal-x*side)/l;
      const px=x+side*z*.091/l,py=y+up*.09,pz=z-side*x*.091/l;
      for(let k=next*3;k<next*3+3;k++) {
        start.setXYZW(k,px,py,pz,at);
        motion.setXYZW(k,vx,up,vz,spin);
      }
      next=(next+1)%count;
    }
    start.needsUpdate=motion.needsUpdate=true;
  }
  function reset() {
    start.array.fill(0);
    start.needsUpdate=true;
    last=-100;
  }
  function update() {mesh.visible=clock.value-last<1.8;}
  return {mesh,burst,reset,update};
}

export default function fitGlass(ctx,root,geometry,nearCut) {
  const atlas=breakageAtlas();
  const clock={value:1},phase={value:0};
  const surface=panes(clock,phase,atlas,nearCut);
  const position=geometry.attributes.position;
  const damage=new THREE.BufferAttribute(new Float32Array(position.count*4),4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('damage',damage);
  const mesh=new THREE.Mesh(geometry,surface);
  mesh.name='Curtain wall';
  mesh.renderOrder=-100;
  const shards=makeShards(clock,nearCut);
  root.add(mesh,shards.mesh);
  const seed=randomSequence(4771);
  const panels=[];
  // Use the actual window centers so wider bays and gaps still match the art.
  for(let i=0;i<position.count;i+=6) {
    const x=(position.getX(i)+position.getX(i+2))*.5;
    const z=(position.getZ(i)+position.getZ(i+2))*.5;
    const pattern=(seed()>.5?1:-1)*(1+Math.floor(seed()*4));
    panels.push({i,x,z,pattern,y:1.52+seed()*2.68,severity:0});
  }

  function reset({index,practice}={}) {
    if(index>0&&!practice) return;
    damage.array.fill(0);damage.needsUpdate=true;
    for(const p of panels) p.severity=0;
    shards.reset();
  }
  function fracture(panel,force,delay) {
    const {i,y,pattern}=panel;
    const severity=panel.severity=force?2:panel.severity+1;
    const at=clock.value+delay;
    for(let j=i;j<i+6;j++) damage.setXYZW(j,at,severity,y,pattern);
    damage.needsUpdate=true;
    if(severity===2) shards.burst(panel,at);
    return panel;
  }
  function sound({x,y,z,severity},phase) {
    ctx.emit('glass',{x,y,z,phase,severity});
  }
  function strike({x,z,hit,zones,phase,move}) {
    if(!zones?.length || (hit?.grab&&hit.damage<30)) return;
    // Include pressure beyond the playable edge, which is 4m from the wall.
    const heavy=move?.charged || hit?.damage>=32;
    const pad=heavy?4.1:phase===2?3.35:2.65;
    const hits=panels.filter(p=>p.severity<2 && zones.some(zone=>contains(zone,p.x,p.z,pad)));
    if(!hits.length) return;
    const range=p=>(p.x-x)**2+(p.z-z)**2;
    hits.sort((a,b)=>range(a)-range(b));
    let loudest;
    for(let i=0;i<Math.min(heavy?4:2,hits.length);i++) {
      const hit=fracture(hits[i],phase===2&&i===0,.019*i);
      if(!loudest||hit.severity>loudest.severity) loudest=hit;
    }
    sound(loudest,phase);
  }
  function shockwave({phase}) {
    if(phase!==2) return;
    const start=(ctx.state.index||0)%8;
    let first=null;
    // Six sequential pressure fractures, one for each wing unfolding.
    for(let j=0;j<6;j++) {
      const p=panels[(j*8+start+1)%panels.length];
      if(p.severity===2) continue;
      fracture(p,true,.036*j);
      if(!first) first=p;
    }
    if(first) sound(first,phase);
  }
  const off=[ctx.on('duel',reset),ctx.on('strike',strike),ctx.on('phase',shockwave)];
  return {
    update(state,dt) {
      clock.value+=dt;
      phase.value=THREE.MathUtils.damp(phase.value,state.phase===2?1:0,5,dt);
      shards.update();
      return phase.value;
    },
    dispose() {
      for(const remove of off) remove?.();
      atlas.dispose();
    }
  };
}
