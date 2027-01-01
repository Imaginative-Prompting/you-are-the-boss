// Omar's three-key salute. Each hit knocks a loose cap off the keyboard.
// The print is part of the mesh so it can tumble with the cap.
import * as THREE from 'three';

const letters = {
  A:[14,17,17,31,17,17,17],
  C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30],
  E:[31,16,16,30,16,16,31],
  L:[16,16,16,16,16,16,31],
  R:[30,17,17,30,20,18,17],
  T:[31,4,4,4,4,4,4]
};

function key(label) {
  const vertices=[], colors=[];
  function tri(a,b,c,color) {
    vertices.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push(color.r,color.g,color.b);
  }
  function quad(a,b,c,d,color) {
    tri(a,b,c,color);
    tri(a,c,d,color);
  }
  const w=label.length * .043 + .058, h=.129;
  function rim(width,height,z) {
    const u=width-.022, v=height-.022;
    return [[-u,-height,z],[u,-height,z],[width,-v,z],[width,v,z],
      [u,height,z],[-u,height,z],[-width,v,z],[-width,-v,z]];
  }
  const back=rim(w,h,-.086), base=rim(w,h,-.057);
  const top=rim(w-.022,h-.022,.053), face=rim(w-.032,h-.032,.065);
  const ink = new THREE.Color(0x14182a);
  const shell = new THREE.Color(0x46506b);
  const bevel = new THREE.Color(label==='DEL' ? 0xff7881 : 0xe7fff7);
  const enamel = new THREE.Color(label==='DEL' ? 0xff344d : 0x97ffdf);
  const metal = new THREE.Color(0xb9ae96);
  for (let i=0;i<8;i++) {
    const j=(i+1)%8;
    tri(back[j],back[i],[0,0,-.086],ink);
    quad(back[i],back[j],base[j],base[i],metal);
    quad(base[i],base[j],top[j],top[i],shell);
    quad(top[i],top[j],face[j],face[i],bevel);
    tri(face[i],face[j],[0,0,.065],enamel);
  }
  const a=.014;
  for(let n=0;n<label.length;n++) {
    const rows=letters[label[n]];
    for(let i=0;i<rows.length;i++) {
      for(let j=0;j<5;j++) {
        if(!(rows[i] & (16>>j))) continue;
        const x=(n*6+j-(label.length*6-1)*.5)*a, y=(2.5-i)*a, z=.066;
        quad([x,y,z],[x+a,y,z],[x+a,y+a,z],[x,y+a,z],ink);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

export function build(r,p) {
  if(p.id!==3) return;
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.12});
  const caps = {};
  for(const [name,label] of [['Control','CTRL'],['Alt','ALT'],['Delete','DEL']]) {
    const mesh=new THREE.Mesh(key(label),material);
    mesh.visible=false;
    mesh.name=label;
    r.effects.add(mesh);
    caps[name]={mesh, born:-Infinity, source:new THREE.Vector3()};
  }
  r.keys={caps,last:null,tip:new THREE.Vector3()};
}

export function animate(r,p,f) {
  const keys=r.keys;
  if (!keys) return;
  const {enemy:e,state,action,time}=f;
  const attack=action==='attack' && e.strike;
  const cap=attack && keys.caps[attack.name];
  if(f.fresh || state.mode!=='fight') {
    keys.last=null;
    for(const k of Object.values(keys.caps)) {
      k.mesh.visible=false;
      k.born=-Infinity;
    }
    return;
  }
  if(cap && attack!==keys.last && f.t>=e.windup) {
    keys.last=attack;
    cap.born=time;
    r.grip.getWorldPosition(cap.source);
    (r.tip || r.grip).getWorldPosition(keys.tip);
    cap.source.lerp(keys.tip,.68);
    cap.source.y=Math.max(.68,cap.source.y);
    cap.yaw=e.yaw + Math.PI;
    cap.side=attack.name==='Alt'?-1:1;
    cap.lift=attack.name==='Delete'?4.2:3.4;
  }
  for(const k of Object.values(keys.caps)) {
    const t=time-k.born, mesh=k.mesh;
    mesh.visible=t>=0 && t<.72;
    if(!mesh.visible) continue;
    const dx=k.side*1.98*t, dz=.56*t;
    mesh.position.copy(k.source);
    mesh.position.x+=dx*Math.cos(k.yaw)+dz*Math.sin(k.yaw);
    mesh.position.z+=dz*Math.cos(k.yaw)-dx*Math.sin(k.yaw);
    mesh.position.y+=k.lift*t-5.8*t*t;
    if(mesh.position.y<.06) { mesh.visible=false; continue; }
    r.effects.worldToLocal(mesh.position);
    const turn=Math.max(0,t-.18);
    mesh.rotation.set(-.45+turn*9,k.yaw-r.root.rotation.y+k.side*turn*5,
      k.side*(.12+1.6*t),'YXZ');
    mesh.scale.setScalar(Math.min(1,.6+t*7,(.72-t)*5));
  }
}
