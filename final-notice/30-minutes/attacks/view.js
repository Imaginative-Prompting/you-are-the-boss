import { moves } from './moves.js';
import { makeTells } from './tells.js';
import { makeSeal } from './combos.js';
import { make as m0 } from './m0.js';
import { make as m1 } from './m1.js';
import { make as m2 } from './m2.js';
import { make as m3 } from './m3.js';
import { make as m4 } from './m4.js';
import { make as m5 } from './m5.js';
import { make as m6 } from './m6.js';
import { make as m7 } from './m7.js';
import { make as m8 } from './m8.js';
import { make as m9 } from './m9.js';
import { make as m10 } from './m10.js';
import { make as m11 } from './m11.js';
import { make as m12 } from './m12.js';
import { make as m13 } from './m13.js';
const effects = [m0,m1,m2,m3,m4,m5,m6,m7,m8,m9,m10,m11,m12,m13,m10,m11];


// Conversions run every frame. The chair can turn while a beam's afterimage
// or a pile of shattered glass remains in the same spot in the world.
function toLocal(world, local, boss, c, s, t) {
  local.length=world.length;
  for (let i=0; i<world.length; ++i) {
    const z=world[i], out=local[i] || (local[i]={});
    const x=z.x-boss.x, y=z.z-boss.z;
    Object.assign(out,z);
    out.x=x*c-y*s;
    out.z=x*s+y*c;
    out.yaw=z.yaw-boss.yaw;
    out.eta=z.at-t;
  }
}

export function init(ctx) {
  const { THREE:T, scene, state }=ctx;
  const root = new T.Group();
  root.name = 'Executive authority';
  root.visible = false;
  scene.add(root);
  const project = makeTells(T,root);
  const seal = makeSeal(ctx);
  const slots = moves.map(move=>{
    const group=new T.Group();
    group.name=move.name;
    group.visible=false;
    root.add(group);
    const factory=effects[move.id];
    return { group, update:factory?.(T,group,move.id) };
  });
  let last=null, fresh=true;
  const history=[], zones=[], strikes=[], results=[];
  function outcome(event) {
    if (event.target!=='enemy' || !history.length) return;
    const index=history[history.length-1].index;
    results[index]=event.reason || 'hit';
  }
  function start() { results.length=history.length=0; fresh=true; }
  const listeners = [
    ctx.on('duel',start),
    ctx.on('hit',outcome),
    ctx.on('miss',outcome),
    ctx.on('attack',start),
    ctx.on('charge',start),
    ctx.on('strike',e=>{
      for(const area of e.zones) history.push({...area});
    }),
  ];
  function update(dt) {
    const { boss, enemy, mode }=state;
    if(mode==='pause') return;
    seal.update(dt);
    const move=boss?.move;
    const finisher=mode==='victory' && state.modeTime<1.4;
    if ((!finisher && mode!=='fight') || !move || boss.action!=='attack') {
      if(last) last.group.visible=false;
      root.visible=false;
      last=null;
      return;
    }
    const slot=slots[move.id], startFrame=fresh || last!==slot;
    if(last && last!==slot) last.group.visible=false;
    fresh=false;
    last=slot;
    root.visible=slot.group.visible=true;
    root.position.set(boss.x,0,boss.z);
    root.rotation.y=boss.yaw;
    root.updateMatrixWorld(true);
    const t=boss.actionTime;
    const c=Math.cos(boss.yaw), s=Math.sin(boss.yaw);
    const dx=enemy.x-boss.x, dz=enemy.z-boss.z;
    if (finisher) zones.length=0;
    else toLocal(state.zones,zones,boss,c,s,t);
    toLocal(history,strikes,boss,c,s,t);
    const frame={
      t, dt, start:startFrame, end:t>=move.duration, move, id:move.id,
      boss, enemy, enemyX:dx*c-dz*s, enemyZ:dx*s+dz*c,
      state, rig:ctx.bossRig, staffRig:ctx.staffRig, zones, strikes, results, result:results.at(-1) || ''
    };
    project(finisher?null:frame);
    slot.update?.(frame);
  }
  function dispose() {
    for(const off of listeners) off?.();
    seal.dispose();
    root.removeFromParent();
    const resources=new Set();
    root.traverse(obj=>{
      if(obj.geometry) resources.add(obj.geometry);
      for(const m of [obj.material].flat()) {
        if (!m) continue;
        resources.add(m);
        if(m.map) resources.add(m.map);
      }
    });
    for(const resource of resources) resource.dispose();
  }
  return { update, dispose };
}
