// A rigid-body fall for the employee's prop. Only active during the KO
// close-up. The input pose is sampled directly from the right hand.
import { Matrix4, Quaternion, Vector3 } from 'three';

const release=.36, step=1/180;
const basis=new Matrix4(), inverse=new Quaternion(), spin=new Quaternion();
const normal=new Vector3(0,1,0), offset=new Vector3(), torque=new Vector3();
const axis=new Vector3(), v=new Vector3(), contact=new Vector3(), tangent=new Vector3();

// Contact candidates from the finished model, including rings and moving
// parts. Collapse duplicate triangle corners. Work in the employee's
// coordinates so that the actor's scale applies to both weapon and body.
function hull(weapon,center) {
  const points=[], seen=new Set();
  const local=new Matrix4().copy(weapon.matrixWorld).invert();
  weapon.traverse(obj=>{
    if (!obj.isMesh) return;
    const pos=obj.geometry.attributes.position;
    basis.multiplyMatrices(local,obj.matrixWorld);
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(basis).sub(center);
      const key=Math.round(v.x*500)+Math.round(v.y*500)*2048+Math.round(v.z*500)*4194304;
      if (seen.has(key)) continue;
      seen.add(key);
      points.push(v.x,v.y,v.z);
    }
  });
  return new Float32Array(points);
}

function launch(r,p) {
  const i=p.id;
  const center=new Vector3(0,i===1?.11:0,-[.49,.96,.69,.54,.72,.5,.45,.51][i]);
  const speed=[5,3,4.2,5.3,2.6,4.2,6,3.2][i];
  const length=r.tip.position.length()+.18;
  const transverse=12/(length*length+.1);
  const d = {
    center,
    position:center.clone().applyMatrix4(basis),
    rotation:new Quaternion().setFromRotationMatrix(basis).normalize(),
    velocity:new Vector3(-.53,.1,1.64),
    angular:new Vector3(-speed,-2.3,-1.8),
    invInertia:new Vector3(transverse,transverse,[44,48,150,63,19,37,70,80][i]),
    time:release, lastSound:-1, impacts:0,
  };
  // Child jaw orientation is held constant while airborne.
  const saved=basis.clone();
  d.points=hull(r.weapon,center);
  basis.copy(saved);
  return d;
}

function applyImpulse(d,dir,speed,max=Infinity) {
  torque.crossVectors(offset,dir);
  axis.copy(torque).applyQuaternion(inverse).multiply(d.invInertia).applyQuaternion(d.rotation);
  const impulse=Math.min(max,speed/(1+torque.dot(axis)));
  d.velocity.addScaledVector(dir,impulse);
  d.angular.addScaledVector(axis,impulse);
  return impulse;
}

function advance(r,d,f) {
  d.time+=step;
  d.velocity.y-=9.81*step;
  d.position.addScaledVector(d.velocity,step);
  const omega=d.angular.length();
  if (omega>1e-6) {
    spin.setFromAxisAngle(axis.copy(d.angular).multiplyScalar(1/omega),omega*step);
    d.rotation.premultiply(spin).normalize();
  }
  inverse.copy(d.rotation).invert();
  axis.copy(normal).applyQuaternion(inverse);
  let lowest=d.position.y-.006, index=-1;
  const xyz=d.points;
  for(let i=0;i<xyz.length;i+=3) {
    const y=xyz[i]*axis.x+xyz[i+1]*axis.y+xyz[i+2]*axis.z+d.position.y-.006;
    if (y<lowest) { lowest=y; index=i; }
  }
  if (index<0 || lowest>=0) return;
  offset.fromArray(xyz,index).applyQuaternion(d.rotation);
  d.position.y-=lowest;
  contact.crossVectors(d.angular,offset).add(d.velocity);
  if(contact.y>=0) return;
  const closing=-contact.y;
  const j=applyImpulse(d,normal,closing*(closing>.55 ? 1.24 : 1));
  tangent.crossVectors(d.angular,offset).add(d.velocity);
  tangent.y=0;
  const speed=tangent.length();
  if (speed>.0001) applyImpulse(d,tangent.multiplyScalar(-1/speed),speed,j*.52);
  d.angular.multiplyScalar(.954);
  if (closing>1 && d.time-d.lastSound>.103 && d.impacts<2) {
    d.impacts++;
    d.lastSound=d.time;
    v.copy(d.position).add(offset).applyMatrix4(r.root.matrixWorld);
    f.ctx.emit?.('weaponDrop',{index:f.state.index,x:v.x,z:v.z,force:Math.min(1,closing*.17)});
  }
}

export function drop(r,p,f) {
  const clock=f.state?.modeTime??f.t;
  const kit=r.armament;
  if (f.action!=='dead' || clock<release || f.fresh) {
    if(kit.drop) {
      kit.drop=null;
      r.weapon.position.set(0,0,0);
      r.weapon.quaternion.identity();
    }
    return;
  }
  r.grip.updateWorldMatrix(true,true);
  basis.copy(r.root.matrixWorld).invert().multiply(r.grip.matrixWorld);
  const d=kit.drop??=launch(r,p);
  const target=Math.min(1.42,clock);
  while (d.time+step*.5<target) advance(r,d,f);

  // Counter-transform the animated arm to keep the weapon in its existing
  // scene subtree. A skipped cut can immediately reset its transform.
  basis.invert();
  r.weapon.position.copy(d.position)
    .sub(v.copy(d.center).applyQuaternion(d.rotation)).applyMatrix4(basis);
  r.weapon.quaternion.setFromRotationMatrix(basis).multiply(d.rotation);
  if (d.impacts) kit.light.color.multiplyScalar(.13);
}
