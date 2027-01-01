import * as T from 'three';

// A caster rolls cleanly along its bearing. A hard reversal or yaw change
// scrubs across it, leaving a short pair of tracks in the polished floor.
export function tireMarks(scene,rig) {
  const wheels = rig.casters || [];
  const contacts = wheels.length;
  const size = 64 * contacts;
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,0,0, 1,0,0, -1,1,0, 1,1,0
  ],3));
  geometry.setIndex([0,1,2,1,3,2]);
  const attr = () => new T.InstancedBufferAttribute(new Float32Array(4*size),4)
    .setUsage(T.DynamicDrawUsage);
  const start = attr(), end = attr();
  geometry.setAttribute('trackStart',start);
  geometry.setAttribute('trackEnd',end);
  geometry.instanceCount = 0;
  const now = {value:0};
  const material = new T.ShaderMaterial({
    uniforms:{now, casterBase:{value:rig.base.matrixWorld}}, transparent:true, depthWrite:false, side:T.DoubleSide,
    forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`
      attribute vec4 trackStart, trackEnd;
      uniform float now;
      uniform mat4 casterBase;
      varying vec4 contact;
      void main() {
        vec4 p=mix(trackStart,trackEnd,position.y);
        vec2 travel=trackEnd.xy-trackStart.xy;
        vec2 side=vec2(travel.y,-travel.x)/max(length(travel),.001);
        vec2 xz=p.xy+position.x*side*(.052+.018*p.w);
        if (p.w<0.) {
          vec4 hub=casterBase*vec4(trackStart.x,0.,trackStart.y,1.);
          xz=hub.xz+vec2(.145*position.x,.124*(2.*position.y-1.));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,.006,xz.y,1.);
        contact=vec4(position.x,p.w<0. ? 2.*position.y-1. : now-p.z,p.w,dot(p.xy,vec2(71.4,93.)));
      }`,
    fragmentShader:`
      varying vec4 contact;
      void main(){
        float across=abs(contact.x);
        float age=max(contact.y,0.);
        float heat=contact.z;
        float antialias=max(.12,.48*fwidth(across));
        float band=1.-smoothstep(.19-antialias,.34+antialias,abs(across-.46));
        float fade=1.-smoothstep(.08,.62+heat*.86,age);
        float scratch=band*fade*(.73+.27*sin(contact.w));
        float sparks=smoothstep(.14,.92,heat)*(1.-smoothstep(0.,.34,age));
        vec3 color=mix(vec3(.003,.002,.009),vec3(.85,.34,.078),sparks);
        if (heat<0.) {
          float r=dot(contact.xy,contact.xy);
          gl_FragColor=vec4(0.,0.,0.,.96*exp(-4.4*r));
        } else {
          gl_FragColor=vec4(color,scratch*(.17+heat*.64));
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Caster tracks';
  mesh.frustumCulled=false;
  mesh.visible=false;
  mesh.renderOrder=-20;
  scene.add(mesh);
  const prev=wheels.map(()=>new T.Vector4(0,0,-1,0));
  let cursor=contacts;
  return {
    update(state) {
      mesh.visible=rig.root.visible && rig.human.visible &&
        (state.mode!=='transform' || state.modeTime < state.modeDuration*.34);
      const battle=state.mode==='fight' && state.phase===1;
      if (!mesh.visible || !battle) {
        geometry.instanceCount=cursor=contacts;
        for (const p of prev) p.z=-1;
        if (!mesh.visible) return;
      }
      const t=now.value=state.time;
      geometry.instanceCount=Math.max(contacts,geometry.instanceCount);
      for (let i=0;i<wheels.length;i++) {
        const m=wheels[i].matrixWorld.elements, p=prev[i];
        const x=m[12],z=m[14],dt=t-p.z;
        // The first five slots are tight caster contact shadows, independent
        // of the broad ambient shadow below the seat.
        // The menu portrait can rotate the model after the pose tick. Keep
        // contacts local until draw time while leaving old tracks in world space.
        const hub=wheels[i].position;
        start.setXYZW(i,hub.x,hub.z,0,-1);
        end.setXYZW(i,hub.x,hub.z,0,-1);
        if (!battle) continue;
        const dx=x-p.x,dz=z-p.y,d=Math.hypot(dx,dz);
        if (p.z<0 || dt>.12 || d>1.4 || dt<0) { p.set(x,z,t,0); continue; }
        if (d<.038 || dt<.017) continue;
        const slip=Math.abs(m[0]*dx + m[2]*dz)/(1.6*dt);
        const speed=d/dt;
        const heat=Math.min(1,Math.max(0,(speed-1)*.095)+slip*.235+Math.max(0,speed-4)*.13);
        if (heat>.065 || p.w>.1) {
          start.setXYZW(cursor,p.x,p.y,p.z,p.w);
          end.setXYZW(cursor,x,z,t,heat);
          if (++cursor===size) cursor=contacts;
          geometry.instanceCount=Math.min(geometry.instanceCount+1,size);
        }
        p.set(x,z,t,heat);
      }
      start.needsUpdate=end.needsUpdate=true;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    }
  };
}
