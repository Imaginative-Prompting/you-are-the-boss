import * as THREE from 'three';
import {profile} from './profiles.js';
import {rig, reset, mergeRig} from './rig.js';
import * as face from './face.js';
import * as hair from './hair.js';
import * as tops from './tops.js';
import * as bottoms from './bottoms.js';
import * as weapons from './weapons.js';
import * as motion from './motion.js';
import * as actions from './actions.js';
import * as succession from './succession.js';
import * as effects from './effects.js';
import * as silhouette from './silhouette.js';
import {contains} from '../combat/zones.js';

const builders = [face,hair,tops,bottoms,weapons,motion,actions];
const performanceLayers = [face,hair,tops,bottoms,weapons,succession,effects,silhouette];

export function buildActor(index=0,entry) {
  const p=profile(index,entry);
  const r=rig(p);
  r.root.name=p.name;
  for (const layer of builders) layer.build?.(r,p);
  mergeRig(r);
  effects.build(r,p);
  silhouette.build(r,p);
  return r;
}

// A continuous trapezoidal velocity profile threads the elevator gap before
// the character plants both feet exactly at the duel's starting position.
export function entrance(time) {
  const t=THREE.MathUtils.clamp(time-.25,0,1.95);
  const speed=12.45/1.65;
  if (t<.2) return {z:-17.45+speed*t*t/.4,vz:speed*t/.2};
  if (t<1.55) return {z:-17.45+speed*(t-.1),vz:speed};
  const left=1.95-t;
  return {z:-5-speed*left*left/.8,vz:speed*left/.4};
}

// Interruptions can arrive halfway through a roll, heal or lunge. Capture
// that exact posture before solving the next one. Start from the contact
// silhouette, then blend to the new joint targets on the action's clock.
function beginPose(r,action,t,fresh) {
  const last=r.playing;
  r.playing=action;
  if (fresh || !last || action!==last) {
    r.blendDuration=0;
    if (last && !fresh) {
      const duration=action==='dead'?.112 : action==='react'?.14 :
        action==='stun'?(last==='roll'?.080:.052) :
        action==='roll' && r.pressure>.04?.051 : 0;
      if (duration) {
        r.blendDuration=duration;
        const source=r.fromPose ??= r.bones.map(()=>({
          pos:new THREE.Vector3(), rot:new THREE.Quaternion()
        }));
        for (let i=1;i<r.bones.length;i++) {
          source[i].pos.copy(r.bones[i].position);
          source[i].rot.copy(r.bones[i].quaternion);
        }
      }
    }
  }
  if (!r.blendDuration) return 0;
  const u=THREE.MathUtils.smoothstep(t-(action==='dead'?.14:0),0,r.blendDuration);
  if(u===1) r.blendDuration=0;
  return 1-u;
}

// A roll locks simulation facing until the last frame. When it crosses
// the chair, show the turn through the hips instead of teleporting 180°.
// The reticle and all strikes keep the simulation's exact direction.
function heading(r,enemy,mode,action,t,dt,fresh) {
  const target=enemy.yaw;
  if (fresh || !r.playing || mode!=='fight') return target;
  const diff=r.root.rotation.y-target;
  const yaw=Math.atan2(Math.sin(diff),Math.cos(diff));
  const remaining=action==='attack'?Math.max(.001,(enemy.windup||.2)-t-.10):1;
  const limit=dt*Math.max(16,Math.abs(yaw)/remaining);
  return Math.abs(yaw)<=limit?target:target+yaw-Math.sign(yaw)*limit;
}

// A blow that hurts has to arrive. The fight gives a swing a little more reach than the
// weapon has, and the chair may have rolled on since the aim locked. In the last moment
// the figure steps and turns that missing bit toward the chair, then eases back to where
// the fight has it. Picture only: reach, timing and positions of the duel stay untouched.
const weaponReach=[2.05,2.5,2.1,2.4,2.2,2.1,2.15,2.35];
const LEAN_IN=.17;
function closeIn(r,enemy,boss,mode,action,t,dt,fresh) {
  const s=r.arrive ??= {step:0,turn:0,goal:0,x:0,z:0};
  // Never faster than a dash, also when a swing turns into a hit at the last moment.
  const {clamp}=THREE.MathUtils, stride=dt*15, twist=dt*14;
  if (fresh || mode==='enter' || action==='seated') { s.step=s.turn=0; return s; }
  const strike=mode==='fight' && action==='attack' ? enemy.strike : null;
  const eta=strike && !strike.ranged ? (enemy.windup||.3)-t : -1;
  if (eta>0 && eta<LEAN_IN) {
    const lunge=Math.max(0,enemy.lungeLeft||0);
    const x=enemy.x-Math.sin(enemy.yaw)*lunge, z=enemy.z-Math.cos(enemy.yaw)*lunge;
    // Where the chair will be at the contact, not where it is now.
    const bx=boss.x+(boss.vx||0)*eta, bz=boss.z+(boss.vz||0)*eta;
    const dx=bx-x, dz=bz-z, d=Math.hypot(dx,dz);
    // A swing that will miss keeps its distance, so that it also looks like a miss.
    const lands=contains({x,z,yaw:enemy.yaw,range:strike.range,angle:strike.angle,inner:0,shape:'arc'},bx,bz,.42);
    const w=THREE.MathUtils.smoothstep(1-(eta-dt)/LEAN_IN,0,1);
    const off=Math.atan2(-dx,-dz)-enemy.yaw;
    const step=lands ? w*clamp(d-(weaponReach[r.profile.id]??2.1),0,1.2) : 0;
    const turn=lands ? w*Math.atan2(Math.sin(off),Math.cos(off)) : 0;
    const k=lands ? 1 : 1-Math.exp(-dt*30);
    s.goal=step;
    s.step+=clamp((step-s.step)*k,-stride,stride);
    s.turn+=clamp((turn-s.turn)*k,-twist,twist);
    if (d>.01) { s.x=dx/d; s.z=dz/d; }
  } else if (s.step || s.turn) {
    // Hold through the contact (and through the last blow of a lost duel),
    // then give the ground back over the follow-through.
    const hold=mode==='defeat' || (strike && eta>-.05);
    if (hold) {
      if (strike) s.step=Math.min(Math.max(s.step,s.goal),s.step+stride);
    } else {
      const k=Math.exp(-dt*(mode!=='fight' ? 6 : strike ? 7.5 : action==='stun' ? 45 : 13));
      s.step*=k; s.turn*=k;
      if (s.step<.004 && Math.abs(s.turn)<.004) s.step=s.turn=0;
    }
  }
  return s;
}

export function animateActor(r,ctx,dt,fresh=false) {
  const state=ctx.state, p=r.profile;
  const {mode,modeTime:clock,boss,time}=state;
  let enemy=state.enemy;
  let action=enemy.action, t=enemy.actionTime||0, d=enemy.actionDuration||1;
  let y=mode==='fight' && enemy.pullTimer>0 ? .36*Math.sin(Math.PI*enemy.pullTimer/.3) : 0;
  if (mode==='enter') {
    const {z,vz}=entrance(clock);
    enemy={...enemy,x:0,z,vx:0,vz,yaw:Math.PI};
    action=vz>.01?'move':'idle';
    t=clock;
    d=2.2;
  } else if (mode==='victory') {
    action='dead';
    t=clock;
    d=2.6;
    enemy={...enemy,vx:0,vz:0};
  } else if (mode==='defeat') {
    if (clock>=1.4) {
      action='seated';
      t=clock-1.4;
      d=3.6;
      enemy={...enemy,x:0,z:0,yaw:0,vx:0,vz:0};
    } else {
      if (action!=='attack' || t>=d) action='idle';
      enemy={...enemy,vx:0,vz:0};
    }
  } else if (mode==='transform') {
    action='react';
    t=clock;
    d=state.modeDuration||5;
    enemy={...enemy,vx:0,vz:0};
    if (state.phase===2 && Number.isFinite(enemy.phaseFromX) && t<.66*d) {
      // At the flash the simulation resolves a single radial impulse, including
      // a deflection along the glass. Make its displacement visible as a skid.
      const travel=THREE.MathUtils.clamp((t/d-.5)/.16,0,1);
      const oldWeight=(1-travel)**2;
      const dx=enemy.phaseFromX-enemy.x, dz=enemy.phaseFromZ-enemy.z;
      enemy.x+=dx*oldWeight;
      enemy.z+=dz*oldWeight;
      enemy.yaw=Math.atan2(enemy.x-boss.x,enemy.z-boss.z);
      const lift=Math.min(.29,Math.hypot(dx,dz)*.10);
      y=lift*Math.sin(Math.PI*Math.min(1,travel*1.55));
    }
  }

  const arrive=closeIn(r,enemy,boss,mode,action,t,dt,fresh);
  const yaw=heading(r,arrive.turn ? {...enemy,yaw:enemy.yaw+arrive.turn} : enemy,mode,action,t,dt,fresh);
  const sourceWeight=beginPose(r,action,t,fresh);
  reset(r);
  r.root.position.set(enemy.x+arrive.x*arrive.step,y,enemy.z+arrive.z*arrive.step);
  r.root.rotation.y=yaw;
  r.grip.visible=action!=='seated';
  const u=THREE.MathUtils.clamp(t/d,0,1);
  const speed=Math.hypot(enemy.vx||0,enemy.vz||0);
  const f={ctx,state,enemy,boss,dt,time,action,t,d,u,speed,fresh};
  motion.animate(r,p,f);
  actions.animate(r,p,f);
  if (sourceWeight>0) {
    for (let i=1;i<r.bones.length;i++) {
      r.bones[i].position.lerp(r.fromPose[i].pos,sourceWeight);
      r.bones[i].quaternion.slerp(r.fromPose[i].rot,sourceWeight);
    }
  }
  for (const layer of performanceLayers) layer.animate?.(r,p,f);
  return f;
}

export function init(ctx) {
  const container=ctx.staffRoot=new THREE.Group();
  container.name='Last day';
  ctx.scene.add(container);
  const cache=new Map();
  let actor=null, fresh=true;
  let idle=null;
  function cancelWarmup() {
    if (idle===null) return;
    if (globalThis.cancelIdleCallback) globalThis.cancelIdleCallback(idle);
    else clearTimeout(idle);
    idle=null;
  }
  function warmup(index) {
    cancelWarmup();
    const entry=ctx.state.roster?.[index];
    if (!entry || cache.has(entry.id)) return;
    const preload=()=>{
      idle=null;
      if (!cache.has(entry.id) && ctx.state.mode!=='fight') {
        cache.set(entry.id,buildActor(index,entry));
      }
    };
    idle=globalThis.requestIdleCallback ?
      globalThis.requestIdleCallback(preload,{timeout:600}) : setTimeout(preload,110);
  }
  const unsubscribe=ctx.on('duel',({index})=>{
    fresh=true;
    warmup(ctx.state.mode==='enter'?index+1:index);
  });
  warmup(0);
  function update(dt) {
    const state=ctx.state;
    if (state.mode==='pause') return;
    container.visible=!!state.enemy && !['menu','intro','win'].includes(state.mode)
      && !(state.mode==='victory' && state.modeTime>=1.4);
    if (!container.visible) return;
    const index=state.index, entry=state.roster[index], id=entry.id;
    if (fresh || actor?.profile.id!==id) {
      if (actor) container.remove(actor.root);
      if (!cache.has(id)) cache.set(id,buildActor(index,entry));
      actor=ctx.staffRig=cache.get(id);
      actor.motion=null;
      container.add(actor.root);
    }
    // Preserve the last contact pose during the director's shared hit-stop.
    if (!fresh && state.modeTime<.14 && (state.mode==='victory'||state.mode==='defeat')) return;
    animateActor(actor,ctx,dt,fresh);
    fresh=false;
  }
  // Everybody on the call is dressed and drawn once behind the loading
  // screen. Otherwise each of them costs a hitch in their own entrance.
  function rehearse(index) {
    const entry=ctx.state.roster?.[index];
    if (!entry) return false;
    cancelWarmup();
    if (!cache.has(entry.id)) cache.set(entry.id,buildActor(index,entry));
    const one=cache.get(entry.id);
    if (!index) succession.prepare(one,one.profile);
    container.add(one.root);
    return true;
  }
  function rehearsed() {
    for (const one of cache.values()) if (one!==actor) one.root.removeFromParent();
  }
  function dispose() {
    cancelWarmup();
    unsubscribe?.();
    container.removeFromParent();
    const resources=new Set();
    for (const actor of cache.values()) {
      actor.root.traverse(o=>{
        if (o.geometry) resources.add(o.geometry);
        if (o===actor.memo) resources.add(o.material.map);
        if (Array.isArray(o.material)) for (const m of o.material) resources.add(m);
        else if(o.material) resources.add(o.material);
      });
    }
    for (const resource of resources) resource.dispose();
    cache.clear();
    ctx.staffRoot=ctx.staffRig=null;
  }
  return {update,rehearse,rehearsed,dispose};
}
