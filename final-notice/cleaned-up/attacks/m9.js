// Liquidate • The Cloud. Collapse a clockwork singularity around the core,
// then raise a gilded skyline on the minute marks. All animation is a pure
// function of the move clock so hit stop, interruption and replay stay exact.
const defs = /* glsl */`
  uniform float t, charge, collapse, eruption, fade;
  uniform float radius, inside, outside, commit;
  uniform vec2 target, landed;
  uniform vec3 watch;
  uniform float showRing;
  const vec3 ink = vec3(.006,.004,.015);
  const vec3 honey = vec3(1.48,.52,.083);
  const vec3 ivory = vec3(5.8,3.72,1.31);
  const float tau = 6.28318530718;
  float pulse(float dt) {
    return smoothstep(-.026,.002,dt) * (1.-smoothstep(.014,.082,dt));
  }
  float ridge(float x, float w) {
    return 1. - smoothstep(0., w, abs(x));
  }
`
const output = /* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// Recessed black pool, contracting gold channels and twelve bright sockets.
// The common move overlay owns the two exact collision outlines.
const poolVS = /* glsl */`
  varying vec2 p;
  varying vec2 world;
  void main() {
    p = outside * position.xy;
    vec4 deck = modelMatrix * vec4(p.x,.022,-p.y,1.);
    world = deck.xz;
    gl_Position = projectionMatrix * viewMatrix * deck;
  }`
const poolFS = /* glsl */`
  varying vec2 p;
  varying vec2 world;
  void main() {
    float r = length(p);
    float sector = atan(p.x, p.y+.00001) * (12./tau);
    float dx = fract(sector)-.5;
    float grow = smoothstep(.01,.29,t) * commit;
    float intake = 1.-smoothstep(.015,.145,collapse);
    float pool = (1.-smoothstep(.64*radius,radius,r)) * grow * intake;
    float rush = fract((r/radius + charge*.5 + .6*charge*charge) * 3.);
    float lane = 1.-smoothstep(.0,.085,abs(fract(sector*3. + .18*r - charge)-.5));
    float flow = .4 * rush*rush + .6*lane*smoothstep(.25,.32,rush);
    float rim = ridge(rush-.94,.06) + .44*ridge(rush-.82,.018);
    float light = .43 * flow + rim * (.22+.6*lane);
    vec3 c = ink + light * honey * (.4+.64*charge);
    float a = pool * (.65 + .25*flow);
    float first = pulse(collapse) * (1.-smoothstep(radius-.18,radius,r));
    float rimLight = ridge(r-radius+.25,.29);
    c = mix(c,honey*(.36+.75*rimLight) + ivory * light * .53,first);
    a = max(a,first*.73);

    // The implosion clears the inside immediately. Only the outer band
    // continues to brighten, leaving a visible refuge beside the boss.
    float center = (inside+outside)*.5;
    float dst = abs(r - center);
    float band = 1.-smoothstep(.5*(outside-inside)-.16,.5*(outside-inside),dst);
    float gather = smoothstep(.015,.17,collapse);
    float dy = dst;
    float node = abs(dx)*4.7+dy*.66;
    float frame = ridge(node-.58,.09)+.65*ridge(node-.78,.045);
    float segments = ridge(fract(dx*8.)-.5,.078) * ridge(dy-1.8,.65);
    float next = pulse(eruption);
    float heat = (1.-smoothstep(.01,.42,eruption));
    float blaze = ridge(node,1.7) + .47*frame + .37*segments;
    vec3 gold = mix(ink,honey,.11+.15*heat)
              + honey*(.19+.56*heat)*blaze + ivory * ridge(node,.6)*heat;
    gold += (.44*honey + .51*ivory*blaze) * next;
    float ring = gather*band*showRing;
    c = mix(c,gold,ring);
    a = max(a,ring*(.34+.36*blaze+.32*next)*fade);
    // A captured employee puts a bright crease in the dial towards the hit.
    float capture = landed.x*first+landed.y*next;
    float spoke = abs(dot(p,vec2(target.y,target.x)))/max(.5,length(target));
    c += capture*ivory*ridge(spoke,.14)*step(0.,dot(p,vec2(target.x,-target.y)));
    float boundary = 1. - smoothstep(14.92,15.6,length(world));
    gl_FragColor = vec4(c,clamp(a,0.,1.)*boundary);
  ` + output

// The event horizon sits just beyond the torso. Depth testing lets the real
// arms, wings and crown eclipse the disc from both cameras.
const coreVS = /* glsl */`
  varying vec2 p;
  varying vec2 actorGap;
  void main() {
    p = position.xy * 2.85;
    float nearActor = 1. - smoothstep(2.25,4.86,length(target));
    vec4 core = modelViewMatrix * vec4(0.,2.10+.32*nearActor,-.69+.49*nearActor,1.);
    float size = (.32 + 1.08*smoothstep(0.,.55,charge) + .22*charge)
               * (1.-.98*smoothstep(-.165,.001,collapse));
    core.xy += p * (size * commit + 1.5*pulse(collapse)) * (1.-.16*nearActor);
    vec4 actor = modelViewMatrix * vec4(target.x,.94,target.y,1.);
    actorGap = core.xy * actor.z / min(-.1,core.z) - actor.xy;
    gl_Position = projectionMatrix*core;
  }`
const coreFS = /* glsl */`
  varying vec2 p;
  varying vec2 actorGap;
  void main() {
    float r = length(p);
    float a = atan(p.y,p.x+.00001);
    float curve = .64 * sin(9.*r - 7.5*t + 2.*a);
    float bands = fract((r + curve*.043) * 13. - charge*3.);
    float outer = max(r-1.,0.);
    float accretion = exp2(-7.8*outer);
    float hot = ridge(r-1.,.021) + .46 * ridge(r-1.115,.012);
    vec2 tilted = mat2(.976,.218,-.218,.976)*p;
    float bend = .23*exp2(-1.34*abs(tilted.x));
    float line = abs(tilted.y - bend + .09*sin(tilted.x*2.));
    float horizon = ridge(line,.028) + .37*ridge(line,.16)
                  + .22*ridge(line-.091,.032);
    horizon *= 1.-smoothstep(1.25,2.80,abs(tilted.x));
    float dial = ridge(r-1.31,.115)*ridge(fract(12.*a/tau+t*.13)-.5,.056)
               + .41*ridge(r-1.27,.048)*ridge(fract(60.*a/tau+t*.65)-.5,.073);
    float spin = smoothstep(-.68,.96,sin(a*3.-6.*t+curve));
    vec3 c = ink + honey*accretion*(.26+spin+bands*bands)*smoothstep(.96,1.,r);
    c += ivory*(hot + .58*dial + horizon*(.24+.79*smoothstep(.75,1.1,r)));
    // Rubber Stamp, the sweep-to-heavy chain, awards a gold retirement
    // watch. Its hands strike twelve as the singularity closes.
    if (watch.z > .5) {
      vec2 longHand = p-watch.xy*clamp(dot(p,watch.xy),-.18,.88);
      vec2 shortHand = p-vec2(0.,clamp(p.y,-.12,.57));
      float face = ridge(r-.79,.011)*.45
                 + ridge(fract(12.*a/tau)-.5,.069)*ridge(r-.73,.065);
      float hands = ridge(length(longHand),.032)+ridge(length(shortHand),.052);
      c += honey*face + ivory*(.57*hands+.69*ridge(r-.09,.032));
    }
    float flash = pulse(collapse);
    float flare = ridge(p.y,.03) + .8*ridge(p.x,.02);
    c = mix(c,ivory*(.49+.36*flare),flash);
    float alpha = max(max(accretion,hot+dial),horizon);
    alpha = mix(alpha,clamp(2.*exp2(-3.4*r) + flare*(1.-r*.35),0.,1.),flash);
    alpha *= smoothstep(.01,.16,t)*(1.-smoothstep(.015,.085,collapse))*commit;
    // Reveal the target through the event horizon in point-blank combat.
    float gap = length(vec2(actorGap.x,max(abs(actorGap.y)-.60,0.)));
    float reveal = .035+.965*smoothstep(.29,1.12,gap);
    gl_FragColor = vec4(c,min(alpha,1.)*reveal);
  ` + output

// Curved filaments wind through the room towards the chest. Their leading
// edges orbit during the tell. At commitment the tails whip into the core.
const threadVS = /* glsl */`
  varying vec3 glow;
  varying float alpha;
  void main() {
    float n = position.z;
    float orbit = floor(n/3.);
    float rail = mod(n,3.)-1.;
    float lane = fract(orbit*.618);
    float f = position.x;
    float whip = smoothstep(-.157,.009,collapse);
    float u = mix(f,1.,whip);
    float r = radius * (1.-u);
    float ang = (orbit+.48) * tau/12. + 1.66*u*u + 1.12*charge
              + rail * (.023+.065*u);
    vec2 dir = vec2(sin(ang),-cos(ang));
    float ph = fract(f - charge*1.96 + lane);
    float head = ridge(ph-.8,.19);
    float w = (.035-.022*abs(rail))*(.66+head+charge*.54);
    vec3 path = vec3(dir.x*r, .045+(2.05+.39*lane)*u*u,
                     dir.y*r - .38*u);
    path += vec3(-dir.y,.75,dir.x) * w*position.y;
    float birth = smoothstep(0.,.12,t-.16*lane);
    float tail = smoothstep(.0,.12,f)*(1.-smoothstep(.93,1.,u));
    alpha = birth * tail * (.31 + .47*head + .18*charge)*commit;
    glow = mix(honey,ivory,head*.79+whip*.21);
    vec4 eye = modelViewMatrix*vec4(path,1.);
    alpha *= smoothstep(.5,3.,-eye.z);
    gl_Position = projectionMatrix*eye;
  }`
const lightFS = /* glsl */`
  varying vec3 glow;
  varying float alpha;
  void main() {
    gl_FragColor=vec4(glow,alpha);
  ` + output

function geometry(T,xyz,faces,detail) {
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  if (detail) g.setAttribute('detail',new T.Float32BufferAttribute(detail,3))
  g.setIndex(faces)
  return g
}

function filaments(T) {
  const xyz=[], faces=[]
  for (let i=0; i<36; ++i) {
    for (let j=0; j<=36; ++j) {
      const k = xyz.length/3
      xyz.push(j/36,-1,i,j/36,1,i)
      if (j) faces.push(k-2,k-1,k,k,k-1,k+1)
    }
  }
  return geometry(T,xyz,faces)
}

// Twelve triptychs of dark glass and live, gold filaments. Each hour is
// offset by half a tick to leave an open corridor along the lock-on axis.
function skyline(T) {
  const xyz=[], faces=[], details=[]
  const ring = [[-.66,-1],[.66,-1],[1,-.66],[1,.66],[.66,1],[-.66,1],[-1,.66],[-1,-.66]]
  const heights = [[0,1.18],[.08,1],[.69,.92],[.835,.79],[1,.015]]
  function spire(i,x,z,rx,rz,h,trim) {
    for(let j=1; j<heights.length; ++j) {
      for(let k=0; k<8; ++k) {
        const v = xyz.length/3
        const lit = trim || (k%2 ? .46 : (k===4?.09:.04))
        for(const [dy,dx] of [[0,0],[0,1],[1,0],[1,1]]) {
          const [hh, size] = heights[j-1+dy]
          const [px,pz] = ring[(k+dx)%8]
          xyz.push(x+px*size*rx,hh*h,z+pz*size*rz)
          details.push(i,lit,hh)
        }
        faces.push(v,v+2,v+1,v+2,v+3,v+1)
      }
    }
  }
  for (let i=0; i<12; ++i) {
    const h = i%2 ? .72 : 1
    spire(i,0,0,.58,.43,h,0)
    for (const side of [-1,1]) {
      spire(i,side*.58,.06,.20,.27,.71*h,0)
      spire(i,side*.84,.1,.069,.12,.52*h,1)
      spire(i,0,side*.435,.042,.022,h,1.12)
      spire(i,side*.24,-.441,.018,.024,h*.64,.82)
    }
    spire(i,0,0,.068,.06,h*1.54,1.25)
  }
  return geometry(T,xyz,faces,details)
}

const skylineVS = /* glsl */`
  attribute vec3 detail;
  varying vec3 v;
  varying float alpha;
  varying vec2 clearance;
  void main() {
    float i = detail.x;
    float phase = fract(i*.618);
    float theta = (i+.5)*tau/12.;
    vec2 dir = vec2(sin(theta),-cos(theta));
    float center = .5 * (inside+outside);
    float lead = smoothstep(.02,.18,collapse);
    float stab = smoothstep(-.036,.066 + phase*.063,eruption);
    float drift = smoothstep(.112,.6,eruption);
    float height = (.13 + .26*lead)*lead + stab*(5.5+.8*phase)
                 + .73 * smoothstep(.08,.35,eruption);
    float spread = (1.-drift) * (.64 + .36*lead);
    vec2 location = (center+position.z*spread)*dir
                  + position.x*spread*vec2(-dir.y,dir.x);
    float y = position.y * height + drift*1.52*phase;
    vec4 world = modelMatrix * vec4(location.x,y,location.y,1.);
    vec4 eye = viewMatrix * world;
    gl_Position = projectionMatrix*eye;
    // Preserve the employee silhouette if a spire crosses either camera.
    vec4 actor = modelViewMatrix * vec4(target.x,.94,target.y,1.);
    clearance = vec2(eye.x-actor.x*eye.z/min(-.1,actor.z),eye.z-actor.z);
    alpha = lead*fade*smoothstep(2.,6.,-eye.z)*(1.-smoothstep(15.,17.2,length(world.xz)));
    v = vec3(detail.y,detail.z,position.y);
  }`
const skylineFS = /* glsl */`
  varying vec3 v;
  varying float alpha;
  varying vec2 clearance;
  void main() {
    float lamp = ridge(v.y-.675,.016)+ridge(v.y-.635,.009);
    float streak = ridge(v.y-.87,.11) + .55*ridge(v.y-.12,.045);
    float stream = ridge(fract(v.z*7.-t*3.)-.5,.049);
    float glint = ridge(v.z-3.7*eruption,.25);
    float blast = pulse(eruption);
    float filigree = v.x*(.76+streak+.35*stream) + lamp*.97;
    vec3 metal = ink + honey*filigree;
    metal += vec3(.09,.118,.234)*ridge(v.y-.43,.37);
    metal += honey*ridge(v.y-.46,.23)*stream*(.08+.24*landed.y);
    vec3 c = metal + ivory*(.16*glint + max(0.,v.x-.75)*.82);
    c = mix(c,ivory,blast*.56);
    float top = 1.-smoothstep(.94,1.45,v.z);
    float lift = 1.-smoothstep(v.z-.08,v.z+.42,eruption*1.65-.36);
    float open = smoothstep(-.17,.12,clearance.y)*(1.-smoothstep(.30,.91,abs(clearance.x)));
    gl_FragColor = vec4(c,.92*alpha*top*lift*(1.-.94*open));
  ` + output

export function make(T,group) {
  const uniforms = {
    t:{value:0}, charge:{value:0}, collapse:{value:0},
    eruption:{value:0}, fade:{value:1}, radius:{value:9},
    inside:{value:3.5}, outside:{value:12}, commit:{value:1}, showRing:{value:1},
    watch:{value:new T.Vector3()},
    target:{value:new T.Vector2()}, landed:{value:new T.Vector2()},
  }
  function layer(name,geo,vs,fs,order,additive=false) {
    const material = new T.ShaderMaterial({
      uniforms, vertexShader:defs+vs, fragmentShader:defs+fs,
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      side:additive?T.DoubleSide:T.FrontSide, transparent:true, depthWrite:false,
      forceSinglePass:true,
    })
    const mesh = new T.Mesh(geo,material)
    mesh.name = 'Liquidate • '+name
    mesh.renderOrder = order
    mesh.frustumCulled = false
    group.add(mesh)
    return mesh
  }
  const pool = layer('Hour dial',new T.CircleGeometry(1,128),poolVS,poolFS,1)
  const heart = layer('Horizon',new T.PlaneGeometry(2,2),coreVS,coreFS,5)
  const wires = layer('Accretion',filaments(T),threadVS,lightFS,4,true)
  const towers = layer('Spire crown',skyline(T),skylineVS,skylineFS,2)
  return ({t,move,boss,enemyX=0,enemyZ=0,zones,strikes,results,state}) => {
    const [first,last] = move.hits
    // During the final lock the caster can still coast. Anchor the marks and
    // rising towers to the same coordinates the simulation used for damage.
    const a = strikes?.[0] || zones?.[0]
    const b = strikes?.[1] || zones?.[zones.length-1]
    const showRing = state?.mode !== 'victory' || strikes?.[1]?.index===1
    const field = t < first.at+.055 || !showRing ? a : b
    pool.position.set(field?.x || 0,0,field?.z || 0)
    pool.rotation.y = field?.yaw || 0
    towers.position.set(b?.x || 0,0,b?.z || 0)
    towers.rotation.y = b?.yaw || 0
    const dx = enemyX-towers.position.x, dz = enemyZ-towers.position.z
    const c = Math.cos(towers.rotation.y), s = Math.sin(towers.rotation.y)
    uniforms.target.value.set(dx*c-dz*s,dx*s+dz*c)
    uniforms.landed.value.set(+(results?.[0]==='hit'),+(results?.[1]==='hit'))
    uniforms.commit.value = 1 - .8*(boss?.charge || 0)
    uniforms.t.value = t
    uniforms.charge.value = Math.min(t/first.at,1)
    uniforms.showRing.value = +showRing
    if (boss?.combo) {
      const angle = Math.PI*2*(Math.min(1,t/(first.at-.11))-1)
      uniforms.watch.value.set(Math.sin(angle),Math.cos(angle),1)
    } else uniforms.watch.value.z = 0
    uniforms.collapse.value = t-first.at
    uniforms.eruption.value = t-last.at
    uniforms.fade.value = Math.max(0,Math.min(1,(move.duration-t)/.38))
    uniforms.radius.value = first.range
    uniforms.inside.value = last.inner
    uniforms.outside.value = last.range
    pool.visible = showRing || t < first.at+.145
    heart.visible = t < first.at+.085
    wires.visible = t < first.at+.009
    towers.visible = showRing && t > first.at+.035 && t < last.at+.62
  }
}
