// Puts the boss's body (src/core/bossbody.js) where the boss (src/core/boss.js) is. Two bodies: the CEO on his chair, and PAPERCLYPSE.
import * as THREE from 'three';
import { createBossBody } from '../core/bossbody.js';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export default { id:'bossview', order:5,
  init(G){ const b=G.boss; if(!b)return; this.bodies={};
    for(const p of[1,2])try{const B=createBossBody(G,p);this.bodies[p]=B;B.root.visible=false;G.scene.add(B.root);}catch(e){G.err('bossbody '+p,e);}
    G.bossBodies=this.bodies;
    b.showBody=p=>{for(const k in this.bodies)this.bodies[k].root.visible=(+k===p);const B=this.bodies[p];if(B){b.root=B.root;b.rig=B;b.body=B;}this.now=p;};
    b.showBody(1);
    // left a fight in the middle of an attack: the title (and the next fight) starts from how he sits, not from that gesture
    G.bus.on('state',d=>{if(d.to==='title')this.bodies[1]?.anim?.reset?.();});
    G.bus.on('bossHurt',d=>{const B=b.rig;try{B.flinch?.(b.flinchDir||0,Math.min(1.5,(d.dmg||10)/20));B.flash?.(.6);B.setDamage?.(1-b.hp/b.maxHp);}catch(e){}});
  },
  update(G,dt,raw){ const b=G.boss,B=b&&this.bodies?.[b.phase]; if(!B)return;
    if(this.now!==b.phase&&!G.flags.holdBody&&!(G.state==='scene'&&/^transform/.test(G.sceneNow?.id||'')))b.showBody(b.phase);
    const R=b.rig||B;
    if(!b.ownRoot&&!G.flags.bossRootFree){ // a scene may set G.flags.bossRootFree=true and move the body itself
      R.root.position.set(b.pos.x,b.pos.y||0,b.pos.z); const y=b.phase===1?(b.seatYaw??b.yaw):b.yaw; R.root.rotation.set(0,y,0);
      if(b.phase===1&&!R.anim&&b.tilt){R.root.rotation.order='YXZ';R.root.rotation.x=b.tilt.x||0;R.root.rotation.z=b.tilt.z||0;}
      if(b.phase===1&&R.j?.base&&!R.ownBase)R.j.base.rotation.y=wrap((b.baseYaw||0)-y);
    }
    // the attack is over and no other has begun: back to how he sits (PAPERCLYPSE does it in its own body). Without this he stayed in the last gesture: arms spread after a taunt, wound up after a feint
    if(b.phase===1&&G.state==='fight'&&!b.atk&&b.state==='idle'&&b.stateT>.12&&R.anim&&R.anim.name!=='idle'&&!R.anim.busy)R.pose('idle',.4);
    try{R.update?.(dt,G.t);}catch(e){if(!R._e){R._e=1;G.err('bossbody.update',e);}}
  } };
