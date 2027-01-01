// Every time Mae lands a cut, two pink slips shear along the same diagonal.
// Both halves share their initial pose, then tumble on separate trajectories.
import * as T from 'three';

const capacity = 16;
const fract = n => n - Math.floor(n);

export function build(r) {
  const sheet = new T.PlaneGeometry(1,1,6,4);
  const g = new T.InstancedBufferGeometry();
  g.setIndex(sheet.index);
  g.setAttribute('position',sheet.attributes.position);
  g.setAttribute('uv',sheet.attributes.uv);
  g.instanceCount = capacity;
  function attribute(name) {
    const a = new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);
    g.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
    return a;
  }
  const start = attribute('birth');
  const speed = attribute('flight');
  const twist = attribute('spin');
  const clock = {value:0};
  const mat = new T.ShaderMaterial({
    uniforms:{clock}, transparent:true, depthWrite:false, side:T.DoubleSide,
    forceSinglePass:true,
    vertexShader:`
      uniform float clock;
      attribute vec4 birth, flight, spin;
      varying vec2 paper;
      varying float light, fade;
      mat2 turn(float a) {
        float c=cos(a),s=sin(a);
        return mat2(c,s,-s,c);
      }
      void main() {
        float t=clock-birth.w;
        if (t<0. || t>=2.45 || spin.w<=0.) {
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float halfSign=flight.w;
        float line=.34+.32*uv.x;
        paper=vec2(uv.x,halfSign>0. ? mix(line,1.,uv.y) : line*uv.y);
        vec3 leaf=vec3(paper.x-.5,(paper.y-.5)*1.3,0.)*spin.w;
        float flutter=sin(t*11.+spin.z);
        float freeFall=(1.-exp(-3.*t))/3.;
        float height=birth.y+(flight.y+1.7)*freeFall-1.7*t;
        float air=smoothstep(.015,.30,height);
        float root=(1.-exp(-1.8*t))/1.8;
        vec2 lateral=flight.xz*root;
        lateral+=air*min(1.,t*2.)*.12*vec2(flutter,cos(9.*t+spin.z));
        float yaw=spin.x+spin.y*root;
        float tilt=mix(-1.570796,halfSign*t*4.5+.45*flutter,air);
        leaf.z=.034*air*sin(uv.x*4.+paper.y*2.+t*7.);
        leaf.xy=turn(spin.z*.56+spin.y*root)*leaf.xy;
        leaf.yz=turn(tilt)*leaf.yz;
        leaf.xz=turn(yaw)*leaf.xz;
        vec3 world=vec3(birth.x+lateral.x,max(.021,height),birth.z+lateral.y)+leaf;
        world.y=max(.018,world.y);
        fade=smoothstep(0.,.055,t)*(1.-smoothstep(1.8,2.45,t));
        light=.58+.45*abs(sin(tilt+.34))+.14*flutter;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 paper;
      varying float light, fade;
      // Rose stationery with a dark letterhead, ruled form and review seal.
      float box(vec2 p, vec2 h) {
        vec2 d=abs(p)-h;
        float a=max(d.x,d.y);
        float aa=clamp(fwidth(a),.004,.11);
        return 1.-smoothstep(-aa,aa,a);
      }
      void main(){
        float ink=box(paper-vec2(.42,.845),vec2(.33,.05));
        ink+=box(paper-vec2(.5,.735),vec2(.41,.011));
        for(int i=0;i<5;i++) {
          float y=.64-.076*float(i);
          ink+=box(paper-vec2(.50,y),vec2(.4,.014));
        }
        vec2 stamp=paper-vec2(.79,.17);
        ink+=box(vec2(stamp.x+stamp.y,stamp.x-stamp.y),vec2(.085));
        vec3 color=mix(vec3(1.08,.30,.50),vec3(.28,.012,.06),clamp(ink,0.,1.));
        float edge=abs(paper.y-(.34+.32*paper.x));
        color+=vec3(.34,.25,.24)*(1.-smoothstep(.0,.033,edge));
        gl_FragColor=vec4(light*color,fade*.95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new T.Mesh(g,mat);
  mesh.name = 'Pink slips';
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = 8;
  r.effects.add(mesh);
  r.slips = {mesh,start,speed,twist,clock,cursor:0,until:0,hp:100,flash:0};
}

function snip(s,f) {
  const {enemy:e,boss:b,time:t} = f;
  const yaw = e.yaw;
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
  const x = b.x+(e.x-b.x)*.32;
  const z = b.z+(e.z-b.z)*.32;
  for (let dir=-1;dir<=1;dir+=2) {
    const seed = s.cursor+1;
    const offset = .18*dir;
    const y = 1.14+.24*fract(seed*.731);
    const size = .32+.072*fract(seed*.477);
    const angle = fract(seed*.351)-.5;
    for (let sign=-1;sign<=1;sign+=2) {
      const k = s.cursor++ % capacity;
      const side = dir*(3.2+2.4*fract(.715*(seed+sign)))+sign*.54;
      const out = 1.8*fract(.449*(seed+sign))-.7;
      s.start.setXYZW(k,x+rightX*offset,y,z+rightZ*offset,t);
      s.speed.setXYZW(k,side*rightX-out*rightZ,2.1+sign*1.72,side*rightZ+out*rightX,sign);
      s.twist.setXYZW(k,yaw,dir*1.2+sign*3.9,angle,size);
    }
  }
  s.start.needsUpdate=s.speed.needsUpdate=s.twist.needsUpdate=true;
  s.until = t+2.45;
}

export function animate(r,p,f) {
  const s = r.slips, b = f.boss;
  if (!s || !b) return;
  if (f.fresh || f.state.reduceFX || f.action==='seated') {
    if (s.until) {
      s.twist.array.fill(0);
      s.twist.needsUpdate=true;
      s.until=0;
    }
    s.cursor=0;
  } else if (f.state.mode==='fight' && (b.hp<s.hp || b.flash>s.flash+.4)) {
    snip(s,f);
  }
  s.hp=b.hp;
  s.flash=b.flash || 0;
  s.clock.value=f.time;
  s.mesh.visible=f.time<s.until;
}
