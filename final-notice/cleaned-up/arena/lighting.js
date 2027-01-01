import * as THREE from 'three';

import {lightField} from './interior.js';

function contact(ctx) {
  const {scene} = ctx;
  const size = 96;
  const pixels = new Uint8Array(size*size*4);
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const r = ((x+0.5)/size-0.5)**2 + ((y+0.5)/size-0.5)**2;
    pixels[(y*size+x)*4+3] = 255 * (.55*Math.exp(-r*22)+.45*Math.exp(-r*75));
  }
  const map = new THREE.DataTexture(pixels,size,size);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const plane = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  function make(name) {
    const material = new THREE.MeshBasicMaterial({
      map, transparent:true, depthWrite:false, toneMapped:false, fog:false,
      polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2
    });
    const mesh = new THREE.Mesh(plane,material);
    mesh.name = name;
    mesh.renderOrder = -30;
    scene.add(mesh);
    return mesh;
  }
  const boss = make('Chair contact'), enemy = make('Challenger contact');
  return {
    update(state, phase) {
      const active = state.mode === 'pause' ? state.previousMode : state.mode;
      const b = state.boss, e = state.enemy;
      const chair = ctx.bossRoot, challenger = ctx.staffRig?.root;
      const exit = active === 'victory' && state.modeTime >= 1.4;
      const seated = active === 'defeat' && state.modeTime >= 1.4 ||
                     active === 'win' && state.modeTime >= 2.6;
      if (seated) phase = 0;
      boss.visible = !!b && !exit && chair?.visible !== false;
      if (b) {
        const at = chair?.position ?? b;
        boss.position.set(at.x,.011,at.z);
        boss.scale.set(3.9+phase*3,1,3.6+phase*2.5);
        boss.material.opacity = .94-phase*.25;
      }
      enemy.visible = !!e && !seated && !exit && ctx.staffRoot?.visible !== false &&
                      !['intro','menu','win'].includes(active);
      if (enemy.visible) {
        const at = challenger?.position ?? e;
        enemy.position.set(at.x,.011,at.z);
        const fall = e.action === 'dead' ? 1 : 0;
        enemy.scale.set(2.2+fall,1,2.0+fall);
        enemy.material.opacity = e.action === 'roll' ? .46 : .8;
      }
    },
    dispose() {
      for (const item of [boss,enemy]) { item.removeFromParent(); item.material.dispose(); }
      plane.dispose(); map.dispose();
    }
  };
}

// A single mobile practical. Use a fixed light count to avoid runtime shader
// compilation. Strikes relocate the spill until a hit supplies a precise focus.
function actionLight(ctx) {
  const lamp = new THREE.PointLight(0xffca80,0,10,2);
  lamp.name = 'Strike spill';
  ctx.scene.add(lamp);
  let age = 10, span = .2, peak = 0;
  function ignite(x,y,z,color,intensity,duration) {
    if (!Number.isFinite(x+z)) return;
    lamp.color.set(color);
    lamp.position.set(x,y,z);
    span = duration;
    peak = intensity;
    age = 0;
  }
  const handlers = [
    ctx.on?.('release',({x,z,yaw=0})=>{
      ignite(x-Math.sin(yaw)*1.15,1.65,z-Math.cos(yaw)*1.15,0xffb448,5,.24);
    }),
    ctx.on?.('strike',({x,z,yaw=0,zones,phase,index})=>{
      if(index>0 && age<.06) return;
      const first = zones?.[0];
      const ranged = first && Math.hypot(first.x-x,first.z-z)>3;
      ignite(ranged ? first.x : x-Math.sin(yaw)*1.35,1.1,
             ranged ? first.z : z-Math.cos(yaw)*1.35,0xffb344,phase===2?14:8,.22);
    }),
    ctx.on?.('hit',({target,x,z,lethal})=>{
      ignite(x,1.55,z,target==='boss'?0xff4130:0xffcc69,lethal?32:12,lethal ? .55 : .25);
    }),
    ctx.on?.('duel',()=>{ age = 10; })
  ];
  return {
    update(state,dt) {
      const b = state.boss;
      if (state.mode === 'transform' && b) {
        const u = state.modeTime / (state.modeDuration || 5);
        // Amber practical rises with the subject, peaking as the eclipse starts.
        lamp.position.set(b.x+.6,1.35+u*3.2,b.z-1.3);
        lamp.color.set(0xffbd5d);
        const peak = (u-.51)*13;
        lamp.intensity = 34*Math.exp(-peak*peak)+6*Math.sin(u*Math.PI);
        age = 10;
      } else if (age < span) {
        lamp.intensity = peak*(1-age/span)**2;
        age += dt;
      } else if (state.mode==='fight' && b?.held && b.charge>0) {
        lamp.position.set(b.x-Math.sin(b.yaw),1.65,b.z-Math.cos(b.yaw));
        lamp.color.set(0xffb14e);
        lamp.intensity = b.charge*3.1;
      } else lamp.intensity = 0;
      if (state.reduceFX) lamp.intensity *= .24;
    },
    dispose() {
      for (const stop of handlers) stop?.();
      lamp.removeFromParent();
    }
  };
}

export default function light(ctx) {
  const {scene} = ctx;
  const prior = {fog:scene.fog,environment:scene.environment,environmentIntensity:scene.environmentIntensity};
  let env, disposed = false;
  const ready = lightField().then(texture=>{
    if (disposed) texture.dispose();
    else env = scene.environment = texture;
  });
  scene.environmentIntensity = .8;
  scene.fog = new THREE.Fog(0xffbc89,12,140);
  const sun = new THREE.DirectionalLight(0xffd19c,2.6);
  sun.name = 'Apricot rim';
  sun.position.set(-16,23,-42);
  sun.castShadow = true;
  const shadow = sun.shadow;
  shadow.mapSize.set(2048,2048);
  Object.assign(shadow.camera,{left:-19,right:19,bottom:-18,top:18,near:20,far:82});
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = .023;
  shadow.bias = -.00019;
  shadow.radius = 1.5;
  const bounce = new THREE.HemisphereLight(0xd0e0ff,0xb08891,1.15);
  bounce.name = 'Skylight';
  const fill = new THREE.DirectionalLight(0xc2dbff,.9);
  fill.position.set(8,6,7);
  fill.name = 'Cool fill';
  const colors = [0xffd19c,0xffb963,0xd0e0ff,0x909ad9,0xc2dbff,0xbdc3ff,0xffbc89,0xd38984].map(c=>new THREE.Color(c));
  scene.add(sun,bounce,fill);
  const shadows = contact(ctx), lamp = actionLight(ctx);
  let t = 0;
  return {
    ready,
    update(state,dt) {
      t = THREE.MathUtils.damp(t,state.phase===2?1:0,6.5,dt);
      sun.color.lerpColors(colors[0],colors[1],t);
      sun.intensity = 2.6 + t*.85;
      bounce.color.lerpColors(colors[2],colors[3],t);
      fill.color.lerpColors(colors[4],colors[5],t);
      scene.fog?.color.lerpColors(colors[6],colors[7],t);
      shadows.update(state,t);
      lamp.update(state,dt);
    },
    dispose() {
      shadows.dispose(); lamp.dispose(); sun.shadow.dispose();
      for (const obj of [sun,bounce,fill]) obj.removeFromParent();
      Object.assign(scene,prior);
      disposed = true;
      env?.dispose();
    }
  };
}
