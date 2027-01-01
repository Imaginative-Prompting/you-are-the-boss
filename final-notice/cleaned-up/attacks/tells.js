// Ground projections are drawn directly from the simulation's locked and
// tracking hit areas. Only the next beat gets a bright edge. The marks travel
// with the target until aim commits, when the gold teeth close and turn ivory.
const vertexShader = /* glsl */ `
varying vec2 local;
varying vec2 arena;
uniform vec2 extent;
uniform float forward;
void main(){
    vec2 p=position.xy*extent;
    p.y+=forward;
    local=p;
    vec4 world=modelMatrix*vec4(p.x,0.,-p.y,1.);
    arena=world.xz;
    gl_Position=projectionMatrix*viewMatrix*world;
}
`;

const fragmentShader = /* glsl */ `
varying vec2 local;
varying vec2 arena;
uniform float mode;
uniform float lengthM;
uniform float inner;
uniform float width;
uniform float angle;
uniform float heat;
uniform float snap;
uniform float alpha;
uniform float clock;
const float PI=3.14159265;

float stroke(float d,float radius,float blur){
    return 1.-smoothstep(max(0.,radius-blur),radius+blur,abs(d));
}
void main(){
    vec2 p=local;
    float r=length(p);
    float sd=lengthM-r;
    float s=0.;
    float hashSpacing=0.;
    if(mode>1.5){
        vec2 edge=vec2(width*.5-abs(p.x), min(p.y,lengthM-p.y));
        sd=min(edge.x,edge.y);
        s=p.y;
        hashSpacing=.48;
    }else{
        float a=atan(p.x,p.y+.00001);
        if(inner>.001)sd=min(sd,r-inner);
        if(mode>.5)sd=min(sd,r*sin(min(PI*.5,angle*.5-abs(a))));
        s=a*lengthM;
        hashSpacing=PI*2.*lengthM/(8.*ceil(lengthM*1.25));
    }
    // Anti-alias in floor units to keep the same physical footprint from every camera.
    float aa=clamp(fwidth(sd)*.67,.008,.17);
    float distArena=length(arena);
    if(sd<-.45||distArena>15.6) discard;
    float mask=1.-smoothstep(14.92,15.6,distArena);
    // Fine graticule, double fillet and eight major registration stones.
    float minor=abs(fract(s/hashSpacing+.5)-.5)*hashSpacing;
    float major=abs(fract(s/(hashSpacing*8.)+.5)-.5)*hashSpacing*8.;
    float line=stroke(sd,.026+.012*heat,aa);
    float fine=stroke(sd-.105,.009,aa*.73);
    float ticks=stroke(minor,.011,aa*.77)*stroke(sd-.157,.05,aa);
    float gem=stroke((major*.94+abs(sd-.203))-.112,.026,aa);
    float glow=1./(1.+65.*sd*sd);
    float ingress=stroke(sd-(1.-heat)*.62-.016,.022,aa);
    float solid=smoothstep(-aa,aa,sd);
    float progress=1.-smoothstep(heat*.96,heat*.96+.05,abs(fract(s/(8.*hashSpacing)+.5)-.5)*2.);
    float body=line+fine*.48+ticks*(.28+.56*progress)+gem*.89;
    float light=snap*1.24+heat*.62+.83;
    vec3 brass=vec3(1.68,.62,.103);
    vec3 gilt=vec3(2.4,1.21,.3);
    vec3 white=vec3(4.2,3.1,1.4);
    vec3 color=mix(brass,gilt,heat);
    color=mix(color,white,min(1.,snap+.20*gem));
    float shimmer=.90+.10*sin(clock*13.+s*3.);
    float glint=stroke(major,.047,aa*1.75)*stroke(sd,.095,aa*1.75);
    vec3 rgb=color*light*(.34+min(1.,body+.17*glow)*.55)
      +white*(glint+ingress*.18)*heat*shimmer;
    float opacity=body*.86+.16*glow+.19*ingress*heat+glint*heat*.55;
    opacity+=solid*(.046+.053*heat+.044*snap);
    // A slim dark backing preserves the line over the sun reflection.
    float ink=stroke(sd+.051,.019+aa*.39,aa)*.64;
    rgb=mix(rgb,vec3(.049,.018,.03),ink*(1.-line));
    gl_FragColor=vec4(rgb,min(1.,opacity+ink)*alpha*mask);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

const saturate = value => Math.max(0, Math.min(value, 1));
export function makeTells(T, root) {
  const plane = new T.PlaneGeometry(2, 2);
  const pool = [];
  let used = 0;
  function addMark() {
    const uniforms = {
      mode: { value:0 }, extent: { value:new T.Vector2() }, forward: { value:0 },
      lengthM:{ value:1 }, inner:{ value:0 }, width:{ value:1 }, angle:{ value:0 },
      alpha:{ value:1 }, heat:{ value:0 }, snap:{ value:0 }, clock:{ value:0 }
    };
    const mesh = new T.Mesh(plane,new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, depthWrite:false, transparent:true,
    }));
    mesh.name = 'Commitment perimeter';
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    root.add(mesh);
    pool.push(mesh);
    return mesh;
  }
  addMark().visible=false;
  function show(z, t, alpha) {
    if (alpha <= .001) return;
    const mesh = pool[used] || addMark();
    used++;
    mesh.visible = true;
    mesh.position.set(z.x,.045,z.z);
    mesh.rotation.y = z.yaw;
    const u = mesh.material.uniforms;
    const line = z.shape === 'line', arc = z.shape === 'arc';
    const lengthM = z.shape === 'spots' ? z.radius : z.range;
    const halfForward = line || arc ? lengthM * .5 : lengthM;
    const halfWidth = line ? z.width * .5 : arc ? lengthM*Math.sin(z.angle*.5) : lengthM;
    u.mode.value = line ? 2 : arc ? 1 : 0;
    u.lengthM.value = lengthM;
    u.inner.value = z.inner || 0;
    u.width.value = z.width || 1;
    u.angle.value = z.angle || Math.PI*2;
    u.forward.value = line || arc ? halfForward : 0;
    u.extent.value.set(halfWidth+.48, halfForward+.48);
    u.heat.value = saturate(1-z.eta/.6);
    u.snap.value = Math.max(0,1-Math.abs(z.eta-(z.hit.lock ?? .17))/.088);
    u.alpha.value = alpha;
    u.clock.value = t;
  }

  return function project(frame) {
    used=0;
    if (frame) {
      const {t,zones,strikes}=frame;
      // Connect the six aftershocks of the falling vault when it commits.
      // Hint the next spread of mail as the previous volley takes flight.
      const lead = zones[0]?.index;
      for (const z of zones) {
        const active = z.index===lead;
        const vault=frame.id===5 && z.locked;
        const mail=frame.id===2 && z.index===1 && t>.31;
        if (!active && !(vault||mail)) continue;
        const intro = saturate(t/.082);
        const danger = .52+.48*saturate(1-z.eta/.44);
        show(z,t,active?intro*danger:mail?.22*saturate((t-.31)/.14):.195);
      }
      for (const z of strikes) {
        show(z,t,.67*saturate(1+z.eta/.135)**2);
      }
    }
    for (let i=used; i<pool.length; ++i) pool[i].visible=false;
  };
}
