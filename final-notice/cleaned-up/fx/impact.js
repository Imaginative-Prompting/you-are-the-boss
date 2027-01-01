// Contact effects. All particles are world-space and instanced. Launch data is
// uploaded once per hit and shared between the stage and meeting cameras.
import * as T from 'three';
import { badges } from './pass.js';

const circle = Math.PI * 2;
const GOLD = [1, .39, .045];
const SUN = [1, .56, .11];
const RED = [1, .049, .016];
const SILVER = [.35, .69, 1];
const ICE = [.10, .72, 1];

const tone = `
  gl_FragColor.rgb *= gain;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

// One batch per material. Slots are a circular buffer, oldest overwritten
// first on a flurry. Once all the particles retire it stops drawing entirely.
function batch(scene, label, base, capacity, attributes, vertex, fragment, options={}) {
  const g = new T.InstancedBufferGeometry();
  g.index = base.index;
  for (const [k,v] of Object.entries(base.attributes)) g.setAttribute(k,v);
  const data = attributes.map(k => {
    const a = new T.InstancedBufferAttribute(new Float32Array(capacity*4), 4);
    g.setAttribute(k,a.setUsage(T.DynamicDrawUsage));
    return a;
  });
  const clock = { value: 0 }, gain = { value:1 };
  const material = new T.ShaderMaterial({
    name: label,
    uniforms: { uTime: clock, gain },
    vertexShader: 'uniform float uTime;\n' +
      attributes.map(k => 'attribute vec4 '+k+';\n').join('') + vertex,
    fragmentShader: 'uniform float gain;\n' + fragment,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    ...options
  });
  const obj = new T.Mesh(g,material);
  obj.name = label;
  obj.frustumCulled = false;
  obj.visible = false;
  obj.renderOrder = material.depthTest ? 50 : 51;
  scene.add(obj);
  let cursor = 0, until = 0;
  g.instanceCount = 0;
  function clear() {
    obj.visible = false;
    g.instanceCount = cursor = until = 0;
  }
  return {
    add(end, ...values) {
      for (let i = 0; i < data.length; i++) {
        data[i].array.set(values[i], cursor*4);
      }
      until = Math.max(until,end);
      g.instanceCount = Math.max(g.instanceCount,cursor+1);
      cursor = (cursor+1)%capacity;
    },
    upload() { for (const a of data) a.needsUpdate = true; },
    update(t, strength) {
      clock.value = t;
      gain.value = strength;
      if (t >= until) clear();
      else obj.visible = true;
    },
    clear,
    dispose() {
      obj.removeFromParent();
      g.dispose();
      material.dispose();
    }
  };
}

// Ballistic flight with air resistance, one diminishing ricochet off the
// polished floor. Undercrank the final hit so the debris hangs in the cut.
const flight = `
  vec3 fly(float t) {
    float g = spin.w;
    float v = speed.y;
    float landing = sqrt(v*v + 4.*g*birth.y);
    float bounce = (v+landing) / (2.*g);
    float y = birth.y + t*(v-g*t);
    if (t > bounce) {
      float f = t-bounce;
      y = max(0.,f*(landing*.31-g*f));
    }
    vec3 p = birth.xyz + speed.xyz * t/(1.+spin.z*t);
    p.y = .025 + y;
    return p;
  }
  bool expired(float age) {
    return age < 0. || age > 1.;
  }
`;

function sparks(scene) {
  return batch(scene, 'Hot filings',new T.PlaneGeometry(1,1), 448,
    ['birth','speed','glow','spin'], flight + `
    varying vec2 v;
    varying vec3 color;
    void main(){
      float t = (uTime-birth.w)*spin.x;
      float age = t/speed.w;
      if (expired(age)) { gl_Position = vec4(2.,2.,2.,1.); return; }
      vec3 h = (viewMatrix*vec4(fly(t),1.)).xyz;
      vec3 p = (viewMatrix*vec4(fly(max(.0,t-spin.y)),1.)).xyz;
      vec2 dir = h.xy-p.xy;
      dir = length(dir)>.0001 ? normalize(dir) : vec2(.0,1.);
      vec3 c = mix(p,h,uv.x);
      // Minimum pixel thickness keeps distant hits legible.
      float w = max(-c.z*.00062,glow.w*(1.-age*age))*smoothstep(.14,.81,-c.z);
      c.xy += w*(dir*(uv.x*2.-1.) + vec2(-dir.y,dir.x)*position.y*2.);
      gl_Position = projectionMatrix*vec4(c,1.);
      v = uv;
      color = mix(glow.xyz,vec3(1.,.93,.74),.42*(1.-smoothstep(.0,.43,age)));
      color *= (3.8-age*2.8)*(1.-smoothstep(.61,1.,age));
      if (spin.w<2.) color *= 1.25 + .77*sin(20.*age+speed.x*6.);
    }
    `,`
    varying vec2 v;
    varying vec3 color;
    void main(){
      float across = abs(v.y*2.-1.);
      float cut = clamp(1.-across/(.14+min(v.x*1.23,(1.-v.x)*5.)),0.,1.);
      gl_FragColor = vec4(color, cut * (.17+v.x*.93));
      ${tone}
    }
    `
  );
}

// Inverted cuts of the corporate diamond, with a bevel catching the sunset.
// Each fragment spins independently rather than always facing the viewer.
function facetGeometry() {
  const positions = [];
  const corners = [[0,1.18],[-.46,.03],[.13,-.85],[.44,.2]];
  for (let i=0;i<4;i++) {
    const j=(i+1)%4;
    const a=[...corners[i],0], b=[...corners[j],0];
    positions.push(0,.08,.22, ...a, ...b, 0,.08,-.27, ...b, ...a);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  return g;
}

function shards(scene) {
  return batch(scene, 'Lacquer fracture',facetGeometry(),112,
    ['birth','speed','glow','spin'], flight + `
    varying vec3 color;
    vec3 tumble(vec3 p,vec3 axis,float a) {
      return p*cos(a)+cross(axis,p)*sin(a)+axis*dot(axis,p)*(1.-cos(a));
    }
    void main() {
      float t = (uTime-birth.w)*spin.x;
      float age = t/speed.w;
      if (expired(age)) { gl_Position = vec4(2.,2.,2.,1.); return; }
      vec3 dir = normalize(vec3(cos(spin.y),.55*sin(spin.y*3.),sin(spin.y)));
      float angle = t*(12.+spin.y*3.) + spin.y;
      vec3 center = fly(t);
      float scale = glow.w*(1.-smoothstep(.67,1.,age));
      scale *= smoothstep(.45,1.94,length(center-cameraPosition));
      vec3 p = center + tumble(position,dir,angle)*scale;
      vec3 n = tumble(normal,dir,angle);
      vec3 r = reflect(normalize(p-cameraPosition),n);
      float key = max(0.,dot(r,normalize(vec3(-.38,.16,-1.))));
      vec3 tint = glow.xyz;
      vec3 sky = vec3(.29,.36,.62) * max(.0,r.y);
      float spec = pow(key,14.)*3.5 + pow(1.-abs(r.y),11.)*.84;
      color = mix(vec3(.025,.011,.031),tint*1.5,smoothstep(-.1,.12,r.y))+
        sky + vec3(1.,.88,.77)*spec;
      color += tint*(1.-smoothstep(.01,.17,t))*1.3;
      gl_Position = projectionMatrix*viewMatrix*vec4(p,1.);
    }
    `,`
    varying vec3 color;
    void main(){
      gl_FragColor = vec4(color,1.);
      ${tone}
    }`, { transparent:false, depthWrite:true, blending:T.NormalBlending }
  );
}

function slash(scene) {
  return batch(scene, 'Severance ribbons', new T.PlaneGeometry(1,1,8,1), 128,
    ['birth','glow','cut','curve'],`
    varying vec2 v;
    varying vec3 color;
    varying float fade;
    void main(){
      float age = (uTime-birth.w)/glow.w;
      if (age<0. || age>1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
      vec3 p = (viewMatrix*vec4(birth.xyz,1.)).xyz;
      vec2 d = vec2(cos(cut.x), sin(cut.x));
      float growth = 1.-pow(1.-age,4.);
      float tail = mix(curve.z, .87, age*age);
      float s = mix(tail, .5+growth*.5,uv.x);
      float width = cut.z*(1.-age*age)*(.19+sin(uv.x*2.98));
      vec2 point = vec2(s*cut.y,curve.x+cut.w*s*(1.-s)+width*position.y);
      p.xy += mat2(d,vec2(-d.y,d.x))*point*clamp(-p.z*.27,.25,1.);
      gl_Position = projectionMatrix*vec4(p,1.);
      color = glow.xyz*curve.y;
      fade = 1.-smoothstep(.22,1.,age);
      v = uv;
    }
    `,`
    varying vec2 v;
    varying vec3 color;
    varying float fade;
    void main(){
      float film = 1.-abs(2.*v.y-1.);
      float tooth = clamp(min(1.-v.x,v.x)*9.,0.,1.);
      vec3 c = color+vec3(2.8,2.55,2.35)*pow(film*tooth,6.);
      gl_FragColor = vec4(c,fade*film*tooth);
      ${tone}
    }
    `, {depthTest:false}
  );
}

function flare(scene) {
  return batch(scene,'Weld flash',new T.PlaneGeometry(2,2),8,
    ['birth','glow','size'], `
    varying vec2 v;
    varying vec3 color;
    varying float age;
    void main(){
      age = (uTime-birth.w)/glow.w;
      if (age<0. || age>1.) { gl_Position = vec4(2.,2.,2.,1.); return; }
      vec3 p = (viewMatrix*vec4(birth.xyz,1.)).xyz;
      p.xy += position.xy * size.x * clamp(-p.z*.27,.25,1.);
      float a = size.y;
      v = mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;
      color = glow.xyz*size.z;
      gl_Position = projectionMatrix*vec4(p,1.);
    }
    `,`
    varying vec2 v;
    varying vec3 color;
    varying float age;
    void main() {
      float d = length(v);
      vec2 q = abs(v) / (1.-.6*age);
      float halo = .67*exp2(-6.*d*d-3.*d);
      float shape = (q.x+q.y) + 33.*q.x*q.y;
      float star = max(.0,1.-shape*1.15);
      float hot = exp2(-45.*dot(q,q));
      float fade = 1.-smoothstep(.12,1.,age);
      vec3 c = color*(halo + 3.*star + 1.8*hot);
      c += vec3(1.,.93,.76)*(9.*hot*hot + star*star*2.)*(1.-smoothstep(.02,.47,age));
      gl_FragColor = vec4(c,fade);
      ${tone}
    }`, {depthTest:false}
  );
}

const attackAngles = [.23,1.37,.84,.55,-.1,1.26,-.33,.68,.71,1.04,.03,1.31,-.25,1.55,.16,1.12];
const swingAngles = {slash:.4, backhand:-.45, slam:1.51, thrust:.095, spin:-.12, cast:.98, leap:1.32};

export function init(ctx) {
  let time=0, serial=0, defeatStart=0;
  const filings=sparks(ctx.scene), pieces=shards(ctx.scene);
  const gleam=flare(ctx.scene), lines=slash(ctx.scene);
  const access=badges(ctx);
  const layers=[filings,pieces,gleam,lines];

  function burst(ev, deflect=false) {
    const st=ctx.state;
    const incoming = ev.target==='boss';
    const roll = ev.reason==='roll';
    const fatal = !!ev.lethal;
    const actor = incoming ? st.boss : st.enemy;
    const cloud = (ev.phase ?? st.phase) === 2;
    const move = ev.move || (incoming ? st.enemy?.strike : st.boss?.move) || {};
    const amount = Math.min(1, (ev.damage || 15)/(incoming ? 20 : 40));
    const yaw = ev.yaw ?? st.boss?.yaw ?? 0;
    const dx = -Math.sin(yaw), dz = -Math.cos(yaw);
    const tint = deflect ? (roll ? SILVER : ICE) : incoming ? RED : cloud ? SUN : GOLD;
    const power = deflect ? (roll ? .48 : .68) : (incoming ? .64 : .72) + amount*.43 + (fatal ? .25 : 0);
    const rate = fatal ? .72 : 1;
    const ice = ev.punish==='HEAL DENIED' || ev.punish==='GUARD BROKEN';
    const chilled = ice || ev.punish==='ROLL CAUGHT' || ev.punish==='INTERCEPTED';
    const broken = ice ? ICE : SILVER;
    // Stable repeatable effects without consuming simulation randomness.
    let seed = (++serial*8831) & 65535;
    function rand() {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    }
    const x=(ev.x??actor?.x??0)-dx*(deflect?0:incoming?.45:.18);
    const z=(ev.z??actor?.z??0)-dz*(deflect?0:incoming?.45:.18);
    const y=(incoming?(cloud?1.73:1.16):roll?.68:1.21)+(rand()-.5)*.24;
    const start=[x,y,z,time];
    const axis = deflect ? .05 : (incoming ? swingAngles[move.style] : attackAngles[move.id??move]) ?? .42;
    const angle = axis*(serial%2?-1:1) + (rand()-.5)*.13;
    const span = fatal ? .204 : deflect ? .16 : .188;
    const diameter = fatal ? 1.64 : roll ? 1.07 : 1.41;
    gleam.add(time+span,start,[...tint,span],[diameter*power,angle,deflect ? .65 : 1,0]);

    // A pair of tapered strikes, with fine engraved parallel echoes and
    // shattering shaped rays. Three feathers show through on the final blow.
    function ray(a, length, width, bend, offset, life, strength, gap=0, color=tint) {
      const d=life*(fatal?1.05:1);
      lines.add(time+d,start,[...color,d],
        [a,length*power,width*power,bend*power],[offset*power,strength,gap,0]);
    }
    for (let j=0;j<2;j++){
      const a=angle+j*Math.PI;
      const long=(j===0?2.42:1.84)*(.91+rand()*.16);
      const curve=(j===0?.31:.12)*(serial%2?1:-1);
      if (roll) {
        // Two cool blades skim the silhouette when a roll passes through.
        ray(a,long*1.26,.085,.08,.114,.19,3.25);
        ray(a+.012,long,.10,-.08,-.114,.17,2.88);
      } else {
        ray(a,long,.13,curve,0,.16,3.25);
        ray(a-.01,long*.84,.026,curve,.093,.215,2.55,.12);
        ray(a+.032,long*.63,.019,curve,.143,.195,2.36,.09);
      }
      if (chilled) {
        ray(a+.95,1.44,.064,.15,.12,.206,2.4,.23,broken);
        ray(a+.93,1.76,.025,.19,.07,.22,2.1,.16,broken);
      }
      if (fatal) {
        ray(a+1.54,long*.86,.089,-curve,.0,.228,2.71);
        ray(a+1.58,long*.7,.019,-curve,.095,.236,2.47,.17);
      }
    }
    const shafts=roll?2:deflect?7:fatal?20:11;
    for(let i=0;i<shafts;i++) {
      const a=angle+(i+rand()*.81)*circle/shafts;
      ray(a,.54+rand()*1.4,.014+rand()*.053,(rand()-.5)*.56,0,.1+rand()*.15,1.45+rand()*2,rand()*.24);
    }

    const count = roll ? 8 : deflect ? 37 : Math.round(80*power)+(fatal?23:0);
    for(let i=0; i<count; i++) {
      const a = circle*rand(), r = 3+rand()*15;
      const flick = i%4===0;
      const thrust = (ev.grab?-1:1)*rand()*10;
      const v = (rand()-.32)*(flick?7:15);
      const life = (roll ? .22 : flick ? .56 : .29) + rand()*(roll ? .08 : .36);
      const thin = flick ? .021 : .014;
      const heat = .48+rand()*.54;
      const delay = i%3===0 ? .042*rand() : 0;
      const color = chilled && i%3===0 ? broken : tint;
      filings.add(time+life/rate+delay,
        [x,y,z,time+delay],
        [(r*Math.cos(a)+thrust*dx)*power,v*power,(r*Math.sin(a)+thrust*dz)*power,life],
        [color[0]*heat,color[1]*heat,color[2]*heat,(.0035+rand()*thin)*power],
        [rate, flick ? .007 : rand()*.024+.018, (flick?6:3)+rand()*1.34,9+rand()*8]);
    }
    if (fatal) {
      // Hang a second, cooler cloud through the slow-motion cut, drifting
      // down with the subject. Clear completely by the desk cut at 1.4s.
      for (let i=0;i<76;i++) {
        const a=circle*rand(), r=.78+rand()*3.78;
        const life=.69+rand()*.50;
        const delay=.05+rand()*.103;
        const color = i%4===0 ? GOLD : tint;
        filings.add(time+life+delay,
          [x+.21*Math.cos(a),y+.2*rand(),z+.21*Math.sin(a),time+delay],
          [r*Math.cos(a)+dx*.78,(rand()-.47)*2.43,r*Math.sin(a)+dz*.78,life],
          [...color,.0037+rand()*.0094],
          [1,.011+rand()*.022,.52+rand()*1.34,.51+rand()*.84]);
      }
    }
    if (!deflect) {
      const n=Math.round(15*power)+(fatal?12:0);
      for (let i=0;i<n;i++) {
        const a=circle*rand(), r=4+rand()*10;
        const life=.52+rand()*.41;
        const color= chilled && i%2===0 ? broken : i%4===0 ? GOLD : tint;
        pieces.add(time+life/rate,start,
          [(r*Math.cos(a)+dx*4)*power, (rand()-.19)*9,(r*Math.sin(a)+dz*4)*power,life],
          [...color,(.023+rand()*.074)*(fatal ? .88 : power)],
          [rate,rand()*circle,2.56+rand()*1.7,11+rand()*8]);
      }
    }
    for (const layer of layers) layer.upload();
  }

  function reset() {
    for (const layer of layers) layer.clear();
    time=0;
  }
  const unsub=[
    ctx.on('hit',ev=>burst(ev)),
    ctx.on('miss',ev=>{
      if(ev.target==='enemy' && (ev.reason==='roll'||ev.reason==='block')) burst(ev,true);
    }),
    ctx.on('duel',reset),
    ctx.on('mode',({mode})=>{
      if (mode==='menu') reset();
      if (mode==='defeat') defeatStart=time;
    })
  ];
  return {
    prepare: access.rehearse,
    update(dt) {
      if (ctx.state.paused) return;
      // On a slow frame the announcement follows its own audio clock.
      // Never carry a lingering spark through the chair hand-off.
      if (ctx.state.mode==='defeat') time=Math.max(time,defeatStart+(ctx.state.modeTime||0));
      access.update();
      const strength = ctx.state.reduceFX ? .54 : 1;
      for (const layer of layers) layer.update(time,strength);
      time+=dt;
    },
    dispose() {
      access.dispose();
      for (const off of unsub) off?.();
      for (const layer of layers) layer.dispose();
    }
  };
}
