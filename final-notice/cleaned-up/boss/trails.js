import * as T from 'three';

// One camera-facing ribbon mesh, six nib trails and the two jacket vents.
// Samples live on the world-space path so a pivot leaves an arc behind it.
export function contrails(scene,rig) {
  const points = [...rig.wingtips,...rig.tailtips];
  const count = 36;
  const geo = new T.BufferGeometry();
  const index = [], stripCoords = [];
  const attribute = n => new T.BufferAttribute(
    new Float32Array(n*2*points.length*count), n
  ).setUsage(T.DynamicDrawUsage);
  const positions=attribute(3), tangents=attribute(3), light=attribute(2);
  const traces = points.map((node,k)=>{
    const tail=k>=rig.wingtips.length;
    for(let j=0;j<count;j++){
      const a=(k*count+j)*2;
      if(j>0) index.push(a-2,a-1,a,a-1,a+1,a);
      stripCoords.push(-1,+tail,1,+tail);
    }
    return {node,tail,samples:new Float32Array(5*count),n:0};
  });
  geo.setIndex(index);
  geo.setAttribute('position',positions);
  geo.setAttribute('tangentDir',tangents);
  geo.setAttribute('trailLight',light);
  geo.setAttribute('strip',new T.Float32BufferAttribute(stripCoords,2));

  const mat = new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 tangentDir;
      attribute vec2 trailLight,strip;
      varying vec4 paint;
      void main() {
        vec3 view=(viewMatrix*vec4(position,1.)).xyz;
        vec3 axis=cross(view,(viewMatrix*vec4(tangentDir,0.)).xyz);
        axis/=max(.00001,length(axis));
        float r=mix(.031,.098,strip.y);
        float size=r*(.55+.45*trailLight.x)*(.3+.7*trailLight.y);
        view+=axis*strip.x*size;
        gl_Position=projectionMatrix*vec4(view,1.);
        paint=vec4(strip,trailLight);
      }`,
    fragmentShader:`
      varying vec4 paint;
      void main(){
        float d=abs(paint.x);
        float shade=1.-smoothstep(.1,1.,d);
        float line=1.-smoothstep(.06,.36,d);
        float rule=(1.-smoothstep(.013,.14,abs(d-.55)))*paint.y;
        vec3 nib=vec3(.86,.40,.07)*shade+vec3(2.35,1.4,.63)*line;
        vec3 flame=vec3(.96,.26,.032)*shade+vec3(3.7,2.7,1.25)*(line+.34*rule);
        gl_FragColor=vec4(mix(nib,flame,paint.y),paint.z*paint.w*paint.w);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Contrails';
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.renderOrder=1;
  scene.add(mesh);

  function update(state) {
    if (state.mode!=='fight' || state.phase!==2) {
      for(const path of traces) path.n=0;
      mesh.visible=false;
      return;
    }
    const b=state.boss, time=state.time;
    const gain=state.reduceFX ? .47 : 1;
    const glide=b.glide??Math.min(1,Math.hypot(b.vx,b.vz)/5.35);
    let vertex=0;
    let visible=false;
    for(const trace of traces) {
      const {tail,node,samples:h}=trace;
      const lifetime=tail?.315:.22;
      const m=node.matrixWorld.elements;
      const dt=time-h[3];
      if(dt>lifetime || dt<0) trace.n=0;
      if(!trace.n || dt>.009) {
        const dx=m[12]-h[0],dy=m[13]-h[1],dz=m[14]-h[2];
        const speed=trace.n ? Math.min(1,Math.hypot(dx,dy,dz)/(dt*8)) : 0;
        const thrust=tail ? .76*glide+.24*speed : .36*glide+.23*speed;
        const motion=Math.max(0,thrust-.07);
        h.copyWithin(5,0);
        h[0]=m[12]; h[1]=m[13]; h[2]=m[14]; h[3]=time; h[4]=motion*gain;
        trace.n=Math.min(count,trace.n+1);
      }
      // Collapse unused vertices to the last recorded point.
      for(let j=0;j<count;j++){
        const a=Math.min(j,trace.n-1)*5;
        const older=Math.min(a+5,(trace.n-1)*5), newer=Math.max(0,a-5);
        const dx=h[newer]-h[older],dy=h[newer+1]-h[older+1],dz=h[newer+2]-h[older+2];
        const life=Math.max(0,1-(time-h[a+3])/lifetime);
        const glow=j<trace.n ? h[a+4] : 0;
        if (life*glow>.008) visible=true;
        for(let k=0;k<2;k++,vertex++) {
          positions.setXYZ(vertex,h[a],h[a+1],h[a+2]);
          tangents.setXYZ(vertex,dx,dy,dz);
          light.setXY(vertex,glow,life);
        }
      }
    }
    mesh.visible=visible;
    if(visible) positions.needsUpdate=tangents.needsUpdate=light.needsUpdate=true;
  }
  return {update,dispose(){mesh.removeFromParent();geo.dispose();mat.dispose();}};
}
