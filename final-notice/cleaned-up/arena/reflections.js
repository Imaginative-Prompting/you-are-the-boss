import * as T from 'three';

// The wall probe cannot contain the actors. Reflect their animated skeletons
// into a small separate image. Each bone drives one or more tinted ellipsoids,
// all packed into a single instanced draw even for the six-wing form.
const INK = 0x15172d, BRASS = 0xd59948, PLUM = 0x60264d;
const IVORY = 0xf5eee5, GOLD = 0xffca56;
const axis = new T.Vector3(0,1,0);

function forms() {
  const pieces = [];
  function oval(node,tint,x,y,z,w,h,d,q = new T.Quaternion()) {
    if (!node) return;
    const local = new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d));
    pieces.push({node,local,color:new T.Color(tint),cloth:tint===PLUM});
  }
  function strut(node,tint,a,b,r) {
    const line = new T.Vector3().subVectors(b,a);
    const h = line.length()*.55;
    const turn = new T.Quaternion().setFromUnitVectors(axis,line.normalize());
    oval(node,tint,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,h,r,turn);
  }
  function joint(node,target,tint,r) {
    if (!node || !target) return;
    strut(node,tint,new T.Vector3(),target.position,r);
  }
  return {pieces,oval,strut,joint};
}

function executive(r) {
  const {pieces,oval,strut,joint} = forms();
  oval(r.base,BRASS,0,.24,0,.077,.23,.077);
  for (const caster of r.casters||[]) {
    oval(caster,INK,0,.045,0,.05,.05,.055);
    const {x,z} = caster.position;
    strut(r.base,BRASS,new T.Vector3(0,.15,0),new T.Vector3(x,.092,z),.027);
  }
  oval(r.seat,INK,0,-.026,0,.37,.095,.36);
  oval(r.seat,BRASS,0,-.106,0,.295,.028,.32);
  oval(r.seat,INK,0,.36,.31,.33,.492,.115);
  oval(r.seat,BRASS,0,.412,.422,.16,.117,.022);
  oval(r.chest,PLUM,0,.27,0,.25,.38,.18);
  oval(r.head,0xbd7756,0,.091,-.01,.111,.153,.112);
  oval(r.head,IVORY,0,.206,.003,.141,.104,.151);
  oval(r.head,GOLD,0,.103,-.103,.111,.037,.039);
  for (const side of ['l','r']) {
    const sign = side==='l'?1:-1;
    oval(r.seat,BRASS,sign*.26,.38,.32,.033,.41,.03);
    oval(r.seat,BRASS,sign*.329,.19,-.047,.035,.03,.25);
    joint(r[side+'Shoulder'],r[side+'Elbow'],PLUM,.081);
    joint(r[side+'Elbow'],r[side+'Hand'],PLUM,.076);
    oval(r[side+'Hand'],0xbd7756,0,0,0,.056,.068,.081);
    joint(r[side+'Thigh'],r[side+'Knee'],PLUM,.107);
    joint(r[side+'Knee'],r[side+'Ankle'],PLUM,.083);
    oval(r[side+'Ankle'],INK,0,-.047,-.063,.073,.063,.15);
  }
  return pieces;
}

function machine(r) {
  const {pieces,oval,strut} = forms();
  const root = r.torso;
  if (!root) return pieces;
  oval(root,0xb07d42,0,.012,0,.66,.76,.47);
  oval(root,GOLD,0,.02,-.49,.32,.36,.075);
  oval(root,IVORY,0,.83,0,.3,.31,.27);
  oval(root,0xc1853a,0,-.83,0,.52,.72,.36);
  root.traverse(o=>{
    if (o.name==='Armature') oval(o,BRASS,0,-.29,0,.22,.48,.19);
    if (o.name==='Cuff') oval(o,GOLD,0,-.4,0,.256,.54,.25);
    if (/vane [123] • iris$/.test(o.name)) {
      oval(o,GOLD,0,0,0,.27,.26,.18);
      const tier = Number(o.name.match(/vane (\d)/)[1])-1;
      const side = o.name[0]==='L'?1:-1;
      for (let k=-1;k<=1;k++) {
        const tilt = (1-tier)*.61+.22*k;
        const radius = k===0?1.73:1.51;
        strut(o,k===1 ? GOLD : 0xf7aa46,new T.Vector3(),
          new T.Vector3(side*radius*Math.cos(tilt),radius*Math.sin(tilt),.06*k),.155);
      }
    }
  });
  return pieces;
}

function colleague(r) {
  const {pieces,oval,joint,strut} = forms();
  const p = r.profile;
  oval(r.chest,p.color,0,.17,0,.25,.288,.162);
  oval(r.hips,p.ink,0,0,0,.2,.185,.14);
  oval(r.head,p.skin,0,.123,0,.118,.16,.119);
  oval(r.head,p.hair,0,.21,.034,.158,.131,.134);
  for (const s of ['L','R']) {
    joint(r['arm'+s],r['fore'+s],p.color,.087);
    joint(r['fore'+s],r['hand'+s],p.skin,.065);
    joint(r['thigh'+s],r['shin'+s],p.ink,.104);
    joint(r['shin'+s],r['foot'+s],p.ink,.082);
    oval(r['foot'+s],INK,0,-.044,-.055,.078,.067,.152);
  }
  if (r.tip) {
    const width = [ .145,.037,.042,.09,.062,.169,.065,.048 ][p.id] || .06;
    strut(r.tip.parent,p.id===7?IVORY:p.color,new T.Vector3(),r.tip.position,width);
  }
  return pieces;
}

const vertex = /*glsl*/`
  varying vec4 film;
  void main() {
    vec4 pos = instanceMatrix*vec4(position,1.);
    float y = max(.001,pos.y);
    vec3 N = normalize(mat3(instanceMatrix)*normal);
    float key = .28+.74*max(0.,dot(N,vec3(-.321,.41,-.852)));
    float rim = pow(1.-abs(dot(normalize(cameraPosition-pos.xyz),N)),2.);
    float visibility = 1./(1.+.34*y);
    film = vec4((instanceColor*key + vec3(.11,.066,.035)*rim)*visibility,visibility);
    pos.y = -y;
    gl_Position = projectionMatrix*viewMatrix*pos;
  }`;

const finish = /*glsl*/`
  // A rougher reflection higher up the body. The premultiplied footprint
  // dims the static panorama where an actor occludes it.
  if (viewEcho.w>0. && distance(viewEcho.xyz,cameraPosition)<.001) {
    vec2 pixel = clipEcho.xy/clipEcho.w*.5+.5;
    vec2 offset = ripple * vec2(.19,.32);
    vec4 echo = textureLod(actorsEcho,pixel+offset,.68+.83*wear);
    float factor = (.74-.36*ray.y)*(1.-.69*metal)*(1.-.73*joint);
    outgoingLight *= 1.-factor*echo.a;
    outgoingLight += echo.rgb * factor * vec3(.26,.265,.29);
  }
`;

export default function reflections(ctx, floor) {
  const {renderer,camera} = ctx;
  const scene = new T.Scene();
  const target = new T.WebGLRenderTarget(448,252,{
    type:T.UnsignedByteType, depthBuffer:true,
    generateMipmaps:true, minFilter:T.LinearMipMapLinearFilter
  });
  target.texture.name = 'Actors in marble';
  const material = new T.ShaderMaterial({
    name:'Reflection silhouettes',
    side:T.BackSide, vertexShader:vertex,
    fragmentShader:'varying vec4 film; void main(){gl_FragColor=film;}'
  });
  const mesh = new T.InstancedMesh(new T.SphereGeometry(1,8,6),material,104);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  const tint = new T.Color(), cloth = new T.Color();
  const matrix = new T.Matrix4();
  const view = new T.Vector4(0,0,0,0);
  const pattern = new WeakMap();
  const floorMat = floor.material;
  const prepare = floorMat.onBeforeCompile;
  floorMat.onBeforeCompile = (shader,r)=>{
    prepare.call(floorMat,shader,r);
    shader.uniforms.actorsEcho = {value:target.texture};
    shader.uniforms.viewEcho = {value:view};
    shader.vertexShader = 'varying vec4 clipEcho;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nclipEcho = gl_Position;');
    shader.fragmentShader = 'uniform sampler2D actorsEcho; uniform vec4 viewEcho; varying vec4 clipEcho;\n'+
      shader.fragmentShader.replace('// REFLECTIONS',finish);
  };

  function append(root,build,rig) {
    if (!root?.visible) return;
    root.updateWorldMatrix(true,true);
    if (!pattern.has(root)) pattern.set(root,build(rig));
    for (const shape of pattern.get(root)) {
      matrix.multiplyMatrices(shape.node.matrixWorld,shape.local);
      mesh.setMatrixAt(mesh.count,matrix);
      mesh.setColorAt(mesh.count++,shape.cloth ? cloth : shape.color);
    }
  }
  return {
    update(state) {
      const b = ctx.bossRig, e = ctx.staffRig;
      mesh.count = 0;
      view.w = 0;
      // Portraits and monitor inserts do not have a floor in the frame.
      if (state.mode === 'menu' || state.mode === 'intro' ||
          (state.mode === 'victory' && state.modeTime >= 1.4) ||
          (state.mode === 'win' && state.modeTime >= 2.6) ||
          (state.mode === 'defeat' && state.modeTime >= 1.4)) return;
      cloth.setHex(state.attireHex ?? PLUM);
      if (b?.root?.visible) {
        append(b.human,executive,b);
        append(b.seraph,machine,b);
      }
      if (ctx.staffRoot?.visible && e) append(e.root,colleague,e);
      if (!mesh.count) return;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      view.set(camera.position.x,camera.position.y,camera.position.z,1);

      const oldTarget = renderer.getRenderTarget();
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(tint);
      try {
        renderer.setRenderTarget(target);
        renderer.setClearColor(0,0);
        renderer.render(scene,camera);
      } finally {
        renderer.setRenderTarget(oldTarget);
        renderer.setClearColor(tint,alpha);
      }
    },
    // The menu and the opening have no floor. Draw one empty silhouette early.
    rehearse() {
      const before = renderer.getRenderTarget();
      mesh.count = 1;
      mesh.setColorAt(0,tint);
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      renderer.setRenderTarget(before);
      mesh.count = 0;
    },
    dispose() {
      mesh.dispose(); mesh.geometry.dispose(); material.dispose(); target.dispose();
    }
  };
}
