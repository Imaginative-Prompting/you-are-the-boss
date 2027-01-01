// The case pays a small dividend on a successful block. A broken clasp
// scatters the entire emergency fund. The tokens never affect collision.
import * as T from 'three';
import {emblemContours} from '../arena/emblem.js';

function token() {
  const positions=[], colors=[];
  function tri(a,b,c,color) {
    positions.push(...a,...b,...c);
    for(let n=0;n<3;n++) colors.push(...color);
  }
  function quad(a,b,c,d,col) {
    tri(a,b,c,col);
    tri(a,c,d,col);
  }
  const gold=[1.7,.79,.14], rim=[2.3,1.55,.56], navy=[.09,.036,.008];
  const point=(i,r,z)=>[Math.cos(i*Math.PI/9)*r,Math.sin(i*Math.PI/9)*r,z];
  for(let i=0;i<18;i++) {
    const j=i+1;
    quad(point(i,.1,-.009),point(j,.1,-.009),point(j,.1,.009),point(i,.1,.009),i%2?gold:rim);
    for(const sign of [1,-1]) {
      const l=sign===1?i:j, h=sign===1?j:i;
      const a=point(l,.085,.015*sign), b=point(h,.085,.015*sign);
      quad(point(l,.1,.009*sign),point(h,.1,.009*sign),b,a,rim);
      tri([0,0,.015*sign],a,b,gold);
    }
  }
  for(const sign of [1,-1]) for(const crest of emblemContours) {
    const corners=crest.map(([x,y])=>[(x-50)*.00138,(30-y)*.00138,.0155*sign]);
    quad(...corners,navy);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}

export function build(r) {
  const mesh=new T.InstancedMesh(token(),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.26,metalness:.39,side:T.DoubleSide
  }),8);
  mesh.name='Emergency reserve';
  mesh.frustumCulled=false;
  mesh.visible=false;
  r.effects.add(mesh);
  r.dividends={mesh,born:-10,armed:false,paid:false,source:new T.Vector3(),
    tip:new T.Vector3(),temp:new T.Object3D()};
}

export function animate(r,p,f) {
  const bank=r.dividends;
  const {enemy:e,time}=f;
  const {mesh,source,temp}=bank;
  if(f.fresh || f.state.mode!=='fight') {
    bank.armed=bank.paid=mesh.visible=false;
    bank.born=-10;
    return;
  }
  const broken=bank.armed && e.pullTimer>0;
  if(broken || (e.riposte && !bank.paid)) {
    mesh.count=broken?8:3;
    bank.born=time;
    bank.yaw=e.yaw;
    r.grip.getWorldPosition(source);
    (r.tip||r.grip).getWorldPosition(bank.tip);
    source.lerp(bank.tip,.61);
    source.y=Math.max(.78,source.y);
  }
  bank.armed=e.parry;
  bank.paid=e.riposte;
  const t=time-bank.born;
  mesh.visible=t>=0 && t<1.05;
  if(!mesh.visible) return;
  for(let i=0;i<mesh.count;i++) {
    const a=bank.yaw+i*2.4+.48;
    const speed=1.3+(i%4)*.38;
    const rise=2.2+((i*3)%7)*.34;
    const contact=(rise+Math.sqrt(rise*rise+31*(source.y-.1)))/15.5;
    const bounce=t-contact;
    const distance=speed*(t-.58*Math.max(0,bounce));
    const height=bounce<0?source.y+rise*t-7.75*t*t:
      .1+Math.max(0,bounce*(1.55-7.75*bounce));
    temp.position.set(source.x+Math.cos(a)*distance,height,source.z+Math.sin(a)*distance);
    r.effects.worldToLocal(temp.position);
    temp.rotation.set(t*(11+i),a-r.root.rotation.y,t*(8-i),'YXZ');
    temp.scale.setScalar(Math.min(1,.4+t*8,(1.05-t)*5));
    temp.updateMatrix();
    mesh.setMatrixAt(i,temp.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;
}
