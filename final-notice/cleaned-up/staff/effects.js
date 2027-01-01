import * as THREE from 'three';
import * as mulligan from './mulligan.js';
import * as ward from './ward.js';
import * as ink from './ink.js';
import * as pinkSlips from './pinkSlips.js';
import * as stickies from './stickies.js';
import * as keycaps from './keycaps.js';
import * as dividends from './dividends.js';

const accents = {0:stickies,1:mulligan,2:ink,3:keycaps,5:dividends,6:pinkSlips,7:ward};

// Two draws for the active employee. Both work in metres, independently of
// character height, and can be filmed from the call's camera as well.
const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1,x));
const fract = x => x - Math.floor(x);
const V = () => new THREE.Vector3();
const red = new THREE.Color(1.7,.023,.048);
const white = new THREE.Color(1.65,1.3,1.04);
const ice = new THREE.Color(.49,.81,1.18);
const aqua = new THREE.Color(.04,1.16,1.45);
const smoke = new THREE.Color(.61,.64,.79);
const tint = new THREE.Color();
const flatFX = {
  transparent:true, depthWrite:false, side:THREE.DoubleSide,
  forceSinglePass:true, toneMapped:false,
};

function fieldMark(parent) {
  const uniforms = {
    extent:{value:new THREE.Vector4()}, // width, depth min/max, full angle / 2
    heading:{value:new THREE.Vector4()}, // origin xz, forward xz
    phase:{value:new THREE.Vector4()}, // charge, lock, flash, visibility
    radius:{value:1},
    halfWidth:{value:0},
    guard:{value:0}
  };
  const material = new THREE.ShaderMaterial({
    ...flatFX, uniforms,
    vertexShader:`
      uniform vec4 extent, heading;
      varying vec2 p;
      void main() {
        p = vec2(position.x * extent.x, mix(extent.y, extent.z, uv.y));
        vec2 side = vec2(-heading.w, heading.z);
        vec2 wp = heading.xy + p.x * side + p.y * heading.zw;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp.x, .024, wp.y, 1.);
      }
    `,
    fragmentShader:`
      uniform vec4 extent, phase;
      uniform float radius, guard, halfWidth;
      varying vec2 p;
      float line(float d, float w, float aa) {
        return 1. - smoothstep(w, w+aa, abs(d));
      }
      void main() {
        float r = max(.0001, length(p));
        float a = atan(abs(p.x), p.y);
        bool isRay = halfWidth > 0.;
        // Same angular margin as combat/zones.js::contains for the chair.
        float side = (a - extent.w)*r - .45;
        if (isRay) {
          r = p.y;
          side = max(abs(p.x)-halfWidth,-r-.45);
        }
        float d = max(r-radius,side);
        float aa = clamp(fwidth(d),.007,.062);
        if (d > .27) discard;
        float rim = line(d, .020+.012*phase.y, aa);
        float inside = 1.-smoothstep(-aa,aa,d);
        float wash = max(0., 1.-abs(d)*3.75);
        // Short brasswork-style divisions with a lit rail inside the border.
        float edge = line(d+.115, .005, aa);
        float tickDist = (isRay || side > r-radius) ? r : a*radius;
        float ticks = smoothstep(.64,.80,cos(tickDist*12.))*smoothstep(.32,.77,r);
        float index = line(d+.116,.054,aa)*ticks*inside;
        float charge = smoothstep(-.10,.02,phase.x*radius+.04-r);
        float sweep = line(r-phase.x*radius,.008,aa+.05) * inside;
        float lane = 0.;
        if (guard < .5) {
          float wave=fract((p.y + .65*abs(p.x))/.75-phase.x*2.);
          lane = line(wave-.5,.034,aa) * (1.-smoothstep(.02,.19,abs(p.x))) *
            inside * smoothstep(.1,.8,p.y);
        }
        float glow = .12*wash + .30*wash*wash;
        float marks = rim + .32*edge + .56*index + .54*lane;
        float alpha = clamp(glow + marks + .21*sweep +
          inside*(.075+.09*charge+.16*phase.z), 0.,1.);
        // Guard is cyan on the case and inset. A strike can still follow it.
        vec3 dye = mix(vec3(1.,.008,.038), vec3(.012,.82,1.), guard*edge);
        vec3 rgb = dye * (.47 + .36*phase.y + .66*marks + phase.z);
        rgb += vec3(1.,.44,.29) * rim * (.10 + phase.z*1.8);
        gl_FragColor = vec4(rgb, alpha*phase.w);
        #include <colorspace_fragment>
      }
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2,2),material);
  mesh.name = 'Strike footprint';
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 11;
  parent.add(mesh);
  return mesh;
}

// One dynamic batch, with billboard corners expressed in view-space metres
// and the blade ribbons in world space. Reused for the whole duel.
const VEIL=0, GLINT=1, BEAD=2, CROSS=3, EDGE=4, CARD=5, COIL=6, SHEET=7;
const stride=12, capacity=256;
function makeBatch(parent) {
  const geo=new THREE.BufferGeometry();
  const buffer = new THREE.InterleavedBuffer(
    new Float32Array(stride*capacity*4), stride
  ).setUsage(THREE.DynamicDrawUsage);
  for (const [key,size,offset] of [
    ['position',3,0], ['offset',2,3], ['uv',2,5], ['ink',4,7], ['style',1,11]
  ]) geo.setAttribute(key, new THREE.InterleavedBufferAttribute(buffer,size,offset));
  const index = new Uint16Array(capacity*6);
  for(let i=0;i<capacity;i++) {
    const a=i*4;
    index.set([a,a+1,a+2,a,a+2,a+3],i*6);
  }
  geo.setIndex(new THREE.BufferAttribute(index,1));
  const material=new THREE.ShaderMaterial({
    ...flatFX,
    vertexShader:`
      attribute vec2 offset;
      attribute vec4 ink;
      attribute float style;
      varying vec2 v;
      varying vec4 colorV;
      varying float kind;
      void main(){
        vec4 eye = viewMatrix * vec4(position,1.);
        eye.xy += offset;
        eye.z += .014;
        gl_Position=projectionMatrix * eye;
        v=uv;
        colorV=ink;
        kind=style;
      }
    `,
    fragmentShader:`
      varying vec2 v;
      varying vec4 colorV;
      varying float kind;
      void main(){
        vec3 rgb = colorV.rgb;
        float a=colorV.a;
        vec2 q=abs(v);
        float r = dot(q,q);
        if(kind < .5) {
          // Soft, radial haze.
          a *= pow(max(0.,1.-r), 2.7);
        } else if (kind < 1.5) {
          // Fluted four-point iris flare.
          float iris = max(0., 1.-(q.x+q.y)*3.5);
          float ray = max(0.,1.-min(q.x,q.y)*23.) * max(0.,1.-r);
          float hot = iris*iris+ray*ray;
          rgb = mix(rgb,vec3(3.,2.6,2.2),min(1.,hot*2.));
          a *= clamp(.38*max(0.,1.-r) + 1.7*ray + 2.2*iris,0.,1.);
        } else if(kind < 2.5) {
          a *= 1.-smoothstep(.38,1.,q.x+q.y);
        } else if(kind < 3.5) {
          float d = max(min(q.x,q.y)-.28,max(q.x,q.y)-.83);
          a *= 1.-smoothstep(-.04,.14,d);
        } else if(kind < 4.5) {
          // Blade trail with a bright cutting edge, a filament and a glassy belly.
          float f=1.-smoothstep(.014,.05,abs(v.y-.95));
          float s=1.-smoothstep(.0,.028,abs(v.y-.78));
          rgb+=vec3(2.,1.5,1.)*f;
          a *= min(1.,v.y*v.y*.78 + .84*f + .37*s);
        } else if(kind < 5.5) {
          // Bevelled keycaps and paper fragments.
          float d = max(max(q.x,q.y), (q.x+q.y)*.55);
          a *= 1.-smoothstep(.84,1.,d);
          rgb *= .5+smoothstep(.37,.78,d);
        } else if (kind < 6.5) {
          a *= 1.-smoothstep(.25,1.,abs(2.*v.y-1.));
        } else {
          // A tiny letterhead and a signature line on every loose leaf.
          float text = 1.-smoothstep(.05,.19,min(abs(v.y+.51),abs(v.y+.25)));
          rgb *= 1.-.74*(text+.93*(1.-smoothstep(.03,.14,abs(v.y-.6)))) *
            (1.-smoothstep(.6,.76,q.x));
          a *= 1.-smoothstep(.94,1.,max(q.x,q.y));
        }
        if (a<.003) discard;
        gl_FragColor=vec4(rgb,min(a,1.));
        #include <colorspace_fragment>
      }
    `
  });
  const mesh = new THREE.Mesh(geo,material);
  mesh.name='Weapon trails and cues';
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder=26;
  parent.add(mesh);
  let cursor=0, strength=1;
  const array=buffer.array;
  function vertex(p,x,y,u,v,c,a,style) {
    array[cursor++]=p.x; array[cursor++]=p.y; array[cursor++]=p.z;
    array[cursor++]=x; array[cursor++]=y;
    array[cursor++]=u; array[cursor++]=v;
    array[cursor++]=c.r; array[cursor++]=c.g; array[cursor++]=c.b;
    array[cursor++]=a*strength; array[cursor++]=style;
  }
  return {
    mesh,
    set reduced(value) { strength=value ? .61 : 1; },
    sprite(style,p,c,a,w,h=w,angle=0) {
      if(a<=.003 || cursor>=array.length) return;
      const cs=Math.cos(angle), sn=Math.sin(angle);
      const x=cs*w,y=sn*w,x2=-sn*h,y2=cs*h;
      vertex(p,-x-x2,-y-y2,-1,-1,c,a,style);
      vertex(p, x-x2, y-y2, 1,-1,c,a,style);
      vertex(p, x+x2, y+y2, 1, 1,c,a,style);
      vertex(p,-x+x2,-y+y2,-1, 1,c,a,style);
    },
    strip(p1,p2,p3,p4,c,alpha1,alpha2,style=COIL) {
      if(cursor>=array.length || Math.max(alpha1,alpha2)<.003) return;
      vertex(p1,0,0,0,0,c,alpha1,style);
      vertex(p2,0,0,0,1,c,alpha1,style);
      vertex(p4,0,0,1,1,c,alpha2,style);
      vertex(p3,0,0,1,0,c,alpha2,style);
    },
    finish() {
      mesh.visible=cursor>0;
      if(cursor>0) {
        geo.setDrawRange(0, cursor*6/(stride*4));
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0,cursor);
        buffer.needsUpdate=true;
      }
      cursor=0;
    }
  };
}

export function build(r,p) {
  accents[p.id]?.build(r,p);
  r.staffFX = {
    floor:fieldMark(r.effects),
    batch:makeBatch(r.effects),
    color:new THREE.Color(p.color),
    history:Array.from({length:24},()=>({base:V(), tip:V(), t:-1})),
    act:'', last:0, n:0, lastHp:0, healed:-1,
    launch:V(), center:V(), source:V()
  };
}

const v1=V(), v2=V(), v3=V(), v4=V(), pos=V(), tip=V(), hilt=V();

// Project the footprint to the end of the lunge. The boss can evade
// side-to-side as soon as tracking stops (immediately for an IT cast).
function telegraph(fx,e,move,eta,progress,flash,guard) {
  if(eta<-.135) return;
  const x=-Math.sin(e.yaw), z=-Math.cos(e.yaw);
  const m=fx.floor, u=m.material.uniforms;
  const lunge = Math.max(0,e.lungeLeft||0);
  const rad = (move.range ?? 3)+.45;
  const a = Math.min(Math.PI,(move.angle ?? 2)*.5);
  const width = move.ranged ? (move.width ?? 1.4)*.5+.45 : 0;
  const sizeX = width || rad * Math.sin(Math.min(a, Math.PI*.5))+.45;
  const minZ = width ? -.45 : Math.min(0,rad*Math.cos(a))-.45;
  u.extent.value.set(sizeX+.33,minZ-.33,rad+.33,a);
  u.heading.value.set(move.impactX ?? e.x+x*lunge, move.impactZ ?? e.z+z*lunge, x,z);
  // Brighten when the aim freezes. The glint still times the downswing.
  const lock=move.aimLock ?? (move.ranged ? move.windup : .18) ?? .18;
  u.phase.value.set(progress, clamp((lock+.035-eta)/.07), flash, clamp((.135+eta)/.135));
  u.radius.value=rad;
  u.halfWidth.value=width;
  u.guard.value=guard?1:0;
  m.visible=true;
}

function trace(fx, when, a, b) {
  const ring=fx.history;
  if(fx.n && Math.abs(ring[(fx.n-1)%ring.length].t-when)<.0001) fx.n--;
  const point=ring[fx.n%ring.length];
  point.base.copy(a);
  point.tip.copy(b);
  point.t=when;
  fx.n++;
}

// Spherical interpolation keeps a straight weapon at full length through a
// fast turn. A linear join here cuts the arc short on low frame rates.
const directionA=V(), directionB=V();
function paintBlade(fx,t,scale=1) {
  const ring=fx.history;
  const l=ring.length;
  let prev=ring[(fx.n-1)%l];
  v1.copy(prev.base);
  v2.copy(prev.tip);
  let a=scale;
  for(let i=2;i<=Math.min(fx.n,l);i++) {
    const cur=ring[(fx.n-i)%l];
    if(prev.base.distanceToSquared(cur.base)>9) break;
    directionA.subVectors(prev.tip,prev.base);
    directionB.subVectors(cur.tip,cur.base);
    const angle=directionA.angleTo(directionB);
    const steps=angle>3.07 ? 1 : Math.max(1,Math.ceil(angle/.18));
    const sin=steps>1?Math.sin(angle):1;
    for(let j=1;j<=steps;j++){
      const u=j/steps;
      v3.lerpVectors(prev.base,cur.base,u);
      if (steps===j) v4.copy(cur.tip);
      else v4.copy(v3)
        .addScaledVector(directionA,Math.sin(angle*(1-u))/sin)
        .addScaledVector(directionB,Math.sin(angle*u)/sin);
      const time=prev.t+(cur.t-prev.t)*u;
      const alpha=scale*clamp(1-(t-time)/.16)**1.6;
      fx.batch.strip(v1,v2,v3,v4,red,a,alpha,EDGE);
      if(!alpha) return;
      a=alpha;
      v1.copy(v3); v2.copy(v4);
    }
    prev=cur;
  }
}

function sparkTip(batch,point,dye,t,progress,eta,flash) {
  const lock = clamp(1-Math.abs(eta-.165)/.076);
  const k=clamp((eta+.12)/.12);
  const r=.19+.13*progress+.21*lock+.16*flash;
  batch.sprite(VEIL,point,dye,.71*k,r*1.2);
  batch.sprite(GLINT,point,dye,.87*k,r*(1+lock+.36*flash),r*.86,-.10);
  if(lock) batch.sprite(BEAD,point,white,lock,.98,.028,.10);
  // Three converging pinpoints are visible even on dark clothing.
  for(let i=0;i<3;i++){
    const a=TAU*i/3+t*4;
    const orbit=clamp(eta*2.9)*.16+.11;
    pos.set(Math.cos(a)*orbit,Math.sin(a)*orbit,.02).add(point);
    batch.sprite(BEAD,pos,dye,k,.021,.054,-a);
  }
}

// The beam exists for only a moment. Keep its source where the keyboard
// actually was at contact, independent of the performer's follow-through.
function cast(fx,e,move,age) {
  const x=-Math.sin(e.yaw), z=-Math.cos(e.yaw);
  const travel=move.range ?? 16;
  const batch=fx.batch;
  const r=clamp(1-age/.23);
  const origin=fx.source;
  const end=pos.set((move.impactX??e.x)+x*travel,1.24,(move.impactZ??e.z)+z*travel);
  for(let i=0;i<3;i++) {
    const w=[.30,.106,.033][i]*(.34+.66*r);
    v1.set(-z*w,w*.52,x*w);
    v2.copy(origin).sub(v1);
    v3.copy(origin).add(v1);
    v4.copy(end).sub(v1);
    v1.add(end);
    batch.strip(v2,v3,v4,v1,i===2?white:red,r*(i===0?.34:1),r);
  }
  for(let i=0;i<24;i++){
    const spread=(.10+.99*age)*Math.cos(25.87*i);
    const u=fract(i*.618+age*.71);
    v1.lerpVectors(origin,end,u);
    v1.x-=z*spread;
    v1.z+=x*spread;
    v1.y+=Math.sin(23.36*i)*(.07+age*1.24);
    batch.sprite(CARD,v1,i%4===0?white:red,r,.065,.051,i+age*7);
  }
}

// Legal stamps a seal under the hammer.
function ruling(fx,e,move,age) {
  const x=-Math.sin(e.yaw), z=-Math.cos(e.yaw);
  const batch=fx.batch;
  const t=clamp(age/.25), alpha=(1-t)**1.35;
  const stampX=(move.impactX??e.x)+x*1.82, stampZ=(move.impactZ??e.z)+z*1.82;
  const radius=.49+.35*Math.sin(t*2.1);
  for(let i=0;i<=30;i++) {
    const a=i*TAU/30;
    const dx=Math.sin(a), dz=Math.cos(a);
    const outer=radius+(i%2?.06:0);
    v3.set(stampX+dx*outer,.064,stampZ+dz*outer);
    v4.set(stampX+dx*(radius-.13),.064,stampZ+dz*(radius-.13));
    if(i) batch.strip(v1,v2,v3,v4,red,alpha,alpha,EDGE);
    v1.copy(v3); v2.copy(v4);
  }
  for(let i=-1;i<=1;i++) {
    const width=.29-.061*Math.abs(i);
    const dx=stampX+z*i*.16, dz=stampZ-x*i*.16;
    v1.set(dx-x*width,.064,dz-z*width);
    v2.set(dx-x*width-z*.09,.064,dz-z*width+x*.09);
    v3.set(dx+x*width,.064,dz+z*width);
    v4.set(dx+x*width-z*.09,.064,dz+z*width+x*.09);
    batch.strip(v1,v2,v3,v4,red,alpha,alpha);
  }
}

// A brush stroke completes the sweep out to its collision radius. It is
// narrow at the ends, and stays below the weapon so the tell remains clear.
function extendSweep(fx,e,move,age,slam) {
  const t=clamp(age/.15);
  if(t>=1 || move.style==='thrust') return;
  const span=Math.min(TAU,move.angle??2);
  const n=Math.ceil(span*8);
  const x=move.impactX??e.x, z=move.impactZ??e.z;
  const range=move.range??3, depth=Math.max(.39,range-1.95);
  const direction=move.style==='backhand'?-1:1;
  let alpha=0;
  for(let i=0;i<=n;i++){
    const u=i/n, a=e.yaw+(u-.5)*span*direction;
    const dx=-Math.sin(a), dz=-Math.cos(a);
    const feather=Math.sin(u*Math.PI);
    const height=slam?.105:.84+.29*Math.sin(a-e.yaw);
    const inner=range-depth*feather*(1-t);
    v3.set(x+dx*inner,height+.14*feather,z+dz*inner);
    v4.set(x+dx*range,height,z+dz*range);
    const glow=(1-t)*Math.sqrt(feather)*(slam?.71:.6);
    if(i) fx.batch.strip(v1,v2,v3,v4,red,alpha,glow,EDGE);
    v1.copy(v3); v2.copy(v4);
    alpha=glow;
  }
}

function impact(fx,id,e,move,age) {
  const t=clamp(age/.23), alpha=(1-t)**1.5;
  const slam=move.style==='slam'||move.style==='leap';
  const k=.4+1.5*t;
  const n=slam?14:7;
  const batch=fx.batch;
  // These fragments are tiny and attached to the weapon. The separate hit
  // burst on the target fires only when the simulation actually deals damage.
  for(let i=0;i<n;i++){
    const a=i*2.399;
    pos.copy(fx.source);
    pos.x+=Math.sin(a)*t*k;
    pos.z+=Math.cos(a)*t*k;
    pos.y+=t*(.65+Math.sin(10.78*i))-.5*t*t;
    if(id===0 && i%3===0) {
      const tilt=Math.cos(a+t*5);
      batch.sprite(SHEET,pos,white,alpha,.078*tilt,.102,a+t*4);
    } else if(id===3) batch.sprite(CARD,pos,i%3?red:white,alpha,.064,.048,a+t*4);
    else batch.sprite(BEAD,pos,i%3?red:white,alpha,.029,.15,a);
  }
  extendSweep(fx,e,move,age,slam);
  if(id===4 && slam) ruling(fx,e,move,age);
  if(id===6) {
    // Scissors shear closed across the cut.
    for(let j=-1;j<=1;j+=2){
      const a=j*(.58-.32*t);
      batch.sprite(BEAD,fx.source,red,alpha,.98,.068,a);
      batch.sprite(BEAD,fx.source,white,alpha,.78,.021,a);
    }
  }
  if(move.style==='thrust' || id===1 || id===7) {
    // Taper to the advertised reach. Iris leaves a brush of pink ink
    // and Noel has three parallel pinstripes.
    const x=-Math.sin(e.yaw), z=-Math.cos(e.yaw);
    const length=move.range ?? 3;
    const pins=id===7?3:1;
    const power=clamp(1-t*1.32);
    for(let i=0;i<pins;i++) {
      const side=(i-1)*.091*(pins-1);
      v1.copy(fx.source); v1.y+=side;
      v2.copy(v1); v2.y+=i?.034:.104;
      v3.set((move.impactX??e.x)+x*length,1.13+side*1.7,(move.impactZ??e.z)+z*length);
      v4.copy(v3); v4.y+=.011;
      batch.strip(v1,v2,v3,v4,id===2?fx.color:i?white:red,power,.72*power);
    }
  }
}

function attack(r,p,fx,f) {
  const e=f.enemy;
  const move=e.strike || {};
  const windup=e.windup || move.windup || f.d*.55;
  const progress=clamp(f.t/windup);
  const eta=windup-f.t;
  const flash=clamp(1-Math.abs(eta)/.068)*(f.state.reduceFX ? .32 : 1);
  const guard=!!e.parry && e.stamina>=24 && eta>0;
  const batch=fx.batch;
  const dye=guard?aqua:red;
  telegraph(fx,e,move,eta,progress,flash,guard);
  if(eta<-.26) return;
  (r.tip || r.grip).getWorldPosition(tip);
  r.grip.getWorldPosition(hilt);
  if(guard && p.id!==7) {
    v1.lerpVectors(tip,hilt,.55);
    batch.sprite(VEIL,v1,aqua,.4,.84);
    for(let i=0;i<6;i++) {
      const a=TAU*i/6 + f.t;
      pos.set(.56*Math.cos(a),.56*Math.sin(a),0).add(v1);
      batch.sprite(BEAD,pos,aqua,.98,.055,.135,-a);
    }
  }
  if(eta>-.12) sparkTip(batch,tip,dye,f.t,progress,eta,flash);
  if(eta>=0 || fx.last<windup) {
    if(move.ranged && p.id===3) fx.source.lerpVectors(hilt,tip,.55);
    else fx.source.copy(tip);
  }
  if(move.ranged) {
    if(eta<=0) cast(fx,e,move,-eta);
  } else if(eta<.175) {
    v1.lerpVectors(hilt,tip,.11);
    v2.lerpVectors(hilt,tip,1.03);
    trace(fx,f.t,v1,v2);
    const alpha=clamp((.145-eta)*13)*clamp((eta+.26)/.14);
    paintBlade(fx,f.t,alpha);
    if(eta<=0) impact(fx,p.id,e,move,-eta);
  }
}

// Two short silk trails follow the employee's actual moving joints, including
// the arc of the tuck. Only protected frames have the bright silver veil.
function evade(r,fx,f) {
  const {batch,history:ring}=fx;
  const {enemy:e,t,u}=f;
  const roll=f.action==='roll';
  const k=clamp(t*12)*clamp((1-u)*5);
  const dye=e.invulnerable?ice:tint.copy(fx.color).lerp(ice,.36);
  r.armR.getWorldPosition(v1);
  r.footL.getWorldPosition(v2);
  trace(fx,t,v1,v2);
  const l=ring.length;
  let prev=ring[(fx.n-1)%l];
  const brightness=e.invulnerable?.92:roll?.34:.54;
  for(let i=1;i<Math.min(fx.n,l);i++){
    const cur=ring[(fx.n-1-i)%l];
    const start=clamp(1-(t-prev.t)/.145);
    const end=clamp(1-(t-cur.t)/.145);
    for(let j=0;j<2;j++) {
      const y=j===0?.105:.063;
      const a=j===0?prev.base:prev.tip;
      const b=j===0?cur.base:cur.tip;
      v1.copy(a); v1.y-=y*start;
      v2.copy(a); v2.y+=y*start;
      v3.copy(b); v3.y-=y*end;
      v4.copy(b); v4.y+=y*end;
      batch.strip(v1,v2,v3,v4,dye,start*brightness*k,end*brightness*k);
    }
    if(end===0) break;
    prev=cur;
  }
  if(e.invulnerable) {
    r.body.getWorldPosition(pos);
    batch.sprite(VEIL,pos,ice,.23*k,1.05);
    for(let i=0;i<9;i++){
      const a=i*2.399+t*7;
      v1.set(.68*Math.cos(a),.61*Math.sin(a),Math.sin(i)*.47).add(pos);
      batch.sprite(BEAD,v1,ice,.84*k,.023,.085,a);
    }
  }
  // A flash at eye level distinguishes a learned sidestep from a roll.
  if(e.readStep && t<.145) {
    r.head.getWorldPosition(pos);
    pos.y+=.1;
    pos.x-=Math.sin(e.yaw)*.15;
    pos.z-=Math.cos(e.yaw)*.15;
    const blink=clamp(1-Math.abs(t-.055)/.085);
    batch.sprite(GLINT,pos,ice,blink,.65,.24,-.06);
    batch.sprite(BEAD,pos,white,blink,.89,.031,-.06);
  }
  // Dust off the heel, then a second contact as the roll lands.
  const dx=e.rollX||0,dz=e.rollZ||0;
  for(let i=0;i<12;i++){
    const a=(i<7?t-i*.014:t-(roll?.66*f.d:.18)-(i-7)*.018);
    if(a<0 || a>.31) continue;
    const age=a/.31;
    const x=(i<7?fx.launch.x:e.x),z=(i<7?fx.launch.z:e.z);
    const d=(.5+Math.sin(i*13))*age;
    const s=Math.cos(273*i)*(.23+age*.27);
    pos.set(x-d*dx-s*dz,.05+Math.sin(age*Math.PI)*.11,z-d*dz+s*dx);
    batch.sprite(VEIL,pos,smoke,.45*(1-age)*k,.22+age*.2,.09+age*.18);
    batch.sprite(BEAD,pos,white,(1-age)*k,.08,.013,i*.22);
  }
}

// Twisting, broken ribbons spiral up around the drink. A completed heal
// blooms into white crosses; being interrupted immediately cuts the effect.
function heal(r,fx,f,restored) {
  const {batch}=fx;
  const t=restored ? f.time-fx.healed : f.t;
  const k=restored ? clamp(1-t/.45) : clamp(t*9);
  if(!k) return;
  if(!restored && r.drink?.visible!==false) {
    (r.drink || r.handL).getWorldPosition(pos);
    const showCan=k*(1-.67*clamp((f.u-.14)*7)*clamp((.85-f.u)*7));
    batch.sprite(VEIL,pos,aqua,.49*showCan,.32);
    batch.sprite(GLINT,pos,aqua,.81*showCan,.24,.25,-.18);
  } else if(restored) {
    pos.copy(fx.center);
    pos.y=1.1;
    batch.sprite(VEIL,pos,aqua,k*k*.75,1.35);
  }
  const x=restored?fx.center.x:f.enemy.x;
  const z=restored?fx.center.z:f.enemy.z;
  const spin=restored ? TAU+t*6 : TAU*f.u;
  const radius=restored?.54+t*1.42:.54;
  for(let i=0;i<3;i++){
    let alpha=0;
    for(let j=0;j<=18;j++){
      const u=j/18;
      const a=spin+i*TAU/3+u*Math.PI*1.2;
      const y=.05+u*u*.85+(restored?t*1.8:.4*f.u);
      const b=k*Math.sin(u*Math.PI)*.76;
      v3.set(x+radius*Math.cos(a),y,z+radius*Math.sin(a));
      v4.copy(v3); v4.y+=.086;
      if(j) batch.strip(v1,v2,v3,v4,aqua,alpha,b);
      v1.copy(v3);
      v2.copy(v4);
      alpha=b;
    }
  }
  for(let i=0;i<21;i++){
    const u=fract(t*1.09+i*.618),a=i*2.399+spin*.22;
    const radius2=(radius+.21*Math.cos(i))*1.26;
    const b=k*Math.sin(u*Math.PI);
    pos.set(x+radius2*Math.cos(a),u*2.43,z+radius2*Math.sin(a));
    batch.sprite(i%3?BEAD:CROSS,pos,aqua,b,i%3?.036:.098,i%3?.078:.098);
    if(!(i%3)) batch.sprite(VEIL,pos,aqua,b*.33,.19);
  }
}

export function animate(r,p,f) {
  const fx=r.staffFX;
  if (!fx || !f.enemy) return;
  accents[p.id]?.animate(r,p,f);
  fx.floor.visible=false;
  fx.batch.reduced=f.state.reduceFX;
  if (f.fresh) fx.healed=-1;
  else if (fx.act==='heal' && f.enemy.hp>fx.lastHp) {
    fx.healed=f.time;
    fx.center.set(f.enemy.x,0,f.enemy.z);
  }
  if (f.fresh || fx.act !== f.action || fx.last>f.t) {
    fx.act=f.action;
    fx.n=0;
    fx.last=0;
    fx.launch.set(f.enemy.x,0,f.enemy.z);
  }
  if(f.action==='attack') attack(r,p,fx,f);
  else if(f.action==='roll' || f.action==='dash') evade(r,fx,f);
  else if(f.action==='heal') heal(r,fx,f,false);
  else if(p.id===2 && f.action==='move') {
    const k=f.state.ai?.m?.lineup || 0;
    if(k>0) {
      (r.tip || r.grip).getWorldPosition(tip);
      fx.batch.sprite(VEIL,tip,fx.color,k*.64,.14+k*.16);
      fx.batch.sprite(GLINT,tip,fx.color,k,.21,.16,.17);
    }
  }
  if(fx.healed>=0 && f.time-fx.healed<.45) heal(r,fx,f,true);
  fx.last=f.t;
  fx.lastHp=f.enemy.hp;
  fx.batch.finish();
}
