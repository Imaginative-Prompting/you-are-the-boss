// On a successful linked attack the corporate seal splits in two. All pieces
// billow in a single camera-facing draw anchored to the actual point of impact.
const vertexShader = /* glsl */ `
attribute vec4 blade;
attribute vec3 finish;
uniform float age;
uniform float slant;
varying vec4 tint;
void main(){
    float t=max(0.,age-blade.z);
    float cut=smoothstep(.044,.35,t);
    float unfold=1.-pow(max(0.,1.-t*8.),3.);
    float vanish=smoothstep(.145+blade.w*.044,.39+blade.w*.075,t);
    vec2 p=position.xy;
    vec2 axis=blade.xy;
    vec2 tangent=vec2(-axis.y,axis.x);
    p*=vec2(.56+.44*unfold,.85+.15*unfold);
    p+=axis*(cut*(.38+.3*blade.w)+.27*vanish);
    p+=tangent*(blade.w-.5)*.33*cut;
    float a=slant*(.28+cut)+.12*(.5-blade.w)*cut;
    p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
    float foil=1.-smoothstep(.006,.051,abs(dot(position.xy,axis)*.096-t+.048));
    vec3 gold=vec3(3.3,1.42,.24);
    vec3 silver=vec3(2.8,3.4,4.36);
    vec3 brass=vec3(.32,.086,.023);
    vec3 c=mix(brass,mix(gold,silver,finish.y),finish.x);
    tint=vec4(c+vec3(1.5,1.02,.38)*foil,
        smoothstep(-.036,.029,age-blade.z)*(1.-vanish)*finish.z);
    vec4 at=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);
    at.xy+=p*(.93+.15*cut);
    at.z+=position.z+.16+sin(t*11.+blade.w*3.)*cut*.3;
    gl_Position=projectionMatrix*at;
}
`;
const fragmentShader = /* glsl */ `
varying vec4 tint;
void main(){
    gl_FragColor=tint;
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`;

function seal(T) {
  const xyz=[], blade=[], finish=[];
  function shard(x0,y0,x1,y1,r0,r1,delay,glaze,lit,silver=0,opacity=1) {
    const len=Math.hypot(x1-x0,y1-y0);
    const ux=(y1-y0)/len, uy=(x0-x1)/len;
    const nx=(x1+x0), ny=(y1+y0), unit=Math.hypot(nx,ny);
    const points=[
      [x0-ux*r0,y0-uy*r0],[x0+ux*r0,y0+uy*r0],
      [x1-ux*r1,y1-uy*r1],[x1+ux*r1,y1+uy*r1]
    ];
    for(const i of [0,1,2,1,3,2]) {
      xyz.push(...points[i],.015*delay);
      blade.push(nx/unit,ny/unit,delay,glaze);
      finish.push(lit*(i%2?.83:1),silver,opacity);
    }
  }
  for (const side of [-1,1]) {
    // A broken lozenge with a platinum inner keyline.
    for (const pole of [-1,1]) {
      shard(side*.13,pole*1.24,side*.90,pole*.13,.022,.066,0,.21,.06,0,.84);
      shard(side*.13,pole*1.24,side*.90,pole*.13,.01,.042,0,.21,.79,.15);
      shard(side*.15,pole*1.08,side*.78,pole*.13,.009,.021,.015,.40,.9,1);
      shard(side*.43,pole*1.01,side*.7,pole*.62,.018,.004,.033,.7,.91,.32);
    }
    // Three clipped wings fan off each half of the seal.
    for (let i=0;i<3;i++) {
      const a=.98-.057*i, b=1.88-.235*i, y=.2-.17*i;
      const delay=.015+.018*i;
      shard(side*a,y-.027,side*b,y+.026,.080,.049,delay,.37+i*.19,.018,0,.72);
      shard(side*a,y,side*b,y+.042,.063,.015,delay,.37+i*.19,.95,i===0?.76:.1);
      shard(side*(a+.05),y+.078,side*(b-.18),y+.105,.011,.007,delay,.37+i*.19,.94,.18);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('blade',new T.Float32BufferAttribute(blade,4));
  g.setAttribute('finish',new T.Float32BufferAttribute(finish,3));
  return g;
}

export function makeSeal(ctx) {
  const {THREE:T,scene,state}=ctx;
  const uniforms={age:{value:1},slant:{value:0}};
  const material=new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true
  });
  const mesh=new T.Mesh(seal(T),material);
  mesh.renderOrder=49;
  mesh.name='Linked strike • broken seal';
  mesh.visible=false;
  mesh.frustumCulled=false;
  scene.add(mesh);
  const detach=ctx.on('combo',event=>{
    mesh.position.set(event.x,1.1,event.z);
    mesh.visible=true;
    uniforms.age.value=0;
    uniforms.slant.value=[-.43,.05,.27,-.17][event.combo.to];
  });
  return {
    update(dt) {
      if(!mesh.visible || state.paused)return;
      // The camera crosses the contact plane on the first portrait cut.
      // Retract the seal before the portrait to leave the victim's face clear.
      const portrait=state.mode==='victory';
      uniforms.age.value+=Math.min(.054,dt)*(portrait ? 2.4 : 1);
      if(uniforms.age.value>.54 || (portrait ? state.modeTime>=.14 : state.mode!=='fight'))mesh.visible=false;
    },
    dispose() {
      detach?.();
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  };
}
