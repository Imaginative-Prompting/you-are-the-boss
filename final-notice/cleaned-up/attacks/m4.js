// Spin-Off. A matching pair of HALCYON letter openers. They extend from
// Sterling's fists, hang at the end of the first turn, then gain two metres.
// All layers sample the same polar curve, including the moving trail.
// Animation is a pure function of the move clock (also during hit-stop).

const head = /* glsl */`
  uniform float clockSec;
  uniform vec3 leftPalm, rightPalm;
  uniform vec3 subject;
  uniform vec2 lockOffset;
  uniform float reach, growL, growR, spin, flare, boost, dissolve;
  uniform float impactTime, impactRadius, exchange, lead, profit;
  varying vec2 st;
  varying float visibility;

  // XZ plane, clockwise motion in the world. Increasing angle is the wake.
  vec3 palm(float side) { return side > 0.0 ? leftPalm : rightPalm; }
  vec3 blade(float side, float u, float across, float lag) {
    vec3 origin = palm(side);
    float growth = side > 0.0 ? growL : growR;
    float d = max(.05, length(origin.xz));
    float radius = mix(d, reach, u * growth);
    float guard = max(0.,1.-abs(u-.086)*22.);
    float width = (1.-u)*(.104 + .64*smoothstep(.085,.305,u)) + .36*guard;
    float h = growth * width * across;
    float angle = atan(-origin.z, origin.x) + (-.14*u + .372*u*u)*growth + lag + h/radius;
    vec2 axis = vec2(cos(angle),-sin(angle));
    float slope = .82 - .2*boost + .085*sin(6.283185*u);
    float y = mix(origin.y, slope, growth*u) + h * .52 + width*(1.0-abs(across))*.13;
    vec3 p = vec3(axis.x * radius, y, axis.y * radius);
    p.xz += lockOffset*u*growth;
    if(side < 0. && exchange < 1.) {
      // Continuity with the uncharged sabre's tip when the button stays down.
      vec3 tip = vec3(-.736*reach,3.235,-.677*reach);
      vec3 draw = mix(origin,tip,u*.766);
      vec3 axis0 = normalize(tip-origin);
      vec3 side0 = vec3(.623,-.389,-.678);
      side0 = normalize(side0-axis0*dot(axis0,side0));
      draw += side0 * (.43*sin(3.14159*u)-across*width*.59);
      p = mix(draw,p,exchange);
    }
    return p;
  }
  void project(vec4 mv) {
    // The camera can briefly be inside the outer edge of the second sweep.
    visibility = smoothstep(.65,2.5,-mv.z);
    gl_Position = projectionMatrix * mv;
  }
  void preserveSilhouette(vec4 mv) {
    // The lock-on and the conference feed have independent lenses. Project
    // the same employee through this draw's view so neither loses the read.
    vec4 centre = modelViewMatrix*vec4(subject,1.);
    vec2 d = mv.xy*(centre.z/min(-.1,mv.z)) - centre.xy;
    float mask = 1.-smoothstep(.21,1.,length(d*vec2(1.64,.95)));
    visibility *= 1.-.74*mask*smoothstep(.04,.51,mv.z-centre.z);
  }
`;

const frag = /* glsl */`
  uniform float clockSec, spin, flare, boost, dissolve, impactTime, lead, profit, tension;
  varying vec2 st;
  varying float visibility;
  const vec3 amber = vec3(1.,.28,.027);
  const vec3 gilt = vec3(1.,.57,.12);
  const vec3 ivory = vec3(1.,.82,.5);
  float band(float x, float width) {
    float soft = max(.0001, fwidth(x)*.6);
    return 1.-smoothstep(width-soft, width+soft, abs(x));
  }
  void colorFX(vec3 rgb, float alpha) {
    gl_FragColor=vec4(rgb,clamp(alpha*visibility,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Forged quill with a black lacquer spine, luminous bevel, feather inlay,
// elongated lozenges and a moving reflection on the polished metal.
const quillVert = /* glsl */`
  varying float fullness;
  void main() {
    st = position.xy;
    st.y = st.y*2.-1.;
    fullness = position.z > 0. ? growL : growR;
    vec3 p = blade(position.z,st.x,st.y,0.);
    vec4 mv = modelViewMatrix * vec4(p,1.);
    project(mv);
    preserveSilhouette(mv);
  }
`;
const quillFrag = /* glsl */`
  varying float fullness;
  void main() {
    float x = st.x, y = st.y;
    float light = pow(max(0.,cos(x*13.8-y*.46-clockSec*5.)),6.);
    vec3 body = mix(amber*.48, gilt*1.7, clamp(x*.4+light,0.,1.));
    vec3 dark = vec3(.024,.011,.035);
    float edge = smoothstep(.33,.59,abs(y));
    body = mix(body, gilt*(.7+.85*light+.3*edge),edge);
    body = mix(body, dark, .94 * band(y+.16,.15));
    body += gilt*1.7*band(y+.16,.028);
    float stripe = 6.6*(x-.075) - abs(y+.14)*.36;
    float hatch = abs(fract(stripe)-.5);
    float motif = smoothstep(.23,.28,x)*(1.-smoothstep(.67,.71,x))*smoothstep(.025,.15,y);
    body = mix(body,dark,.9*band(hatch,.12)*motif);
    body += ivory*1.45*band(hatch-.135,.025)*motif;
    float diamond = abs(x-.30)*14.+abs(y+.14)*2.5;
    body = mix(body, dark, 1.-smoothstep(.9,1.,diamond));
    body += 2.55*ivory*(1.-smoothstep(.50,.6,diamond));
    float groove = band(y+.16,.15);
    body += gilt*groove*(.042+max(0.,profit)*1.1);
    body += ivory*groove*3.8*exp(-19.*abs(x-lead));
    body += ivory*tension*(.28+3.4*groove)*exp(-12.*abs(x-(clockSec-.40)*9.2));
    // Leading edge faces the rotation. Keep the darker facets when hot.
    body = mix(body, mix(gilt*1.9,ivory*3.3,light), 1.-smoothstep(-.77,-.72,y));
    body += ivory*((.9+spin)*band(y-.89,.085)+1.4*band(y+.72,.027));
    body += ivory*(flare*(.18+3.1*edge) + spin*.17) + gilt*light*.49;
    body *= 1. + min(0.,profit)*.32;
    colorFX(body, (.96-spin*.18)*smoothstep(.03,.27,fullness)*dissolve);
  }
`;

const wakeVert = /* glsl */`
  void main() {
    st = position.xy;
    float lag = (.12+3.21*spin)*st.y;
    vec3 p = blade(position.z,st.x,.30,lag);
    p.y -= (.3+.24*boost)*st.y*st.x*spin;
    vec4 mv = modelViewMatrix * vec4(p,1.);
    project(mv);
    preserveSilhouette(mv);
  }
`;
const wakeFrag = /* glsl */`
  void main() {
    float r = st.x, age = st.y;
    float arc = 1.-age;
    float speed = smoothstep(.02,.17,spin);
    float sweep = .034 + r*.125 + .145*flare;
    float thread = r + .023*sin(age*5.-clockSec*11.+r*4.);
    // Thin, broken satin threads inside the main stroke.
    float lines = .28*band(thread-.23,.008) + .5*band(thread-.66,.007)
      + .34*band(thread-.71,.0035) + .92*band(thread-.89,.005);
    float glint = pow(.5+.5*sin(age*17.+r*31.-clockSec*9.),3.);
    float rim = pow(r,22.);
    vec3 c = amber*sweep + gilt*(lines*(.28+glint)+rim*.87+pow(arc,13.)*.43);
    c += ivory*((1.9+3.*flare)*band(r-.975,.018)+band(r-.914,.004));
    c += gilt*(.08+2.5*glint)*boost*band(thread-.8,.008);
    colorFX(c,(.35+.65*spin)*speed*arc*dissolve*smoothstep(0.,.12,r)*(1.+profit*.28));
  }
`;

const floorVert = /* glsl */`
  void main() {
    st = position.xy;
    float a = st.x*6.2831853;
    float r = mix(.57,1.18,st.y)*impactRadius;
    vec3 p = vec3(r*cos(a),.025,-r*sin(a));
    project(modelViewMatrix*vec4(p,1.));
  }
`;
const floorFrag = /* glsl */`
  void main() {
    float p = clamp(impactTime/.31,0.,1.);
    float theta = st.x*6.2831853;
    float radius = mix(.57,1.18,st.y);
    float lip = radius - 1.0 - .12*(1.-pow(1.-p,3.));
    float flow = theta + clockSec*3.7 + 2.82*lip;
    float wave = .52 + .21*sin(flow*3.) + .24*sin(flow*13.)+.19*sin(flow*37.);
    float halo = exp(-10.*abs(lip));
    vec3 c = (amber*.52 + gilt*.18)*halo*(.35+wave);
    c += gilt * wave * (.84*band(lip+.06,.009)+1.28*band(lip+.089,.003));
    c += ivory * (1.5+3.*flare) * band(lip,.007+.004*wave);
    colorFX(c,pow(1.-p,2.4)*smoothstep(.56,.75,radius)*(1.-smoothstep(1.11,1.18,radius)));
  }
`;

const sparkVert = /* glsl */`
  // parameter: seeded azimuth, radial spread, lift and size.
  attribute vec4 parameter;
  varying float life;
  void main() {
    st = position.xy * 2.-1.;
    float age = impactTime - .046*parameter.w;
    life = clamp(1.-max(0.,age)/(.24+parameter.z*.35),0.,1.) * step(0.,age);
    float t = max(0.,age);
    float a = parameter.x - t*(1.2 + 2.3*parameter.z);
    float r = impactRadius * (.37 + .63*sqrt(parameter.y)) + t*(1.+3.*parameter.w);
    float height = .8 + .2*parameter.w + t*(5.8*parameter.z-1.45) - 10.*t*t;
    vec3 p = vec3(cos(a)*r,height,-sin(a)*r);
    vec3 dir = vec3(sin(a)+.37*cos(a),.4*parameter.z-.095-t,-.37*sin(a)+cos(a));
    vec4 v = modelViewMatrix * vec4(p,1.);
    vec2 axis = normalize((modelViewMatrix*vec4(dir,0.)).xy);
    float scale = (.35+.65*parameter.w)*life;
    v.xy += scale * (axis*st.x*(.4*life+.04) + vec2(-axis.y,axis.x)*st.y*.044);
    project(v);
  }
`;
const sparkFrag = /* glsl */`
  varying float life;
  void main() {
    float k = abs(st.x)+abs(st.y);
    vec3 core = mix(amber,ivory,life)*3.8;
    colorFX(core,life*(1.-smoothstep(.07,1.08,k)));
  }
`;

// The spin pays a dividend on contact. The little gilt tokens have a
// bevelled face, milled rim and the same winged seal as the chair back.
const coinVert = /* glsl */`
  attribute vec4 parameter;
  varying vec3 n;
  varying float life;
  varying float face;
  mat2 turn(float a) {
    float c=cos(a), s=sin(a);
    return mat2(c,s,-s,c);
  }
  void main() {
    st = position.xz;
    face = abs(normal.y);
    float t = max(0.,impactTime-.032*parameter.y);
    life = smoothstep(0.,.064,t) * (1.-smoothstep(.32,.567,t));
    float theta = parameter.x - 2.34*t;
    float r = impactRadius*(.33+.56*parameter.w) + t*(1.7+1.83*parameter.z);
    float h = .77+t*(2.5+4.3*parameter.y)-t*t*11.;
    vec3 centre = vec3(cos(theta)*r, h, -sin(theta)*r);
    vec3 p = position * ((.093+.055*parameter.z)*life);
    n = normal;
    mat2 pitch = turn(2.*parameter.x + t*(13.+parameter.z*9.));
    mat2 yaw = turn(theta - t*6. + parameter.w*2.7);
    p.zy = pitch*p.zy;
    p.xz = yaw*p.xz;
    n.zy = pitch*n.zy;
    n.xz = yaw*n.xz;
    n = normalMatrix*n;
    project(modelViewMatrix*vec4(p+centre,1.));
  }
`;
const coinFrag = /* glsl */`
  varying vec3 n;
  varying float life;
  varying float face;
  void main() {
    float r = length(st);
    float ridge = .5+.5*cos(40.*atan(st.y,st.x));
    vec2 p = vec2(abs(st.x), st.y);
    float seal = band(p.x+abs(p.y)*.69, .284);
    float pins = band(p.y*.91-.44*p.x,.051) + band(p.y*.91-.44*p.x+.16,.051)
               + band(p.y*.91-.44*p.x+.32,.051);
    seal += pins*smoothstep(.26,.32,p.x)*(1.-smoothstep(.58,.66,r));
    float shine = abs(dot(normalize(n),vec3(.161,.595,.786)));
    vec3 brass = mix(vec3(.42,.091,.021), gilt*1.5,shine);
    vec3 c = mix(brass*(.46+.58*ridge), brass, face);
    c = mix(c, vec3(.17,.035,.05),.86*face*clamp(seal,0.,1.));
    c += face*ivory*band(r-.79,.045)*.62 + ivory*(.95*face*smoothstep(.89,.99,r)+2.18*pow(shine,14.));
    colorFX(c,.93*life);
  }
`;

const flareVert = /* glsl */`
  void main() {
    st = position.xy*2.-1.;
    vec4 v = modelViewMatrix*vec4(palm(position.z),1.);
    project(v);
    preserveSilhouette(v);
    v.xy += st*(.61 + .36*spin + .26*flare);
    gl_Position = projectionMatrix * v;
  }
`;
const flareFrag = /* glsl */`
  void main() {
    vec2 a = abs(st);
    float shape = max(0.,1.-length(a));
    float beam = exp(-abs(a.y)*39.) + .36*exp(-abs(a.x)*56.);
    vec3 c = amber*.61*shape*shape*shape
      + ivory*pow(shape,11.)*4.8 + gilt*beam*shape*.68;
    colorFX(c*(1.+tension*.65),(.65+.4*spin+.45*flare)*dissolve);
  }
`;

const smooth = (a,b,x) => {
  const t = Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};

export function make(T,group) {
  const uniform = value => ({value});
  const uniforms = {
    clockSec:uniform(0), leftPalm:uniform(new T.Vector3()), rightPalm:uniform(new T.Vector3()),
    reach:uniform(0), growL:uniform(0), growR:uniform(0), spin:uniform(0), flare:uniform(0),
    boost:uniform(0), dissolve:uniform(0), impactTime:uniform(0), impactRadius:uniform(0),
    exchange:uniform(0), lead:uniform(0), profit:uniform(0), lockOffset:uniform(new T.Vector2()),
    subject:uniform(new T.Vector3()), tension:uniform(0)
  };

  // Parametric grid. Two mirrored panels share their material and draw call.
  function grid(nx,ny,panels=2) {
    const vertices = [], indices = [];
    for(let i=0;i<panels;i++) {
      for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
        const first = vertices.length / 3;
        vertices.push(x/nx,y/ny,i%2 ? -1:1);
        if(x<nx&&y<ny)indices.push(first,first+1,first+nx+1,first+1,first+nx+2,first+nx+1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    return g;
  }

  function layer(geo,vertexShader,fragmentShader,order,solid=false) {
    const m = new T.ShaderMaterial({
      uniforms, vertexShader:head+vertexShader, fragmentShader:frag+fragmentShader,
      side:T.DoubleSide, blending:solid ? T.NormalBlending:T.AdditiveBlending,
      transparent:true, depthWrite:false, forceSinglePass:true
    });
    const mesh = new T.Mesh(geo,m);
    mesh.name = 'Spin-Off / '+order;
    mesh.frustumCulled=false;
    mesh.renderOrder=order;
    group.add(mesh);
    return mesh;
  }
  const quills = layer(grid(48,6),quillVert,quillFrag,14,true);
  const wake = layer(grid(22,48),wakeVert,wakeFrag,13);
  const ring = layer(grid(128,1,1),floorVert,floorFrag,11);
  const lights = layer(grid(1,1),flareVert,flareFrag,15);

  const count = 144;
  const g = grid(1,1,count);
  const param = [];
  let seed = 29;
  const rand = () => (seed = (1664525*seed+1013904223)>>>0)/4294967296;
  for(let i=0;i<count;i++) {
    const phase = i*2.39996322973, radial=rand(), z=rand(), width=rand();
    for(let j=0;j<4;j++)param.push(phase,radial,z,width);
  }
  g.setAttribute('parameter',new T.Float32BufferAttribute(param,4));
  const sparks = layer(g,sparkVert,sparkFrag,16);

  const tokens = new T.InstancedBufferGeometry().copy(new T.CylinderGeometry(1,1,.17,18));
  const coins = [];
  for(let i=0;i<28;i++) coins.push(i*2.39996322973,rand(),rand(),rand());
  tokens.setAttribute('parameter',new T.InstancedBufferAttribute(new Float32Array(coins),4));
  tokens.instanceCount = 28;
  const dividend = layer(tokens,coinVert,coinFrag,17,true);
  const residual = [sparks,ring,dividend];

  return function update(f) {
    const {t,move,rig} = f;
    const [first,last] = move.hits;
    const cutShort = f.state.mode==='victory' && !f.strikes.some(z=>z.index===1);
    const a = t-first.at, b = cutShort ? -1 : t-last.at;
    const finish = cutShort ? a:b;
    const spinUp = x => smooth(-.17,-.005,x)*(1.-smooth(.062,.285,x));
    const flash = x => smooth(-.036,0,x)*(1.-smooth(.025,.094,x));
    const spin = spinUp(a)+spinUp(b);
    // Draw in during the pause but keep the blades up, then fully extend
    // into the larger, second ring. Match the uncharged blade at promotion.
    const second = smooth(-.24,-.045,b);
    const retract = 1.-smooth(.12,.42,finish);
    const curl = smooth(.056,.225,a)*(1.-second);
    uniforms.clockSec.value = t;
    uniforms.subject.value.set(f.enemyX,f.enemy.action==='roll' ? .54 : .94,f.enemyZ);
    uniforms.tension.value = smooth(0,.09,f.boss.delay || 0)*(1.-smooth(.49,.58,t));
    uniforms.exchange.value = smooth(.24,.49,t);
    uniforms.lead.value = 1.4*smooth(-.177,-.016, a>.25 ? b:a)-.19;
    uniforms.reach.value = first.range + (last.range-first.range)*second - curl*.95;
    uniforms.boost.value = second;
    uniforms.growL.value = (.10+.90*smooth(.24,first.at-.18,t))*retract;
    uniforms.growR.value = (.57+.43*smooth(.24,first.at-.18,t))*retract;
    uniforms.spin.value = spin;
    uniforms.flare.value = flash(a)+flash(b);
    uniforms.dissolve.value = 1.-smooth(.16,.37,finish);
    uniforms.impactRadius.value = b>=0 ? last.range:first.range;
    uniforms.impactTime.value = b>=0 ? b:a;
    // A landed strike feeds a champagne light back into the steel.
    // Evades and empty swings leave the channel visibly dark.
    const hit = f.result === 'hit';
    const warm = smooth(0,.048,uniforms.impactTime.value);
    uniforms.profit.value = f.result ? (hit ? warm:-warm):0;
    ring.visible = uniforms.impactTime.value>=0 && uniforms.impactTime.value<.31;
    sparks.visible = uniforms.impactTime.value>=0 && uniforms.impactTime.value<.59;
    dividend.visible = hit && sparks.visible;
    tokens.instanceCount = b<0 ? 11 : f.results?.[0]==='roll' ? 28 : 18;
    quills.visible = lights.visible = finish<.37;
    wake.visible = spin>.02;

    // Lock the sparks, payout and floor mark to the actual hit centre. The
    // hands can keep moving underneath as the blades snap back to the chair.
    let mark;
    for(const zone of f.strikes) {
      if(zone.index===(b>=0?1:0)) mark=zone;
    }
    if(mark) {
      for(const layer of residual) {
        layer.position.set(mark.x,0,mark.z);
        layer.rotation.y = mark.yaw;
      }
    }
    const target = (a<=.22 ? 0 : 1);
    const zone = mark?.index===target ? mark:f.zones.find(z=>z.index===target);
    const drift = 1.-smooth(.06,.22,target ? b:a);
    uniforms.lockOffset.value.set((zone?.x || 0)*drift,(zone?.z || 0)*drift);

    const left = uniforms.leftPalm.value, right = uniforms.rightPalm.value;
    if(rig?.lHand && rig.rHand) {
      group.worldToLocal(rig.lHand.getWorldPosition(left));
      group.worldToLocal(rig.rHand.getWorldPosition(right));
    } else {
      // Isolated preview without character rig.
      const yaw = -Math.PI*2*(smooth(-.18,.18,a)+smooth(-.18,.18,b));
      left.set(1.48*Math.cos(yaw),1.8,-1.48*Math.sin(yaw));
      right.set(-left.x,1.8,-left.z);
    }
  };
}
