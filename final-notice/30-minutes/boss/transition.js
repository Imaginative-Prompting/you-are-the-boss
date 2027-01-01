import * as T from 'three';

// Voss disintegrates from the casters up. The new body prints itself from
// its heart outward. Both surfaces use the same 3D grid for the burn edge.
function link(root, center) {
  const materials = new Set();
  const field = {value:new T.Vector3()};
  root.traverse(mesh => {
    if (!mesh.isMesh) return;
    for (const mat of [].concat(mesh.material)) {
      if (!mat || !(mat.isMeshStandardMaterial || mat.isMeshBasicMaterial) || materials.has(mat)) continue;
      materials.add(mat);
      const before = mat.onBeforeCompile, variant = mat.customProgramCacheKey() + '|voss-upload';
      mat.customProgramCacheKey = () => variant;
      mat.onBeforeCompile = function(shader, renderer) {
        before.call(this,shader,renderer);
        shader.uniforms.vossField = field;
        shader.uniforms.vossCenter = center;
        shader.vertexShader = 'varying vec3 vossCoord;\n' + shader.vertexShader.replace(
          '#include <project_vertex>', `
          vec4 vossLocal = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            vossLocal = instanceMatrix * vossLocal;
          #endif
          vossCoord = (modelMatrix * vossLocal).xyz;
          #include <project_vertex>
        `);
        shader.fragmentShader = 'uniform vec3 vossField, vossCenter;\nvarying vec3 vossCoord;\n' + shader.fragmentShader.replace(
          '#include <opaque_fragment>', `
          if (vossField.x > 0.) {
            vec3 block = floor(vossCoord * vec3(31., 51., 31.));
            vec3 p = fract(block * vec3(.1031,.103,.0973));
            p += dot(p,p.yzx + 33.33);
            float fleck = fract((p.x+p.y)*p.z);
            float plane = vossField.y > 0. ? vossCoord.y * .32 + .10 :
                1. - distance(vossCoord, vossCenter) * .24;
            float edge = plane + fleck * .16 - vossField.x;
            if (edge < 0.) discard;
            float flare = 1. - smoothstep(.0,.116,edge);
            outgoingLight += vec3(5.,2.3,.29)*flare + vec3(1.6,.84,.21)*vossField.z;
          }
          #include <opaque_fragment>
        `);
      };
    }
  });
  return field.value;
}

// Sample the actual geometries in their bind pose. Each scrap follows the
// transition wave off the first silhouette onto a point of the second.
function sample(root, rand) {
  const ranges = [];
  let total = 0;
  root.traverseVisible(o => {
    const pos = o.geometry?.attributes?.position;
    if (!o.isMesh || !pos || o.isInstancedMesh || o.material.transparent) return;
    total += pos.count;
    ranges.push({pos, matrix:o.matrixWorld, limit:total});
  });
  return v => {
    const index = Math.floor(rand()*total);
    const item = ranges.find(obj=>index<obj.limit);
    return item ? v.fromBufferAttribute(item.pos,item.pos.count+index-item.limit).applyMatrix4(item.matrix)
                : v.set(0,2,0);
  };
}

function foil(rig) {
  let seed=271;
  const rand = ()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const from=sample(rig.human,rand), to=sample(rig.seraph,rand);
  const p=new T.Vector3(), q=new T.Vector3();
  const count=1280;
  const geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([
    -.8,-1,0, .8,-1,0, .8,1,0, -.8,1,0
  ],3));
  geo.setIndex([0,1,2,0,2,3]);
  geo.instanceCount=count;
  const begin=[], end=[], noise=[];
  for (let i=0;i<count;i++) {
    from(p);to(q);
    begin.push(p.x,p.y,p.z);
    end.push(q.x,q.y,q.z);
    noise.push(rand(),rand(),rand());
  }
  for (const [k,data] of Object.entries({begin,end,noise})) {
    geo.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(data),3));
  }
  const progress = {value:0};
  const material = new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{progress},
    vertexShader:`
      attribute vec3 begin,end,noise;
      uniform float progress;
      varying vec3 hue;
      varying vec2 corners;
      void main(){
        float t0=.352+.038*max(0.,begin.y)+.017*noise.z;
        float t1=.477+.035*length(end-vec3(0.,2.12,-.5))+.036*noise.y;
        float t=clamp((progress-t0)/max(.035,t1-t0),0.,1.);
        float alpha=smoothstep(0.,.13,t)*(1.-smoothstep(.84,1.,t));
        float spiral=6.283185*(noise.x+t*.58);
        float radius=(.16+1.17*noise.z)*4.*t*(1.-t);
        vec3 place=mix(begin,end,t*t*(3.-2.*t));
        place+=vec3(sin(spiral),.67+noise.y*.75,cos(spiral))*radius;
        vec3 ribbon=normalize(vec3(cos(spiral),.59+noise.x,-sin(spiral)));
        float roll=spiral+noise.y*10.+t*7.;
        vec3 radial=vec3(sin(spiral),0.,cos(spiral));
        vec3 across=cos(roll)*radial+sin(roll)*cross(ribbon,radial);
        float width=.003+.014*noise.y;
        place+=alpha*(position.y*ribbon*width*(1.4+noise.z*3.6)+position.x*across*width);
        vec3 normal=normalize(cross(ribbon,across));
        float sheen=abs(dot(normal,normalize(vec3(-.46,.56,.9))));
        hue=mix(vec3(.33,.08,.023),vec3(2.6,1.21,.26),sheen*sheen);
        hue+=vec3(4.5,3.7,2.1)*pow(sheen,12.);
        corners=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(place,1.);
      }`,
    fragmentShader:`
      varying vec3 hue;
      varying vec2 corners;
      void main(){
        float border=smoothstep(.7,.8,abs(corners.x));
        gl_FragColor=vec4(hue+border*vec3(1.,.57,.19),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh = new T.Mesh(geo,material);
  mesh.name = 'Transferred assets';
  mesh.frustumCulled = false;
  mesh.visible = false;
  rig.root.add(mesh);
  return t=>{
    progress.value=t;
    mesh.visible=t>.34 && t<.68;
  };
}

export function phaseTransition(rig) {
  const center = {value:new T.Vector3()};
  const human = link(rig.human,center);
  const cloud = link(rig.seraph,center);
  const transfer = foil(rig);
  return function transition(progress) {
    const leave = T.MathUtils.smoothstep(progress,.32,.5);
    const enter = T.MathUtils.smoothstep(progress,.45,.62);
    human.set(leave * 1.26,1,leave);
    cloud.set((1-enter)*1.19,-1,1-T.MathUtils.smoothstep(progress,.48,.565));
    if (enter>0 && enter<1) {
      center.value.set(0,2.12,-.5).applyQuaternion(rig.root.quaternion).add(rig.root.position);
    }
    rig.human.visible = leave < 1;
    rig.seraph.visible = enter > 0;
    transfer(progress);
  };
}
