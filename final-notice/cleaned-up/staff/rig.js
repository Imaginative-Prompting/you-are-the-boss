import * as THREE from 'three';

const materials = new Map();
export function mat(hex, metalness=0, roughness=.55, emissive=0) {
  const key = [hex,metalness,roughness,emissive].join(',');
  if (!materials.has(key)) {
    materials.set(key,new THREE.MeshStandardMaterial({color:hex,metalness,roughness,emissive}));
  }
  return materials.get(key);
}

// The hip pivot sits at the top of the trousers. The whole-body pivot
// permits a roll independently of pelvic tilt or a planted forward step.
export function rig(p={}) {
  const r = {bones:[], rest:[], profile:p};
  function bone(name,parent,x=0,y=0,z=0) {
    const o = r[name] = new THREE.Group();
    o.name = name;
    o.position.set(x,y,z);
    if (parent) r[parent].add(o);
    r.bones.push(o);
    r.rest.push(o.position.clone());
  }
  bone('root');
  bone('body','root',0,1);
  bone('hips','body');
  bone('chest','body',0,.11);
  bone('neck','chest',0,.46);
  bone('head','neck',0,.062);
  for (const s of ['R','L']) {
    const sign = s === 'R' ? 1 : -1;
    bone('thigh'+s,'hips',.115*sign);
    bone('shin'+s,'thigh'+s,0,-.445);
    bone('foot'+s,'shin'+s,0,-.45);
    bone('arm'+s,'chest',.255*sign,.355);
    bone('fore'+s,'arm'+s,0,-.315);
    bone('hand'+s,'fore'+s,0,-.295);
  }
  bone('grip','handR',0,-.092);
  bone('effects','root');
  r.root.scale.set(p.width||1,p.height||1,p.height||1);
  return r;
}

export function reset(r) {
  for (let i=0;i<r.bones.length;i++) {
    const bone = r.bones[i];
    bone.position.copy(r.rest[i]);
    bone.rotation.set(0,0,0,'XYZ');
    bone.scale.setScalar(1);
  }
  r.root.scale.set(r.profile.width||1,r.profile.height||1,r.profile.height||1);
}

// Pack all static meshes on one joint into a single indexed, vertex-colored
// surface per finish. Never touch source geometry, which can be shared by
// multiple people. The flat color remains available for authored AO/gradients.
const baked = new Map();
function finish(m) {
  const key = [m.side,m.metalness,m.roughness,m.emissive.getHex(),m.emissiveIntensity,m.flatShading,m.userData.noRim].join('|');
  if (!baked.has(key)) {
    const bm = m.clone();
    bm.color.set(0xffffff);
    bm.vertexColors = true;
    baked.set(key,bm);
  }
  return baked.get(key);
}
function bake(parent, parts, material) {
  let count=0, indices=0;
  for (const {geometry:g} of parts) {
    count += g.attributes.position.count;
    indices += g.index?.count ?? g.attributes.position.count;
  }
  const position=new Float32Array(count*3), normal=new Float32Array(count*3), color=new Float32Array(count*3);
  const index = count>65535 ? new Uint32Array(indices) : new Uint16Array(indices);
  const inverse = parent.matrixWorld.clone().invert();
  const T=new THREE.Matrix4(), N=new THREE.Matrix3(), v=new THREE.Vector3();
  let vi=0, ii=0;
  for (const part of parts) {
    T.multiplyMatrices(inverse,part.matrixWorld);
    N.getNormalMatrix(T);
    const g=part.geometry, a=g.attributes, c=part.material.color;
    if (!a.normal) g.computeVertexNormals();
    const count=a.position.count;
    for (let i=0;i<count;i++) {
      const j = (vi+i)*3;
      v.fromBufferAttribute(a.position,i).applyMatrix4(T).toArray(position,j);
      v.fromBufferAttribute(a.normal,i).applyNormalMatrix(N).toArray(normal,j);
      color[j] = c.r*(a.color ? a.color.getX(i) : 1);
      color[j+1] = c.g*(a.color ? a.color.getY(i) : 1);
      color[j+2] = c.b*(a.color ? a.color.getZ(i) : 1);
    }
    const ib=g.index?.array, n=ib ? ib.length : count;
    const reverse=T.determinant()<0;
    for (let i=0;i<n;i+=3) {
      index[ii++]=vi+(ib ? ib[i] : i);
      const j = reverse?i+2:i+1, k=reverse?i+1:i+2;
      index[ii++]=vi+(ib ? ib[j] : j);
      index[ii++]=vi+(ib ? ib[k] : k);
    }
    vi+=count;
    // Preserve any nested pivots while removing a source surface.
    if (part.children.length) {
      for (const child of [...part.children]) part.parent.attach(child);
    }
    part.removeFromParent();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(position,3));
  g.setAttribute('normal',new THREE.BufferAttribute(normal,3));
  g.setAttribute('color',new THREE.BufferAttribute(color,3));
  g.setIndex(new THREE.BufferAttribute(index,1));
  g.computeBoundingSphere();
  const object = new THREE.Mesh(g,material);
  object.name = 'Tailoring · ' + parent.name;
  object.castShadow = true;
  parent.add(object);
}
export function mergeRig(r) {
  r.root.updateMatrixWorld(true);
  const bones = new Set(r.bones);
  for (const parent of bones) {
    if (parent === r.effects || parent === r.grip) continue;
    const finishes = new Map();
    function collect(o) {
      if (o.userData.dynamic || !o.visible || bones.has(o)) return;
      const m = o.material;
      if (o.isMesh && !o.isInstancedMesh && m?.type==='MeshStandardMaterial' &&
          !m.map && !m.normalMap && !m.transparent && !m.alphaMap && !m.polygonOffset &&
          !m.roughnessMap && !m.metalnessMap && !m.emissiveMap && !m.aoMap) {
        const f=finish(m);
        if (!finishes.has(f)) finishes.set(f,[]);
        finishes.get(f).push(o);
      }
      for (const ch of o.children) collect(ch);
    }
    for (const ch of parent.children) collect(ch);
    for (const [m,parts] of finishes) bake(parent,parts,m);
  }
  return r;
}
