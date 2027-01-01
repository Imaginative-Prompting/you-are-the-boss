// Room damage is driven by actual strike volumes. Missed attacks cost the
// company just as much marble as good ones.
import * as T from 'three';
import { drawEmblem } from '../arena/emblem.js';
import { contains } from '../combat/zones.js';

const { sin, cos, atan2, hypot, exp, PI, min, max } = Math;
const TAU = PI * 2;
const sat = n => max(0,min(1,n));
const floorY = .006;

function seeded(seed) {
  return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
}

// Two fracture masks in a single RGB atlas. Channels encode the cavity,
// broken lip catching the light, and molten seams, respectively.
function fractures() {
  const roll = seeded(8612);
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=512;
  const g=canvas.getContext('2d',{alpha:false});
  g.fillStyle='#000'; g.fillRect(0,0,1024,512);
  g.globalCompositeOperation='lighter';
  g.translate(256,256);
  function face(color,x,y,a,b,c,d,e=x,f=y) {
    g.fillStyle=color;
    g.beginPath(); g.moveTo(x,y); g.lineTo(a,b); g.lineTo(c,d); g.lineTo(e,f); g.fill();
  }
  function spall(x,y,s) {
    const dx=(roll()-.5)*s*1.8,dy=(roll()-.5)*s*2;
    face('#ba0000',x-s,y+dy,x+dx,y-s,x+.7*s,y,x-dx,y+s);
    face(roll()<.3?'#00a030':'#004b00',x-s,y+dy,x+dx,y-s,x+dx*.5,y-.3*s);
  }
  function split(x,y,angle,len,r,depth) {
    const steps=Math.ceil(len/(9+roll()*14));
    const dl=len/steps;
    let w=r;
    for(let i=0;i<steps;i++) {
      const a=angle+(roll()-.5)*1.1;
      const dx=cos(a),dy=sin(a);
      const X=x+dx*dl,Y=y+dy*dl;
      const v=r*(1-(i+1)/steps)*(.45+roll()*.8);
      function strip(tint,l,h) {
        face(tint,x-l*w*dy,y+l*w*dx,
          X-l*v*dy,Y+l*v*dx, X-h*v*dy,Y+h*v*dx, x-h*w*dy,y+h*w*dx);
      }
      strip('#530000',-2.6,2.6);
      strip('#e30000',-1.1,1.1);
      strip(roll()<.32?'#008500':'#003900',.78,1.45);
      strip(roll()<.8?'#0000f0':'#00008a',-.5,.44);
      if(depth>0 && i>0 && roll()<.32) {
        split(x,y,a+(roll()>.5?1:-1)*(.6+roll()*.8),dl*(1.3+roll()*3.3),w*.63,depth-1);
      }
      if(roll()<.65) spall(x+(roll()-.5)*w*6,y+(roll()-.5)*w*6,1+w*roll());
      x=X; y=Y; w=v;
    }
  }
  function soot(x,y,r,opacity) {
    const s=g.createRadialGradient(x,y,0,x,y,r);
    s.addColorStop(0,'rgba(255,0,0,'+opacity+')'); s.addColorStop(1,'rgba(255,0,0,0)');
    g.fillStyle=s; g.fillRect(x-r,y-r,r*2,r*2);
  }

  soot(0,0,130,.48);
  for(let i=0;i<13;i++) {
    const angle=(i+.75*roll())*TAU/13;
    split(0,0,angle,130+roll()*109,2.2+roll()*5,2);
  }
  for(let i=0;i<205;i++) {
    const angle=roll()*TAU,d=178*roll()**1.8;
    spall(d*sin(angle),d*cos(angle),1.2+(1-d/190)*roll()*5.5);
  }
  g.translate(512,0);
  // A long cut shares the same tilted, chipped cross-section as the crater.
  for(let i=0;i<10;i++) soot((roll()-.5)*14,(i-4.5)*39,53+roll()*43,.38);
  split(0,0,PI/2,240,15,2);
  split(0,0,-PI/2,240,15,2);
  for(let i=0;i<15;i++) {
    const y=(roll()-.5)*384;
    split(0,y,(i%2?PI:0)+(roll()-.5)*1.3,55+roll()*146,1.6+roll()*4,1);
  }
  for(let i=0;i<175;i++) spall((roll()-.5)*200,(roll()-.5)*379,1.5+roll()*5);
  const atlas=new T.CanvasTexture(canvas);
  atlas.anisotropy=2;
  atlas.name='Obsidian fracture masks';
  return atlas;
}

function severanceLetter() {
  const canvas=document.createElement('canvas');
  canvas.width=192; canvas.height=256;
  const g=canvas.getContext('2d');
  g.fillStyle='#eee6d3'; g.fillRect(0,0,192,256);
  g.fillStyle='#bd8536'; drawEmblem(g,34,31,39);
  g.fillStyle='#30233e'; g.font='bold 15px sans-serif';
  g.fillText('H A L C Y O N',65,36);
  g.fillRect(16,52,160,2);
  g.fillText('EXIT SURVEY',16,80);
  g.font='10px sans-serif';
  g.fillText('Why have you chosen to leave?',16,100);
  for(let i=0;i<3;i++) {
    g.fillRect(16,114+i*19,8,8);
    g.fillText(['Voluntary resignation','Personal growth','Other choice you made'][i],31,122+i*19);
  }
  g.fillRect(16,230,160,1);
  g.save(); g.translate(102,191); g.rotate(-.2);
  g.strokeStyle=g.fillStyle='#bb3227'; g.lineWidth=3; g.strokeRect(-69,-14,138,29);
  g.font='bold 18px sans-serif'; g.textAlign='center'; g.fillText('MANDATORY',0,7);
  g.restore();
  const t=new T.CanvasTexture(canvas);
  t.name='Mandatory exit survey'; t.colorSpace=T.SRGBColorSpace;
  return t;
}

// An asymmetric splinter with a polished top and rougher fracture faces.
function slab() {
  const p=[], t=[];
  const outline=[[-.51,-.18],[-.22,-.52],[.27,-.44],[.5,-.21],[.18,.54],[-.32,.23]];
  const top=outline.map(([x,z])=>[x*.84,.18,z*.84]);
  const lip=outline.map(([x,z])=>[x,.09,z]);
  const base=outline.map(([x,z])=>[x*.78-.09,-.16,z*.74+.06]);
  function tri(a,b,c,k) {
    p.push(...a,...c,...b); t.push(k,k,k);
  }
  for(let i=0;i<6;i++) {
    const j=(i+1)%6;
    tri(top[i],top[j],[0,.18,0],.34);
    tri(top[i],lip[i],lip[j],1);
    tri(top[i],lip[j],top[j],1);
    tri(lip[i],base[i],base[j],.18);
    tri(lip[i],base[j],lip[j],.48);
    tri(base[j],base[i],[0,-.16,0],.24);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('cut',new T.Float32BufferAttribute(t,1));
  geo.computeVertexNormals();
  return geo;
}

const out=`
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
`;

const surfaces = {
  scar: {
    vertex: `
      varying vec2 vUv;
      varying vec2 vXZ;
      void main() {
        vUv=uv;
        vec4 p=instanceMatrix*vec4(position,1.);
        vXZ=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragment: `
      varying vec2 vUv;
      varying vec2 vXZ;
      uniform sampler2D cracks;
      void main() {
        if(dot(vXZ,vXZ)>342.) discard;
        vec2 p=vUv-.5;
        vec3 f=texture2D(cracks,vec2((vUv.x+data.x)*.5,vUv.y)).rgb;
        float ink=max(f.r,max(f.g,f.b));
        float reveal=1.-smoothstep(.416,.497,max(abs(p.x),abs(p.y)));
        float a=ink*data.z*reveal;
        if(a<.012) discard;
        float glow=data.y*data.y;
        vec3 cavity=vec3(.003,.003,.007)+f.g*vec3(.31,.28,.25);
        vec3 heat=vec3(4.,.57+.94*glow,.07+.18*glow)*glow;
        gl_FragColor=vec4(cavity+heat*(f.b+.09*f.r),a);
        `+out+`
      }`,
  },
  chip: {
    vertex: `
      uniform bool revealing;
      attribute float cut;
      varying vec3 tint;
      void main() {
        vec4 p=instanceMatrix*vec4(position,1.);
        // During the close-up, contract foreground shards around their
        // own centers and leave the new visor's silhouette unobstructed.
        if(revealing) {
          vec4 center=instanceMatrix[3];
          vec4 clip=projectionMatrix*viewMatrix*center;
          vec2 ndc=clip.xy/max(.01,clip.w);
          float edge=max(abs(ndc.x),abs(ndc.y-.41)*.59);
          float size=smoothstep(.32,.64,edge)*smoothstep(2.4,5.5,clip.w);
          p.xyz=mix(center.xyz,p.xyz,size);
        }
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        vec3 v=normalize(cameraPosition-p.xyz);
        vec3 s=normalize(vec3(-.38,.47,-1.));
        float lit=.5+.5*dot(n,s);
        float shine=pow(max(0.,dot(n,normalize(s+v))),34.);
        // A broad rough top carries little glare once the shard is flat.
        shine*=mix(.036+.095*data.x,1.,max(data.z,smoothstep(.74,.88,cut)));
        vec3 stone=vec3(.01,.015,.032)+cut*vec3(.074,.085,.099);
        vec3 metal=vec3(.83,.38,.09)*(.46+cut);
        tint=mix(stone,metal,data.x)*(.36+lit*lit*1.7)
            +vec3(3.8,2.2,1.3)*shine*(.23+cut)
            +data.y*cut*vec3(2.6,.53,.06);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragment: `
      varying vec3 tint;
      void main() {
        gl_FragColor=vec4(tint,1.);
        `+out+`
      }`,
  },
  paper: {
    vertex: `
      varying vec2 vUv;
      varying float light;
      void main() {
        vUv=uv;
        float phase=attributes.x+uv.y*4.8;
        vec3 pos=position;
        pos.y+=sin(phase)*abs(attributes.y)*.09;
        vec4 p=instanceMatrix*vec4(pos,1.);
        vec3 n=normalize(mat3(instanceMatrix)*vec3(0.,1.,.43*cos(phase)*attributes.y));
        light=.43+.53*abs(dot(n,normalize(vec3(-.38,.43,-1.))));
        gl_Position=projectionMatrix*viewMatrix*p;
        data.z*=smoothstep(1.5,4.,gl_Position.w);
      }`,
    fragment: `
      varying vec2 vUv;
      varying float light;
      uniform sampler2D documentMap;
      void main() {
        vec3 c=texture2D(documentMap,vUv).rgb;
        if(!gl_FrontFacing) c=mix(c,vec3(.88,.8,.72),.78);
        if(data.y<0.) {
          float track=abs(abs(vUv.x-.13-.64*vUv.y)-.12);
          c*=.24+.76*smoothstep(.064,.091,track);
        }
        gl_FragColor=vec4(c*light,data.z);
        `+out+`
      }`,
  },
  shade: {
    vertex: `
      varying vec2 local;
      void main() {
        local=position.xz*2.;
        gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragment: `
      varying vec2 local;
      void main() {
        float q=max(0.,1.-dot(local,local));
        gl_FragColor=vec4(.002,.002,.008,data.z*q*q);
        `+out+`
      }`,
  },
};

// Four small instanced draws, zero per-piece materials or scene objects.
// Matrices built directly in world space. Sorting keeps effects under tells.
function batch(scene,key,geometry,limit,order,uniforms={}) {
  const transparent=key!=='chip';
  const floor=key==='scar'||key==='shade';
  const shader=surfaces[key];
  const material=new T.ShaderMaterial({
    uniforms,transparent,depthWrite:!transparent,
    polygonOffset:floor,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    side:key==='paper'?T.DoubleSide:T.FrontSide,
    vertexShader:'attribute vec3 attributes;\nvarying vec3 data;\n'+
      shader.vertex.replace('void main() {','void main() { data=attributes;'),
    fragmentShader:'varying vec3 data;\n'+shader.fragment,
  });
  material.forceSinglePass=true;
  const param=new T.InstancedBufferAttribute(new Float32Array(limit*3),3);
  param.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('attributes',param);
  const mesh=new T.InstancedMesh(geometry,material,limit);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.name='Arena damage • '+key;
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  mesh.count=0;
  scene.add(mesh);
  return {
    start() { mesh.count=0; },
    put(matrix,x,y,z) {
      param.setXYZ(mesh.count,x,y,z);
      mesh.setMatrixAt(mesh.count++,matrix);
    },
    end() {
      if(mesh.count) {
        param.needsUpdate=true;
        mesh.instanceMatrix.needsUpdate=true;
      }
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose(); material.dispose(); mesh.dispose();
    },
  };
}

export function init(ctx) {
  const {scene}=ctx;
  const plane=()=>new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const scars=[], chips=[], sheets=[];
  const maxScars=24,maxChips=160,maxSheets=32;
  const cracks=fractures(), form=severanceLetter();
  const scar=batch(scene,'scar',plane(),maxScars,-40,{cracks:{value:cracks}});
  const revealing={value:false};
  const chip=batch(scene,'chip',slab(),maxChips,0,{revealing});
  const paper=batch(scene,'paper',new T.PlaneGeometry(1,1,1,7).rotateX(-PI/2),maxSheets,-8,
    {documentMap:{value:form}});
  const shade=batch(scene,'shade',plane(),maxSheets+maxChips,-35);
  const batches=[scar,chip,paper,shade];
  const rand=seeded(1920547);
  const between=(a,b)=>a+(b-a)*rand();
  const matrix=new T.Matrix4(), scale=new T.Vector3(), euler=new T.Euler(0,0,0,'YXZ');
  let clock=0;

  function mark(x,z,diameter,strength=1,yaw=rand()*TAU,length=0) {
    if(x*x+z*z>334) return;
    // Let the latest hit read, even if several attacks land on the same tile.
    for(const m of scars) {
      if(hypot(x-m.x,z-m.z)<diameter*.25) m.alpha*=.54;
    }
    if(scars.length===maxScars) scars.shift();
    scars.push({x,z,yaw,diameter,length,born:clock,alpha:strength,life:10+strength*13});
  }

  function throwChip(x,z,yaw,power,speed,delay=0) {
    if(x*x+z*z>332) return;
    if(chips.length===maxChips) chips.shift();
    const brass=rand()<.22;
    const size=(.04+rand()**2*.24)*power*(brass?.62:1);
    chips.push({
      x,y:.048,z,vx:-sin(yaw)*speed,vy:between(1,6.2)*power,vz:-cos(yaw)*speed,
      pitch:0,roll:0,yaw:rand()*TAU,spin:between(-18,18),size,brass,
      depth:between(.6,brass?2.7:1.65),power,age:-delay,life:between(2.8,6.8),nextKick:.3
    });
  }

  function upheaval(x,z,radius,n,power) {
    for(let i=0;i<n;i++) {
      const a=(i+rand())*TAU/n, d=radius*(.05+.76*rand()**2);
      throwChip(x-sin(a)*d,z-cos(a)*d,a+between(-.5,.5),power,between(1.3,6)*power,d*.019);
    }
  }

  function deskHit({x,z,phase,transform}) {
    const a=atan2(x,z), n=transform?3:phase===2?7:5;
    for(let i=0;i<n;i++) {
      if(sheets.length===maxSheets) sheets.shift();
      const yaw=a+between(-1.14,1.14);
      const speed=between(1.2,7),d=between(-1.4,1.4);
      sheets.push({
        x:x+d*cos(a),z:z-d*sin(a),y:between(.94,1.21),
        vx:-sin(yaw)*speed,vz:-cos(yaw)*speed,vy:between(2,7),
        yaw:rand()*TAU,spin:between(-5,5),phase:rand()*TAU,
        age:0,size:between(.21,.29),life:between(9,13),nextKick:.86,stamped:false
      });
    }
  }

  // Old debris remains physical. Grabs draw pieces back inward, beams split
  // a lane, and a sweep sends loose shards tangentially through the room.
  function displace(zone,pull,id) {
    for(const list of [chips,sheets]) {
      const leaf=list===sheets;
      for(const p of list) {
        if(p.age<.12||!contains(zone,p.x,p.z,.35)) continue;
        const yaw=zone.yaw||0;
        let a=atan2(zone.x-p.x,zone.z-p.z);
        if(pull) a+=PI;
        else if(zone.shape==='line') {
          const side=(p.x-zone.x)*cos(yaw)-(p.z-zone.z)*sin(yaw);
          a=yaw+(side>0?-1.25:1.25);
        } else if(id===4||id===12||zone.shape==='arc') a+=1.13;
        const speed=between(1.35,leaf?5.7:4.1);
        p.vx=p.vx*.28-sin(a)*speed;
        p.vz=p.vz*.28-cos(a)*speed;
        p.vy=between(1.45,leaf?4.2:3.5);
        p.y=max(.036,p.y);
        p.spin=between(-8,8);
        p.nextKick=p.age+.25;
      }
    }
  }

  function strike({move,hit,zones=[],index=0,phase}) {
    const id=move?.id;
    for(const zone of zones) {
      const {shape,x:cx,z:cz,yaw=0,inner=0,angle=TAU}=zone;
      const range=zone.range??zone.radius??4;
      if(!Number.isFinite(cx+cz+yaw+range)) continue;
      displace(zone,hit?.grab,id);
      if(shape==='spots') {
        // Reply All supplies its own flying documents.
        const power=id===2?.5:range>3?1:.74;
        mark(cx,cz,range*1.92,power);
        upheaval(cx,cz,range,id===2?4:range>3?32:10,power);
      } else if(shape==='line') {
        if(hit?.grab) continue;
        // Clip long beams to the actual wall.
        const dx=-sin(yaw),dz=-cos(yaw);
        const b=cx*dx+cz*dz;
        const along=min(range,-b+Math.sqrt(max(0,b*b+328-cx*cx-cz*cz)));
        const width=zone.width||3;
        if(along<1) continue;
        mark(cx+dx*along*.5,cz+dz*along*.5,width*1.4,.93,yaw,along);
        for(let i=0;i<18;i++) {
          const d=between(.6,along), side=rand()>.5?1:-1;
          throwChip(cx+dx*d,cz+dz*d,yaw+side*1.5,.78,between(1.8,5),d*.003);
        }
      } else if(shape==='arc'||id===4||id===12) {
        // A grazing sweep tears away pieces of the trim in its own direction.
        if(hit?.grab) continue;
        const n=shape==='arc'?14:26;
        const d=range*(id===6?.47:.73);
        for(let i=0;i<n;i++) {
          const a=yaw+angle*((i+rand())/n-.5);
          const r=d*between(.74,1.05);
          throwChip(cx-sin(a)*r,cz-cos(a)*r,a+1.12,.64,between(2,5),.075*i/n);
        }
        if(shape==='arc'&&id!==6) {
          const a=yaw+(index===1?-.55:.55);
          mark(cx-sin(a)*d,cz-cos(a)*d,2,.64,a+1.3,3.4);
        }
      } else if(inner>0) {
        for(let i=0;i<12;i++) {
          const a=yaw+TAU*(i+.5)/12, r=(range+inner)/2;
          const X=cx-sin(a)*r,Z=cz-cos(a)*r;
          if(i%2===0) mark(X,Z,3,.72);
          upheaval(X,Z,1.6,4,.78);
        }
      } else if(!hit?.grab) {
        mark(cx,cz,id===1?range*2:min(11,range*1.78));
        upheaval(cx,cz,range,34,phase===2?1.16:1);
      }
    }
  }

  function shadow(x,z,y,w,alpha) {
    if(y>.8) return;
    const r=w*1.8+y*.8;
    matrix.makeScale(r,1,r).setPosition(x+y*.14,floorY,z+y*.32);
    shade.put(matrix,0,0,.77*alpha/(1+y*9));
  }

  function updateChips(dt,intensity) {
    for(let i=chips.length-1;i>=0;i--) {
      const c=chips[i];
      c.age+=dt;
      if(c.age<0) continue;
      if(c.age>=c.life||c.x*c.x+c.z*c.z>342) {
        chips.splice(i,1);
        continue;
      }
      const d=min(c.age,dt);
      const s=c.size*sat((c.life-c.age)*1.7);
      const rest=.17*s+floorY;
      c.x+=d*c.vx; c.z+=d*c.vz;
      c.y+=d*(c.vy-9*d);
      c.vy-=18*d;
      c.yaw+=d*c.spin*.7;
      if(c.y<=rest) {
        c.y=rest;
        c.vy=c.vy< -1.9?-c.vy*.36:0;
        c.vx*=.57; c.vz*=.57; c.spin*=.62;
        c.pitch*=.42; c.roll*=.42;
      } else {
        c.pitch+=c.spin*d;
        c.roll+=c.spin*d*.37;
      }
      // Settle horizontal just before contact; preserve angular momentum in yaw.
      const tilt=sat((c.y-rest)/(c.size*.5));
      matrix.makeRotationFromEuler(euler.set(c.pitch*tilt,c.yaw,c.roll*tilt));
      matrix.scale(scale.set(s,s,s*c.depth)).setPosition(c.x,c.y,c.z);
      chip.put(matrix,c.brass?1:0,sat(1-c.age*1.45)**2*c.power*intensity,tilt);
      shadow(c.x,c.z,c.y,s*max(1,c.depth),1);
    }
  }

  function updateSheets(dt) {
    const damping=exp(-1.13*dt);
    for(let i=sheets.length-1;i>=0;i--) {
      const f=sheets[i];
      f.age+=dt;
      if(f.age>=f.life||f.x*f.x+f.z*f.z>332) {
        sheets.splice(i,1);
        continue;
      }
      const t=f.phase+f.age*5.7;
      const tilt=sat((f.y-.016)*4);
      if(f.y>.016) {
        f.x+=dt*(f.vx+1.08*sin(t));
        f.z+=dt*(f.vz+.96*cos(t*.86));
        f.vx*=damping; f.vz*=damping;
        f.y=max(.016,f.y+dt*f.vy);
        f.vy=max(-1.15+sin(t)*.29,f.vy-9.81*dt);
        f.yaw+=dt*f.spin*tilt;
      }
      const a=sat(f.life-f.age)*(.56+.44*tilt);
      matrix.makeRotationFromEuler(euler.set(.74*sin(t)*tilt,f.yaw,cos(t*.78)*tilt));
      matrix.scale(scale.set(f.size,f.size,f.size*1.36)).setPosition(f.x,f.y,f.z);
      paper.put(matrix,t,f.stamped?-max(tilt,.001):tilt,a);
      shadow(f.x,f.z,f.y,f.size*1.4,a);
    }
  }

  function duel({index,practice}) {
    chips.length=0; sheets.length=0;
    if(!index||practice) scars.length=0;
    else for(const m of scars) m.alpha*=.52;
  }
  function mode({mode}) {
    if(mode==='menu'||mode==='intro') duel({index:0});
  }
  // Compute actual per-frame displacement, including lunges and knockback.
  // No visual effect feeds a force back into the combat simulation.
  const wake=[{},{}];
  function contactMotion(actor,w,dt) {
    if(!actor) { w.speed=0; return; }
    const valid=w.ready&&dt>0;
    w.vx=valid?(actor.x-w.x)/dt:0;
    w.vz=valid?(actor.z-w.z)/dt:0;
    w.speed=hypot(w.vx,w.vz);
    if(w.speed>24) w.speed=0; // camera cut or a new duel
    w.x=actor.x; w.z=actor.z; w.ready=true;
  }

  function interact(p,leaf) {
    if(p.y>.27||p.age<p.nextKick) return;
    for(let i=0;i<2;i++) {
      const w=wake[i],chair=i===0&&ctx.state.phase===1;
      if(w.speed<.32) continue;
      const x=p.x-w.x,z=p.z-w.z,r2=x*x+z*z;
      if(r2>(chair?.87:i===1?.37:2.23)) continue;
      // A caster can leave tire tracks on the exit survey. Check each of
      // the five physical wheel locations, even when traversing sideways.
      if(chair) {
        const wheels=ctx.bossRig?.casters;
        let touch=!wheels;
        if(wheels) for(const wheel of wheels) {
          const m=wheel.matrixWorld.elements;
          const dx=m[12]-p.x,dz=m[14]-p.z;
          if(dx*dx+dz*dz<(leaf?.081:.045)) { touch=true; break; }
        }
        if(!touch) continue;
        if(leaf&&!p.stamped) {
          p.stamped=true;
          p.life=max(p.life,p.age+3);
          ctx.emit('paperTrail',{x:p.x,z:p.z});
        }
      }
      const speed=min(5,w.speed), push=speed*.39/max(.28,Math.sqrt(r2));
      const kick=between(.74,1.21);
      p.vx=(x*push+w.vx*.22)*kick;
      p.vz=(z*push+w.vz*.22)*kick;
      p.vy=(leaf?1.6:.52)+speed*.24*kick;
      p.y=max(.018,p.y);
      p.spin=between(-9,9);
      p.nextKick=p.age+.52;
      break;
    }
  }

  // Debris spirals upward as the mechanical orrery contracts. Its pull is
  // synchronized to normalized cut time on both the long and short reveal.
  function gather(progress) {
    const b=ctx.state.boss;
    if(!b||progress<.235||progress>=.5) return;
    const u=sat((progress-.235)/.249);
    const t=u*u*(3-2*u),a=t*1.65,c=cos(a),s=sin(a),r=1-.84*t;
    let count=0;
    for(const list of [sheets,chips]) for(const p of list) {
      if(!p.caught) {
        const dx=p.x-b.x,dz=p.z-b.z;
        if(dx*dx+dz*dz>64||count>=55) continue;
        p.caught={x:dx,y:p.y,z:dz,h:between(.7,2.15)};
        p.life=max(p.life,p.age+3.1);
        p.spin=between(-8,8);
      }
      count++;
      const start=p.caught;
      p.x=b.x+r*(c*start.x-s*start.z);
      p.z=b.z+r*(s*start.x+c*start.z);
      p.y=start.y*(1-t)+2.1*t+sin(t*PI)*start.h;
      p.vx=p.vy=p.vz=0;
    }
  }
  function eject() {
    const {mode,boss:b}=ctx.state;
    if(mode!=='transform'||!b) return;
    for(const list of [chips,sheets]) for(const p of list) {
      if(!p.caught) continue;
      p.caught=null;
      const a=atan2(p.x-b.x,p.z-b.z)+between(-.24,.24);
      const speed=between(4,10);
      p.vx=sin(a)*speed;
      p.vz=cos(a)*speed;
      p.vy=between(-1,4);
    }
    mark(b.x,b.z,8.2,.8);
    upheaval(b.x,b.z,4,17,1);
  }

  const off=[
    ctx.on('strike',strike),ctx.on('deskHit',deskHit),
    ctx.on('duel',duel),ctx.on('mode',mode),ctx.on('phase',eject)
  ];

  return {
    update(dt) {
      const {mode,modeTime,paused,reduceFX}=ctx.state;
      if(paused) return;
      // Match the stop-frame and slow motion of the final blow.
      if(mode==='victory'||mode==='defeat') {
        const slowed=max(0,min(modeTime,1.4)-max(.14,modeTime-dt));
        dt=slowed*.4+max(0,min(dt,modeTime-1.4));
      }
      const intensity=reduceFX?.55:1;
      clock+=dt;
      if(mode==='fight') {
        contactMotion(ctx.state.boss,wake[0],dt);
        contactMotion(ctx.state.enemy,wake[1],dt);
        for(const c of chips) interact(c,false);
        for(const f of sheets) interact(f,true);
      } else {
        wake[0].ready=wake[1].ready=false;
        if(mode==='transform') gather(modeTime/(ctx.state.modeDuration||5));
      }
      for(const b of batches) b.start();
      for(let i=0;i<scars.length;i++) {
        const m=scars[i],age=clock-m.born;
        if(age>=m.life||m.alpha<.11) { scars.splice(i--,1); continue; }
        // Keep the peak, then cool the molten seams before the counter.
        const heat=sat(1-age*.81-max(0,age-.2)*.39);
        const alpha=m.alpha*sat((m.life-age)*.32)*(.34+.66*sat((1-age)*1.65));
        matrix.makeRotationY(m.yaw);
        matrix.scale(scale.set(m.diameter,1,m.length||m.diameter)).setPosition(m.x,floorY,m.z);
        scar.put(matrix,m.length?1:0,heat*Math.sqrt(intensity),alpha);
      }
      revealing.value=mode==='transform'&&ctx.state.phase===2;
      updateChips(dt,intensity);
      updateSheets(dt);
      for(const b of batches) b.end();
    },
    dispose() {
      for(const remove of off) remove?.();
      for(const b of batches) b.dispose();
      form.dispose(); cracks.dispose();
    }
  };
}
