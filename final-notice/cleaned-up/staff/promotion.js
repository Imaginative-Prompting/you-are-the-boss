import * as THREE from 'three';
import {eyewear} from '../boss/face.js';

// The office comes with the same perspective. Split Sterling's actual
// glasses at the bridge and open the two curved rails at the temples.
function inherit(r,p){
  const visor=new THREE.Group();
  visor.name='New management';
  visor.userData.dynamic=true;
  visor.visible=false;
  r.head.add(visor);
  const donor=new THREE.Group();
  const glint=eyewear(donor);
  const glasses=[0,3,5].includes(p.id);
  const [sx,sy,sz]=glasses ? [1.34,1.56,1.33] : [1.25,1.28,1.19];
  const halves=[];
  for(const sign of [-1,1]){
    const side=new THREE.Group();
    side.name=sign===1?'East temple':'West temple';
    for(const original of donor.children){
      const g=original.geometry.clone();
      const a=g.attributes.position, idx=g.index.array, part=[];
      for(let i=0;i<idx.length;i+=3){
        const x=a.getX(idx[i])+a.getX(idx[i+1])+a.getX(idx[i+2]);
        if((x<0?-1:1)===sign) part.push(idx[i],idx[i+1],idx[i+2]);
      }
      g.setIndex(part);
      const mesh=new THREE.Mesh(g,original.material);
      mesh.name='Inherited '+original.name;
      side.add(mesh);
    }
    visor.add(side);
    halves.push(side);
  }
  for(const original of donor.children) original.geometry.dispose();
  const flash=catchLight();
  visor.add(flash);
  const y=.132-.095*sy;
  // At rest the lens clears the original glasses, even on the cheek.
  visor.position.set(0,y,glasses?-.004:0);
  visor.scale.set(sx,sy,sz);
  return {visor,glint,halves,flash};
}

// Narrow four-point kick on the polished bridge. All fade is local to the
// highlight. Exponential bloom comes from the game's ordinary HDR pass.
function catchLight(){
  const coords=[], colors=[];
  const emit=(x,y,intensity)=>{
    coords.push(x,y,0);
    colors.push(intensity*1.85,intensity*1.26,intensity*.67);
  };
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const dx=Math.cos(a),dy=Math.sin(a);
    for(const sign of [-1,1]){
      emit(0,0,6);
      emit(dy*.013*sign,dx*.009*sign,0);
      emit(dx*.122,dy*.052,0);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const m=new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,forceSinglePass:true,
  });
  const gleam=new THREE.Mesh(g,m);
  gleam.name='Access granted';
  gleam.position.set(0,.112,-.144);
  gleam.rotation.z=.07;
  return gleam;
}

export function prepare(r,p){ r.promotion??=inherit(r,p); }

export function animatePromotion(r,p,f){
  const seat=f.action==='seated';
  const t=f.t-1.95;
  if(!seat || t<0){
    if(r.promotion) r.promotion.visor.visible=false;
    return;
  }
  const {visor,glint,halves,flash}=r.promotion??=inherit(r,p);
  visor.visible=true;
  const wind=THREE.MathUtils.smoothstep(t,0,.14);
  const snap=THREE.MathUtils.smoothstep(t,.135,.61);
  const lock=Math.exp(-(((t-.61)/.062)**2));
  const reduced=!!f.state?.reduceFX;
  const kick=reduced?0:lock;
  const arc=1.54*(1-snap);
  for(let i=0;i<2;i++){
    const side=halves[i], sign=i===0?-1:1;
    side.rotation.y=-arc*sign;
    side.position.y=.136*(1-wind);
    side.position.x=sign*(.036*(1-wind)+.002*kick);
    side.scale.set(1,.045+.955*wind,1);
  }
  glint.value=kick*.68;
  const pass=THREE.MathUtils.smoothstep(t,.68,.96);
  flash.visible=!reduced && (kick>.02 || (pass>0 && pass<1));
  if(flash.visible){
    const flare=Math.sin(Math.PI*pass);
    const k=kick+.57*flare;
    const track=pass>0?(pass*2-1)*.093:0;
    flash.scale.set(k,k,1);
    flash.position.set(track,.112,-.144+2.8*track*track);
    flash.material.opacity=Math.min(1,k*2);
  }
}
