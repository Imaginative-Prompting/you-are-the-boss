// The Cloud • Asset Split
// Each wing writes a hot, bevelled cut across the *committed* fan.
// The two wings fire independently. Their fading traces meet in a saltire.
const shared = /* glsl */`
uniform float age, side, reach, span, fade, landed, burst;
uniform vec3 source;
varying vec2 v;
varying float k;
varying float clearance;
const float pi=3.14159265;
float bell(float x) { return exp(-x*x); }
float draw() {
  return smoothstep(-.161,.049,age)*( .23+.77*smoothstep(-.134,.047,age) );
}
float fly() { return smoothstep(-.168,-.002,age); }
vec3 radial(float u) {
  float a = (u-.5)*span;
  return vec3(side*sin(a),0.,-cos(a));
}
vec3 cut(float u, float r, float lift) {
  vec3 p=radial(u)*r;
  p.y=mix(3.1,.11,u)+.12*sin(6.28*u);
  return mix(source,p,fly()) + vec3(0.,lift,0.);
}
`;

const finish = /* glsl */`
  gl_FragColor = vec4(radiance, fade*smoothstep(.34,1.5,clearance));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// Shader strips share an angular parameter. The outer edge stops on the tell.
// Thin echoes reach all the way back to the wing.
const arcVertex = shared + /* glsl */`
attribute vec3 band; // radius, width, offset
varying float along;
void main(){
  float mainBlade = step(.99,band.x);
  float t = draw();
  float u = uv.x * t;
  float after = max(0.,age);
  float height = uv.y*2.-1.;
  float envelope = pow(max(0.,sin(pi*uv.x)),.4);
  float width = (.13+.87*envelope)*band.y*(.26+fly()*.74);
  float dh = height*width;
  float radius = reach*band.x + dh*.88;
  float twist = sin(u*8.-after*11.+band.z);
  float lift = band.z*(.46+.54*fly()) + dh*(.5+.28*twist);
  // Momentum rolls the wake up and away after each cut.
  lift += (after*after*(2.+1.8*twist)+after*(.57-.26*band.x))*(1.-.64*landed);
  lift += .1*sin(11.*u+band.z*9.)*(1.-mainBlade);
  vec3 p = cut(u,radius,lift);
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
  clearance = gl_Position.w;
  v=vec2(uv.x,height);
  along=u;
  k = band.y;
}
`;
const arcFragment = shared + /* glsl */`
varying float along;
float stroke(float x, float r){
  float w = max(fwidth(x),.002);
  return 1.-smoothstep(r-.5*w,r+.5*w,abs(x));
}
void main(){
  float x = v.x;
  float y = v.y;
  float mainBlade = step(.99,k);
  float life = max(age,0.);
  float hot = smoothstep(-.15,-.019,age)*(1.-smoothstep(.038,.23,age));
  float flow = along-age*.35;
  float fresnel = .7+.3*pow(abs(sin(flow*19.)),2.);
  // Fine serrations patterned like a wing's separate, overlapping vanes.
  float seam = fract(flow*19.+y*.7);
  float vane = .16+.72*seam;
  float thin = sin(50.*flow+y*3.)*.012+sin(124.*flow)*.004;
  float glint = stroke(y,.025+.025*hot);
  float edge = stroke(y+.136+thin,.009)+stroke(y-.119-thin,.006);
  float facet = (1.-smoothstep(.04,vane,abs(y)))*step(y,0.);
  float ribs = stroke(y+.22*vane+.13,.016)*step(y,-.05);
  float body = bell((y+.033)*7.)*.9 + bell(y*2.5)*.28;
  float end = smoothstep(0.,.26,x)*(1.-smoothstep(.935,1.,x));
  float power = .18+.82*hot;
  power *= (.92+.08*side)*(.48+.52*mainBlade)*end;
  float trailing = 1.-smoothstep(.04,.32+.12*landed,life);
  float ghost = landed*mainBlade*smoothstep(.04,.31,life)*.58;
  power *= trailing + ghost;
  power *= .48+.52*fresnel;
  vec3 radiance =
       vec3(1.,.32,.036)*(body+facet*.72+ribs*.8)*(.56+hot*.95)
      +vec3(1.,.67,.27)*edge
      +vec3(1.,.86,.55)*glint*(2.4+hot*1.6);
  radiance += burst*vec3(.45,1.15,2.4)*glint*min(1.,life*35.)*hot;
  radiance *= power;
` + finish;

// Anamorphic four-point flare fixed to the cutting tip, from windup to exit.
const glintVertex = shared + /* glsl */`
void main(){
  vec3 p = cut(draw(),reach,0.);
  vec4 eye = modelViewMatrix*vec4(p,1.);
  eye.z+=.066;
  float flare = bell((age+.165)*28.)+.6*bell(age*18.);
  k = smoothstep(-.38,-.164,age)*(1.-smoothstep(.044,.108,age));
  v = uv*2.-1.;
  vec2 q = v * (.55 + .49*k + .86*flare) * clamp(-eye.z*.25,.08,1.);
  eye.xy += mat2(.966,-side*.259,side*.259,.966)*q;
  gl_Position=projectionMatrix*eye;
  clearance=gl_Position.w;
}
`;
const glintFragment = shared + /* glsl */`
void main(){
  vec2 a=abs(v);
  float d=length(v);
  float shaft=bell(a.y*155.)*bell(a.x*2.05)+bell(a.x*129.)*bell(a.y*6.3);
  float rays=bell((a.x-a.y)*136.)*bell(d*8.);
  float glint=bell(d*34.)+.62*shaft+.18*rays;
  vec3 radiance=(vec3(5.,4.4,3.35)*glint+
    vec3(1.45,.48,.076)*(bell(d*9.)+.14*bell(d*3.3))) * k;
` + finish;

// Needle-like gold primaries peel off in the direction of the stroke.
// The seed controls launch position, flight time, elevation and roll.
const feathersVertex = shared + /* glsl */`
attribute vec4 mote;
void main(){
  float u = mote.x;
  float r = mote.y;
  float rise = mote.z;
  float tilt = mote.w;
  float delay = mix(-.062,.038,u);
  float life = max(.0,age-delay);
  float flash = smoothstep(delay,delay+.021,age);
  k = flash*(1.-smoothstep(.085,.18+.22*r,life));
  float dt = life*6.;
  vec3 dir = radial(u);
  vec3 tangent = vec3(-dir.z*side,0.,dir.x*side);
  vec3 p=cut(u,reach*(.6+.38*r),.04*tilt);
  p += dt*(tangent*(1.+tilt*.48)+dir*(.18+rise*.2));
  p.y += dt*(rise-.42)-life*life*6.;
  vec3 axis=normalize(tangent+vec3(0.,rise-.4,0.));
  vec3 normal=normalize(cross(axis,dir));
  float a=dt*4.+tilt*9.;
  float w = .012+(.043+.04*burst)*r*r*r;
  float l = (.14+.6*r*r)*(.4+.6*k);
  v=uv*2.-1.;
  p += axis*(v.x*l)+v.y*w*(normal*cos(a)+dir*sin(a));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  clearance=gl_Position.w;
}
`;
const feathersFragment = shared + /* glsl */`
void main(){
  float a = max(0.,1.-abs(v.x)-abs(v.y));
  vec3 radiance = mix(vec3(1.3,.32,.06),vec3(5.,3.1,1.4),a) * a*k;
` + finish;

// The serrated edge is made of gilded quills. Landing both blows ejects
// the quills into two flocks. No quills over the centre of the fan.
const wingVertex = shared + /* glsl */`
attribute vec3 pluma;
varying float reflection;
void main(){
  float u=pluma.x;
  float strength=pluma.y;
  float j=pluma.z;
  float t=max(0.,age);
  float open=smoothstep(u-.015,u+.06,draw());
  float flip=burst*smoothstep(.014,.265,t);
  float dissolve=smoothstep(.063,.19+.055*landed+.13*burst,t);
  float stretch=(.58+strength*.65)*open*(1.-dissolve*.5);
  vec3 outward=radial(u);
  vec3 tangent=vec3(-outward.z*side,0.,outward.x*side);
  vec3 up=vec3(0.,1.,0.);
  vec3 p=cut(u,reach,0.);
  float turn=flip*(j-.24)*6.;
  float lift=sin(turn);
  float fall=1.-cos(turn);
  p += (.18*t+flip*(.92+2.*j))*outward;
  p += (j-.5)*flip*tangent;
  p.y += .64*t + flip*(.63+1.6*strength)-4.*t*t;
  float s=uv.x;
  float y=uv.y*2.-1.;
  float contour=pow(max(0.,sin(pi*pow(s,.73))),.7);
  vec3 extension=-.53*tangent - outward*(1.-fall);
  extension += up*(lift-.42-.22*sin(pi*s));
  vec3 axis=normalize(extension);
  vec3 across=normalize(cross(axis,up));
  float roll=flip*(.22+j)*11.+u*2.1-.67;
  vec3 width=cos(roll)*across+sin(roll)*cross(axis,across);
  p += stretch*(extension*s + width*contour*.16*y);
  reflection=.5+.5*cos(roll*3.+age*18.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  clearance=gl_Position.w;
  v=vec2(s,y);
  k=open*(1.-dissolve);
}
`;
const wingFragment = shared + /* glsl */`
varying float reflection;
void main(){
  float spine=bell(v.y*13.);
  float vein=bell((abs(v.y)-.84)*10.);
  float notch=step(v.y,.04);
  float polish=.2+.8*reflection;
  vec3 gold=vec3(1.,.4,.052);
  vec3 pearl=vec3(2.3,1.71,.82);
  vec3 radiance=polish*gold*(.17+.31*notch);
  radiance+=pearl*(spine*.4+vein)*(.48+polish);
  radiance*=k*(.35+v.x);
` + finish;

function strips(T, columns, rows, name, stride, data) {
  const sheet = new T.PlaneGeometry(1, 1, columns, rows);
  const g = new T.InstancedBufferGeometry();
  g.setIndex(sheet.index);
  g.setAttribute('position',sheet.attributes.position);
  g.setAttribute('uv',sheet.attributes.uv);
  g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(data),stride));
  g.instanceCount=data.length/stride;
  return g;
}

export function make(T, group) {
  const bands = strips(T,112,2,'band',3,[
    1,1,0, .92,.32,.065, .77,.19,-.19, .57,.29,-.24, .38,.14,-.54,
  ]);
  const card = new T.PlaneGeometry();
  const seeds=[];
  for (let n=1; n<=76; n++) {
    seeds.push((n*.61803)%1, (n*.42912)%1, (n*.74312)%1, (n*.31221)%1);
  }
  const sparks = strips(T,1,1,'mote',4,seeds);
  const feathers=[];
  for (let n=0; n<10; n++) {
    const u=.116+.033*n;
    const strength=.1+.9*Math.sin(n*Math.PI/10);
    feathers.push(u,strength,(n*.61)%1,1-u,strength,(n*.47+.25)%1);
  }
  const quills = strips(T,10,2,'pluma',3,feathers);
  const blades = [1,-1].map(side => {
    const root = new T.Group();
    group.add(root);
    const units = {
      side:{value:side}, age:{value:-.3}, reach:{value:8},
      span:{value:Math.PI*5/6}, fade:{value:1},
      source:{value:new T.Vector3()}, landed:{value:0}, burst:{value:0}
    };
    function mesh(geometry,vertexShader,fragmentShader) {
      const material = new T.ShaderMaterial({
        uniforms:units,vertexShader,fragmentShader,
        transparent:true,depthWrite:false,blending:T.AdditiveBlending,
        side:T.DoubleSide,forceSinglePass:true
      });
      const m = new T.Mesh(geometry,material);
      m.frustumCulled=false;
      m.renderOrder=9;
      root.add(m);
      return m;
    }
    const arc=mesh(bands,arcVertex,arcFragment);
    const star=mesh(card,glintVertex,glintFragment);
    const flecks=mesh(sparks,feathersVertex,feathersFragment);
    const vanes=mesh(quills,wingVertex,wingFragment);
    return {root,units,arc,star,flecks,vanes};
  });

  return function update(f) {
    for (let i=0; i<2; ++i) {
      const {root,units,arc,star,flecks,vanes}=blades[i];
      const zone=f.strikes[i] ?? f.zones[i-f.strikes.length];
      const hit=f.move.hits[i];
      const age=f.t-hit.at;
      const life=Math.min(i===0 ? .51 : .36,f.move.duration-hit.at);
      const victory=f.state.mode==='victory';
      root.visible=age>=-.38 && age<life && (!victory || !!f.strikes[i]);
      if (!root.visible) continue;
      root.position.set(zone?.x ?? 0,0,zone?.z ?? 0);
      root.rotation.y=zone?.yaw ?? 0;
      units.age.value=age;
      units.reach.value=hit.range;
      units.span.value=hit.angle;
      if (age<=0) {
        const tip=f.rig?.splitTips?.[i];
        const source=units.source.value;
        if (tip) root.worldToLocal(tip.getWorldPosition(source));
        else source.set(i===0 ? -2 : 2,i===0 ? 2.8 : 1.4,-.45);
      }
      const landed=f.results?.[i]==='hit';
      const finalCut=victory && i===f.strikes.length-1;
      const both=i===1 && f.results?.[0]==='hit';
      const rollCatch=i===1 && f.results?.[0]==='roll';
      units.landed.value=landed ? 1 : 0;
      // A shorter quill spray marks a caught roll. A double hit or kill
      // shears off the whole wing, even when the first cut ended the duel.
      units.burst.value=landed ? (finalCut || both ? 1 : rollCatch ? .57 : 0) : 0;
      units.fade.value=Math.min(1,(life-age)/.14);
      arc.visible=age>-.15;
      star.visible=age<.108;
      flecks.visible=age>-.062 && age<.42;
      vanes.visible=age>-.1 && age<.245+.13*units.burst.value;
    }
  };
}
