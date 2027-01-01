import * as THREE from 'three';
import { drawEmblem } from './emblem.js';

// The floating employee-satisfaction survey. The live readout follows damage
// and healing. The crash can be discovered even when the ship is off camera.
function morale(ctx) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 96;
  const pen = canvas.getContext('2d',{alpha:false});
  const texture = new THREE.CanvasTexture(canvas);
  texture.name = 'HALCYON • MORALE';
  texture.colorSpace = THREE.SRGBColorSpace;
  const recent = [];
  const chart = Array.from({length:16},(_,i)=>69+Math.round(Math.cos(i*1.9)*9)-i*.9);
  let value = 62, crash = false;
  function print() {
    const c = pen;
    chart.push(value);
    chart.shift();
    c.fillStyle='#b77f45';
    c.fillRect(0,0,384,96);
    c.fillStyle='#211c34';
    c.fillRect(4,4,376,88);
    c.fillStyle='#f8cb72';
    drawEmblem(c,46,45,64);
    c.textAlign='center';
    c.fillStyle='#fff1d0';
    c.font='bold 29px sans-serif';
    c.fillText('MORALE',147,38);
    c.font='bold 42px sans-serif';
    c.fillStyle=value>49 ? '#ffd47d' : '#ff8b69';
    c.fillText(value+'%',147,80);
    c.strokeStyle='#50405a';
    c.lineWidth=1.8;
    c.beginPath();
    for (let i=0;i<6;i++) {
      c.moveTo(222+i*29,13);
      c.lineTo(222+i*29,83);
    }
    for (let i=0;i<4;i++) {
      c.moveTo(222,16+i*22);
      c.lineTo(367,16+i*22);
    }
    c.stroke();
    c.beginPath();
    c.strokeStyle=c.fillStyle;
    c.lineWidth=6;
    c.lineJoin='round';
    for (let i=0;i<chart.length;i++) {
      const x=222+145*i/(chart.length-1);
      const y=78-.59*chart[i];
      if(i===0) c.moveTo(x,y);
      else c.lineTo(x,y);
    }
    c.stroke();
    texture.needsUpdate=true;
  }
  function reset() {
    recent.length=0;
    crash=false;
    value=Math.max(20,73-5*(ctx.state.index||0));
    print();
  }
  const off = [
    ctx.on?.('duel', reset),
    ctx.on?.('healed',()=>{
      recent.length=0;
      value=Math.min(100,value+21);
      print();
    }),
    ctx.on?.('hit',({target,damage})=>{
      if (ctx.state.mode!=='fight' || !(damage>0)) return;
      if (target==='boss') {
        recent.length=0;
        value=Math.min(100,value+Math.round(damage));
      } else {
        value=Math.max(0,value-Math.round(damage));
        const now=ctx.state.time;
        recent.push({now,damage});
        while(recent.length && now-recent[0].now>5) recent.shift();
        const sum=recent.reduce((total,v)=>total+v.damage,0);
        if(!crash && sum>=50) {
          crash=true;
          value=0;
          ctx.emit?.('moraleCrash',{damage:sum,index:ctx.state.index});
        }
      }
      print();
    })
  ];
  reset();
  return {texture,dispose(){off.forEach(fn=>fn?.());texture.dispose();}};
}

function airframe() {
  const g = new THREE.BufferGeometry();
  const p=[], a=[], ix=[];
  const tau=Math.PI*2;
  function point(x,y,z,part,u=0,v=0) {
    p.push(x,y,z);
    a.push(part,u,v);
    return p.length/3-1;
  }
  function face(i,j,k,l) { ix.push(i,j,k,i,k,l); }
  function box(x,y,z,w,h,d,part,slot=0){
    const i=p.length/3;
    for(let v=0;v<8;v++) point(x+((v&1)-.5)*w,y+(((v>>1)&1)-.5)*h,z+(((v>>2)&1)-.5)*d,part,slot);
    face(i,i+2,i+3,i+1); face(i+4,i+5,i+7,i+6);
    face(i,i+1,i+5,i+4); face(i+2,i+6,i+7,i+3);
    face(i,i+4,i+6,i+2); face(i+1,i+3,i+7,i+5);
  }
  function envelope(x0,y,z,w,r,part,n=8,m=8) {
    for(let row=0;row<=n;row++) {
      const t=Math.PI*row/n;
      const x=x0-w*Math.cos(t);
      const radius=Math.max(.001,r*Math.sin(t)*(1.-.17*Math.cos(t)));
      for(let col=0;col<=m;col++) {
        const angle=(col/m-.5)*tau;
        const i=point(x,y+radius*Math.sin(angle),z+radius*Math.cos(angle),part,x,angle);
        if(col && row) face(i-m-2,i-1,i,i-m-1);
      }
    }
  }
  // Rigid hull with tapered afterbody and four swept fins.
  envelope(0,0,0,7.55,2.18,0,28,24);
  for(let k=0;k<4;k++) {
    const c=Math.cos(tau*k/4),s=Math.sin(tau*k/4);
    function blade(x,h,part) { return point(x,c*h,s*h,part,x,h); }
    function foil(x1,h1,x2,h2,x3,h3,x4,h4,part) {
      face(blade(x1,h1,part),blade(x2,h2,part),blade(x3,h3,part),blade(x4,h4,part));
    }
    foil(-7.5,.12,-7.93,2.75,-6.5,2.75,-3.65,1.08,6);
    foil(-7.93,2.75,-7.96,2.89,-6.48,2.89,-6.5,2.75,2);
    foil(-6.5,2.75,-6.48,2.89,-3.40,1.17,-3.65,1.08,2);
  }
  // Observation gallery. One illuminated cabin for each remaining employee.
  envelope(.52,-2.18,0,3.25,.55,1,12,8);
  box(.5,-2.53,0,4.13,.10,.7,2);
  for (let i=0;i<8;i++) box(-1.26+i*.5,-2.31,.526,.327,.20,.045,3,i);
  box(2.919,-2.23,.31,.63,.22,.22,2);
  for (const side of [-1,1]) {
    const z=side*1.55;
    box(-3.25,-1.31,z,.35,1.06,.22,2);
    envelope(-3.15,-1.78,z,1.,.35,2);
    envelope(-3.67,-1.78,z,.65,.29,1);
    box(-4.29,-1.78,z,.14,.11,1.73,5,z);
    box(-4.29,-1.78,z,.14,1.73,.11,5,z);
  }
  box(1.,2.29,0,.067,.48,.067,1);
  box(1.,2.58,0,.139,.139,.139,4);
  box(-7.89,2.91,0,.15,.15,.15,4);
  envelope(7.53,0,0,.13,.26,2);
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('panel',new THREE.Float32BufferAttribute(a,3));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export default function airship(ctx,sun) {
  const readout=morale(ctx);
  const uniforms={
    billboard:{value:readout.texture},
    sun:{value:sun}, flight:{value:0}, eclipse:{value:0}, darkCabins:{value:0}
  };
  const mat=new THREE.ShaderMaterial({
    name:'The survey • lacquer, canvas and foil',
    uniforms,side:THREE.DoubleSide,
    vertexShader: /*glsl*/`
      attribute vec3 panel;
      varying vec3 surface, worldN, worldP;
      uniform float flight;
      void main() {
        vec3 p=position;
        if(panel.x==5.) {
          float theta=flight*11.;
          vec2 center=vec2(-1.78,panel.y);
          p.yz=center+mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*(p.yz-center);
        }
        worldN=mat3(modelMatrix)*normal;
        worldP=(modelMatrix*vec4(p,1.)).xyz;
        surface=panel;
        gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
      }
    `,
    fragmentShader: /*glsl*/`
      varying vec3 surface, worldN, worldP;
      uniform vec3 sun;
      uniform float flight,eclipse,darkCabins;
      uniform sampler2D billboard;
      void main() {
        vec3 n=normalize(worldN)*(gl_FrontFacing?1.:-1.);
        vec3 eye=normalize(cameraPosition-worldP);
        vec3 brass=vec3(.75,.39,.115);
        vec3 plum=vec3(.086,.036,.077);
        vec3 base=plum, light=vec3(0.);
        float part=surface.x;
        if(part<.5) {
          float x=surface.y;
          float angle=surface.z;
          float rib=abs(fract(x*1.25)-.5);
          float seam=abs(fract(angle*3.82)-.5);
          float fine=max(1.-smoothstep(.025,.10,rib),1.-smoothstep(.02,.08,seam));
          base=mix(vec3(.48,.36,.26),vec3(.87,.69,.48),.5+.5*sin(angle));
          if(angle<-.64 || x< -5.5 || x>7.0) base=plum;
          if(abs(abs(angle)-.63)<.044 || abs(abs(angle)-.72)<.018 || abs(x+5.5)<.09 || abs(x-7.)<.06) base=brass;
          base*=1.-.25*fine;
          vec2 uv=vec2((x+3.9)/9.,angle/1.025+.5);
          if(all(lessThan(abs(uv-.5),vec2(.5)))) {
            base=vec3(.018,.009,.024);
            light=texture2D(billboard,uv).rgb*1.22;
          }
        } else if(part>1.5 && part<2.5) base=brass;
        else if(part>2.5 && part<3.5 && surface.y>=darkCabins) light=vec3(1.55,.93,.32);
        else if(part>3.5 && part<4.5) light=vec3(3.1,1.32,.24)*smoothstep(.68,.98,sin(flight*3.7));
        else if(part>5.5) {
          // Integral inlay on each fin. No duplicate coplanar triangles.
          float stripe=abs(surface.z-1.81-.092*(surface.y+7.93));
          base=mix(brass,plum,smoothstep(.068,.11,stripe));
        }
        float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float spec=pow(max(0.,dot(reflect(-eye,n),sun)),22.);
        vec3 key=vec3(1.,.63,.35)*max(0.,dot(n,sun));
        vec3 paint=base*(vec3(.30,.25,.35)+.19*n.y+key)+light;
        paint+=(.28*rim+1.5*spec)*vec3(1.,.56,.24);
        float haze=.14+.18*pow(max(0.,dot(-eye,sun)),4.);
        vec3 fog=mix(vec3(.92,.407,.29),vec3(.42,.21,.29),eclipse);
        paint*=mix(vec3(1.),vec3(.76,.76,1.01),eclipse);
        gl_FragColor=vec4(mix(paint,fog,haze),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const craft = new THREE.Mesh(airframe(),mat);
  craft.name='HALCYON • Anonymous employee survey';
  ctx.scene.add(craft);
  let t=0;
  function update(state,dt) {
    if (!(state.reduceFX ?? state.reducedMotion)) t+=dt;
    const angle=1.58+t*.035;
    craft.position.set(72*Math.sin(angle),8.15+1.19*Math.sin(.22*t),-72*Math.cos(angle));
    craft.rotation.set(.03*Math.sin(.33*t),-angle,.023*Math.sin(.43*t),'YXZ');
    uniforms.flight.value=t;
    uniforms.eclipse.value=THREE.MathUtils.damp(uniforms.eclipse.value,state.phase===2?1:0,6.5,dt);
    uniforms.darkCabins.value=state.mode==='win'?8:(state.index||0);
  }
  update(ctx.state,0);
  return {update,dispose(){
    readout.dispose();
    craft.removeFromParent();
    craft.geometry.dispose();
    mat.dispose();
  }};
}
