// Data Mining / Static Cling. Every effect is a function of combat time so a
// hit stop can hold a single, readable bolt instead of an animated strobe.
import { makeBadge } from './badge.js';

const tau = Math.PI * 2;
const sat = n => Math.min(1, Math.max(n, 0));
const smooth = (a, b, n) => {
  const x = sat((n-a)/(b-a));
  return x*x*(3-2*x);
};

// One dynamic strip batch. Camera-facing brush along paths, diffraction
// stars at their junctions. HDR core and warm spill share the same geometry.
function makeInk(T, group) {
  const capacity = 4096;
  const data = new Float32Array(capacity * 2 * 10);
  const elems = new Uint16Array(capacity * 6);
  const buf = new T.InterleavedBuffer(data, 10).setUsage(T.DynamicDrawUsage);
  const indices = new T.BufferAttribute(elems, 1).setUsage(T.DynamicDrawUsage);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.InterleavedBufferAttribute(buf, 3, 0));
  geo.setAttribute('pathAxis', new T.InterleavedBufferAttribute(buf, 3, 3));
  geo.setAttribute('brush', new T.InterleavedBufferAttribute(buf, 4, 6));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide,
    vertexShader:`
      attribute vec3 pathAxis;
      attribute vec4 brush;
      varying vec4 vBrush;
      varying float vHeat;
      void main(){
        vec4 p = modelViewMatrix * vec4(position,1.);
        vec3 tangent = mat3(modelViewMatrix) * pathAxis;
        vec2 dir = tangent.xy * (-p.z) + p.xy * tangent.z;
        float star = float(dot(pathAxis,pathAxis)<0.0000001);
        vec2 right = vec2(-dir.y,dir.x) * inversesqrt(max(1e-8,dot(dir,dir)));
        p.xy += mix(right * brush.x, brush.xy, star) * brush.z;
        vBrush = vec4(brush.xy,star,brush.w);
        vHeat = smoothstep(.047,.19,brush.z);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader:`
      varying vec4 vBrush;
      varying float vHeat;
      void main(){
        vec2 uv = abs(vBrush.xy);
        float r = length(uv);
        float x = max(0.,1.-r);
        float spike = max(0., x - 2.5*sqrt(uv.x*uv.y));
        float aa = min(0.22, fwidth(r)*0.36);
        float center = (1.-smoothstep(.032,.122+aa,r))*.089/(.089+aa);
        float glow = x*x*x;
        vec3 tail = mix(vec3(.43,.084,.004),vec3(.61,.207,.037),vHeat)*glow;
        vec3 wire = mix(vec3(2.15,.565,.047),vec3(4.07,3.68,2.64),vHeat);
        vec3 hot = wire*center + vec3(1.24,.54,.074)*pow(x,13.);
        vec3 flare = vec3(1.18,.46,.065)*glow + vec3(3.1,2.4,1.4)*pow(spike,3.);
        gl_FragColor = vec4(mix(tail+hot,flare,vBrush.z), vBrush.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 14;
  group.add(mesh);
  let offset = 0, n = 0;
  function vertex(x,y,z,dx,dy,dz,u,v,width,light) {
    data[offset++]=x; data[offset++]=y; data[offset++]=z;
    data[offset++]=dx; data[offset++]=dy; data[offset++]=dz;
    data[offset++]=u; data[offset++]=v;
    data[offset++]=width; data[offset++]=light;
  }
  function join() {
    const i = offset/10-4;
    elems[n++]=i; elems[n++]=i+1; elems[n++]=i+2;
    elems[n++]=i+2; elems[n++]=i+1; elems[n++]=i+3;
  }
  function point(x,y,z,dx,dy,dz,r,p,first) {
    vertex(x,y,z,dx,dy,dz, 1,0,r,p);
    vertex(x,y,z,dx,dy,dz,-1,0,r,p);
    if(!first) join();
  }
  function star(x,y,z,size,power) {
    if(size<=0 || power<=0) return;
    vertex(x,y,z,0,0,0,-1,-1,size,power);
    vertex(x,y,z,0,0,0, 1,-1,size,power);
    vertex(x,y,z,0,0,0,-1, 1,size,power);
    vertex(x,y,z,0,0,0, 1, 1,size,power);
    join();
  }
  function line(x,y,z,X,Y,Z,r,p,end=0) {
    point(x,y,z,X-x,Y-y,Z-z,r,p,true);
    point(X,Y,Z,X-x,Y-y,Z-z,r*.53,end,false);
  }
  function finish() {
    mesh.visible = n>0;
    if(n) {
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, offset);
      indices.clearUpdateRanges();
      indices.addUpdateRange(0, n);
      buf.needsUpdate = indices.needsUpdate = true;
      geo.setDrawRange(0, n);
    }
    offset = n = 0;
  }
  return {point, line, star, finish};
}

// Midpoint displacement with a second, finer branching scale. The root and
// landing point never jitter. Side branches die off before the parent does.
function makeDischarge(ink,deflect) {
  const path = new Float32Array(3*66);
  let randomSeed = 1;
  const jitter = () => {
    randomSeed = (Math.imul(1664525,randomSeed)+1013904223)|0;
    return randomSeed/2147483648;
  };
  function arc(x,y,z,X,Y,Z,radius,power,seed,forks=0,bow=0,rough=.083,twig=false) {
    if(power<.005 || radius<.001) return;
    if(!twig) randomSeed = Math.imul(seed+1, 0x835cd64d);
    const dx=X-x, dy=Y-y, dz=Z-z;
    const len=Math.sqrt(dx*dx+dy*dy+dz*dz);
    if(len<.03) return;
    const N=twig || len<2 ? 8 : len<6 ? 16 : 32;
    const start=twig ? 99 : 0, end=start+N*3;
    path[start]=x; path[start+1]=y; path[start+2]=z;
    path[end]=X; path[end+1]=Y; path[end+2]=Z;
    for(let step=N;step>1;step>>=1) {
      const amp=len*rough*step/N;
      for(let i=start+step*1.5;i<end;i+=step*3) {
        const a=i-step*1.5,b=i+step*1.5;
        path[i]=(path[a]+path[b])*.5+amp*jitter();
        path[i+1]=Math.max(.045,(path[a+1]+path[b+1])*.5+amp*jitter()+(step===N?bow:0));
        path[i+2]=(path[a+2]+path[b+2])*.5+amp*jitter();
      }
    }
    // A successful dodge parts the electric field around the rolling body.
    // The gap is born on contact so it never telegraphs the AI's decision.
    if(deflect.radius>0) {
      for(let i=start+3;i<end;i+=3) {
        const x=path[i]-deflect.x, z=path[i+2]-deflect.z;
        const y=path[i+1]-.63;
        const d=x*x+z*z+y*y;
        if(d>=deflect.radius*deflect.radius) continue;
        const shift=deflect.radius/Math.sqrt(d+.01)-1;
        path[i]+=x*shift;
        path[i+1]=Math.max(.043,path[i+1]+Math.max(.24,y)*shift);
        path[i+2]+=z*shift;
      }
    }
    for(let i=start;i<=end;i+=3) {
      const a=Math.max(start,i-3), b=Math.min(end,i+3);
      const t=(i-start)/(N*3);
      const width=radius*(1+jitter()*.13)*(twig?1-.74*t:1-.38*t);
      ink.point(path[i],path[i+1],path[i+2],path[b]-path[a],
        path[b+1]-path[a+1],path[b+2]-path[a+2],width,
        power*(twig?1-t:.9+.1*jitter()),i===start);
    }
    for(let j=0;j<forks;j++) {
      const i = 3*Math.floor(N*(.13+.65*(j+.5+jitter()*.42)/forks));
      const spread = len*.12;
      const u = .15+.083*jitter();
      arc(path[i],path[i+1],path[i+2],
        path[i]+dx*u+spread*jitter(), Math.max(.04,path[i+1]+dy*u+spread*jitter()),
        path[i+2]+dz*u+spread*jitter(),radius*.57,power*.66,seed,0,0,.14,true);
    }
  }
  return arc;
}

// Ground the electrodes on the edge of the playable floor, even when a
// strike could theoretically reach the skyline beyond the windows.
function clampAtWall(x,z,dx,dz,range) {
  const dot=x*dx+z*dz;
  return Math.max(.06,Math.min(range,Math.sqrt(Math.max(0,15.17**2-x*x-z*z+dot*dot))-dot));
}

export function make(THREE, group, id) {
  const deflect={x:0,z:0,radius:0};
  const ink=makeInk(THREE,group), arc=makeDischarge(ink,deflect);
  const {star,line}=ink;
  const charged=id===15;
  const count=charged ? 16 : 8;
  const left=new THREE.Vector3(), right=new THREE.Vector3();
  const chest=new THREE.Vector3();
  const badge=makeBadge(THREE,group);

  function palms(rig,t,q) {
    if(rig?.seraphArms) {
      for(const arm of rig.seraphArms) {
        const hand=arm.side<0 ? left : right;
        arm.palm.getWorldPosition(hand);
        group.worldToLocal(hand);
      }
    } else {
      const extend=smooth(0,.245,t)*smooth(.25,.01,q);
      left.set(-.7*extend,2.1+.1*extend,-.38-.87*extend);
      right.copy(left);
      right.x*=-1;
    }
  }

  // Each electrode has a filigree cage and a live interior.
  function diamond(x,y,z,dx,dz,h,power) {
    if(power<.005) return;
    for(let side=-1;side<=1;side+=2) {
      line(x,y+h,z,x+side*dx,y,z+side*dz,.055,power,power);
      line(x,y-h,z,x+side*dx,y,z+side*dz,.055,power,power);
    }
  }

  // The hands store charge until the tines can carry it. Retreating the
  // wrists after contact pulls the stream back into the chest.
  function charge(t,q,seed,flash) {
    const light=smooth(0,.26,t)*smooth(.29,.025,q);
    if(!light) return;
    const s=.5+.5*smooth(-.4,-.12,q);
    for(let side=-1;side<=1;side+=2) {
      const hand=side<0 ? left : right;
      const a=hand.x+.043*side,y=hand.y+.073,z=hand.z-.113;
      const size=light*s;
      star(a,y,z,size*(1.02+.31*flash),.72+flash*.27);
      star(a,y,z,size*.27,1);
      const r=size*(.485+.035*Math.sin(t*31));
      diamond(a,y,z,r*.68,0,r*1.24,.5*light);
      for(let i=0;i<4;i++) {
        const ang=i*tau/4+side*t*7;
        arc(a,y,z,a+Math.cos(ang)*r,y+Math.sin(ang)*r,z+Math.sin(ang*2)*r,
          .086*size,light*.8,seed+i+side*6,0,0,.17);
        const span=r*(1.38+.13*Math.sin(t*21+i));
        const dx=Math.cos(ang)*span,dy=Math.sin(ang)*span;
        line(a+dx,y+dy,z,a+dx*1.45,y+dy*1.45,z,.032,light*.63);
        star(a+dx,y+dy,z,.149*size,light*.88);
      }
    }
    arc(left.x,left.y,left.z,right.x,right.y,right.z,
      .093*light,light*.55,seed+181,2,.16,.17);
  }

  function field(f,z,t,q,seed,flash) {
    const rise = smooth(.08,.275,t);
    const open = smooth(.24,.63,t);
    const bloom = smooth(-.15,-.007,q);
    const lost = f.results?.[0] && f.results[0]!=='hit';
    const fade = smooth(lost?.147:.224,.012,q);
    const rewind = smooth(.018,.35,q);
    const fan = charged ? tau : z.angle;
    const c=Math.cos(f.boss.yaw), s=Math.sin(f.boss.yaw);
    const cx=z.x+c*f.boss.x-s*f.boss.z;
    const cz=z.z+s*f.boss.x+c*f.boss.z;
    for(let i=0;i<count;i++) {
      const u=charged ? (i+.5)/count : i/(count-1);
      // On hold, open the eight lead electrodes into a full circle and
      // progressively energize the eight new contacts behind the seraph.
      const wing=charged && (i<4 || i>=12);
      const before=1.222*(sat((i-4)/7)-.5);
      const target=fan*(u-.5);
      const phi=(charged ? before+(target-before)*open : target)-z.yaw;
      const dx=Math.sin(phi), dz=-Math.cos(phi);
      const r=clampAtWall(cx,cz,dx,dz,z.range+(charged ? 4*smooth(.4,.24,t) : 0));
      const hand=dx<0 ? left : right;
      const a=z.x+r*dx, b=z.z+r*dz;
      const strength=rise*smooth(.18,.9,r)*(wing?smooth(.1,.8,open):1);
      const {x:armX,y,z:depth}=hand;
      const dim=charged && dz>0 ? .6 : 1;
      const tip=(.55+.2*(i%2))*strength*smooth(.04,-.095,q);
      if(tip>.001) {
        const height=tip*1.32+.13;
        diamond(a,height,b,-dz*tip*.43,dx*tip*.43,tip,.59*strength);
        line(a,.06,b,a,height+tip*1.5,b,.075,strength*.72,.1*strength);
        star(a,height,b,.64*tip,.76);
        // Halcyon's three wing bars flare in pairs as a combo primes.
        if(f.boss.combo) {
          for(let side=-1;side<=1;side+=2) {
            const w=.5*side*tip;
            for(let k=0;k<3;k++) {
              const h=height-(.17*k-.08)*tip;
              const span=2.4-.36*k;
              line(a-dz*w,h,b+dx*w,a-span*dz*w,h+.32*tip,b+span*dx*w,
                .076,strength*.76,strength*.31);
            }
          }
        }
      }
      const dxh=a-armX, dzh=b-depth;
      const pulse=strength*dim*(.61+.39*flash);
      if(bloom>0 && fade>0) {
        const h=.085+(1-bloom)*(1+.52*Math.cos(i*5.1));
        const k=1-rewind*.82;
        const v=bloom*k;
        const tipX=armX+dxh*v, tipZ=depth+dzh*v;
        const tipY=y+(h-y)*v;
        const light=fade*pulse*(.57+.43*bloom);
        const reach=1.05*(1-Math.abs(2*u-1));
        const thick=i%4===0 || i%4===3;
        const width=(thick?.132:.073)+(thick?.165:.065)*flash;
        arc(armX,y,depth,tipX,tipY,tipZ,width*fade,
          light,seed+i*20,4,(charged?.13:.38)*reach+(.2+.5*(i%2))*bloom,.071);
        star(tipX,tipY,tipZ,.51+.95*flash,light);
        if(q>=-.035 && q<.124) {
          for(let j=0;j<3;j++) {
            const theta=j*2+i*.87, d=(q+.036)*7;
            line(a+Math.sin(theta)*d,.08+d*(1+j*.5),b+Math.cos(theta)*d,a,.06,b,.061,light);
          }
        }
      }
      // Only a clean extraction can bring data back to the palms.
      if(lost) continue;
      for(let j=0;j<5;j++) {
        const v=(q-j*.016-.009*(i%4))/.265;
        if(v<0 || v>=1) continue;
        const k=1-v*v;
        const drift=Math.sin(Math.PI*v);
        const X=armX+dxh*k+dz*(j-2)*.31*drift;
        const Z=depth+dzh*k-dx*(j-2)*.31*drift;
        const Y=y*(1-k)+.09+drift*(.14+.78*Math.abs(Math.cos(i+j*31)));
        const light=strength*dim*.8*drift;
        star(X,Y,Z,.24,light);
        line(X,Y,Z,X+dxh*.091,Y-.095,Z+dzh*.091,.063,light);
      }
    }
  }

  // A successful extraction takes the employee's ID too. It slips free at
  // the shoulder, flips to its revoked side, then snaps back into the palm.
  function extract(f,q,seed) {
    if(q<0 || q>=.391 || !(f.results?.[0]==='hit' || f.enemy.pullTimer>0)) return;
    const card=badge.issue(f.state?.index);
    const u=q/.391, arch=Math.sin(Math.PI*u);
    const reel=smooth(.43,1,u);
    const X=f.enemyX+(right.x-f.enemyX)*reel+1.54*arch;
    const Y=1.35+(right.y-1.35)*reel+(1.18+.83*reel)*arch;
    const Z=f.enemyZ+(right.z-f.enemyZ)*reel+.18*arch;
    const pop=smooth(0,.18,u)*smooth(1,.83,u);
    const turn=smooth(.47,.8,u);
    card.scale.setScalar(pop*1.23);
    card.position.set(X,Y,Z);
    card.rotation.set((-.41-.12*u)*(1-2*turn),.47+.55*u+turn*Math.PI,-.36+.78*u,'YXZ');
    line(X,Y,Z,X+.033,Y+.48*pop,Z,.064,.66*pop);
    star(X,Y+.28*pop,Z,.29,.56*pop);
    arc(X,Y,Z,right.x,right.y,right.z,.055,pop*.46,seed+51,1,.12,.086);
  }

  function pull(f,seed) {
    if(!(f.enemy.pullTimer>0)) return;
    const time=Math.min(f.enemy.pullTimer,f.move.windup+.30-f.t);
    const l=sat(time/.07);
    if(l<=0) return;
    if(f.staffRig?.chest) {
      f.staffRig.chest.getWorldPosition(chest);
      group.worldToLocal(chest);
    } else {
      chest.set(f.enemyX,1.02+.36*Math.sin(Math.PI*sat(time/.30)),f.enemyZ);
    }
    const {x:cx,y:h,z:cz}=chest;
    // The two live filaments ONLY attach to a confirmed grab.
    for(let side=-1;side<=1;side+=2) {
      const {x,y,z}=side<0 ? left : right;
      arc(x,y,z,cx+.31*side,h,cz,.204,l*.95,seed+79*side,3,.03,.1);
      star(cx+.31*side,h,cz,.42,l);
    }
    diamond(cx,h,cz,.54,0,.97,l);
  }

  function overload(z,boss,q,seed) {
    const r=z.range;
    const draw=smooth(-.46,-.06,q);
    if(!draw || q>.68) return;
    const flash=smooth(-.055,.0,q)*smooth(.123,.023,q);
    const charge=draw*smooth(.09,0,q);
    const fall=smooth(.43,.065,q);
    const c=Math.cos(boss.yaw), s=Math.sin(boss.yaw);
    const cx=z.x+c*boss.x-s*boss.z,cz=z.z+s*boss.x+c*boss.z;
    // The charged version folds the electricity into a smaller ring
    // before it discharges again. Keep the employee silhouette clear.
    for(let i=0;i<12;i++) {
      const a=(i+.5)*tau/12-z.yaw,b=(i+1.5)*tau/12-z.yaw;
      const dx=Math.sin(a),dz=-Math.cos(a);
      const len=clampAtWall(cx,cz,dx,dz,r);
      const X=z.x+dx*len, Z=z.z+dz*len;
      const height=.15+.43*draw;
      if(charge>0) {
        const next=clampAtWall(cx,cz,Math.sin(b),-Math.cos(b),r);
        arc(X,height,Z,z.x+Math.sin(b)*next,height,z.z-Math.cos(b)*next,.094,charge*.67,seed+i*3,1,.085,.105);
        star(X,height,Z,.53,charge*.4);
      }
      if(q<-.04) continue;
      const lift=Math.max(0,q)*6;
      const peak=(1.3+.87*Math.cos(i*7.37))*(1+lift);
      const fade=fall*smooth(-.04,.01,q);
      arc(z.x,.18,z.z,X,.17,Z,.26,fade*.7,seed+i*4,3,.15,.14);
      arc(X,.1,Z,X+.19*dx,peak,Z+.19*dz,.28,fade*.91,seed+i*8,3,0,.134);
      star(X,.1,Z,1.65,flash*.8);
      star(X,peak,Z,.86,fade*.73);
      for(let j=0;j<5;j++) {
        const life=sat(q/(.34+j*.068));
        if(!life || life>=1) continue;
        const d=r*life*(1.25+j*.15);
        const h=life*(1-life)*(1.48+j*.94);
        const ang=a+.49*j;
        const x=z.x+d*Math.sin(ang), y=.085+h, w=z.z-d*Math.cos(ang);
        star(x,y,w,.23,1-life);
        line(x,y,w,x-.6*Math.sin(ang),y+.64*(2*life-1),w+.6*Math.cos(ang),.047,1-life);
      }
    }
  }

  return function update(f) {
    const {t,zones,strikes}=f;
    const seed=Math.floor(t*22)*6047;
    const grab=strikes[0] || zones[0];
    const q=t-f.move.hits[0].at;
    deflect.x=f.enemyX;
    deflect.z=f.enemyZ;
    deflect.radius=f.result==='roll' ? 1.19 : 0;
    const flash=smooth(-.044,.001,q)*smooth(.092,.028,q);
    badge.mesh.visible=false;
    if(grab && q<.409) {
      palms(f.rig,t,q);
      charge(t,q,seed,flash);
      field(f,grab,t,q,seed,flash);
      pull(f,seed);
      extract(f,q,seed);
    }
    if(charged && q>0) {
      const second=strikes[1] || zones[0];
      if(second && (f.state.mode!=='victory' || strikes[1]))
        overload(second,f.boss,t-f.move.hits[1].at,seed);
    }
    ink.finish();
  };
}
