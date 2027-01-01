// FINAL NOTICE — authoritative combat. No canvas, clock, random numbers or DOM.
// Both automated matches and real input use the same collision and timing.
import { moves, combos } from '../attacks/moves.js';
import { resetAI, stepAI } from '../ai/index.js';
import { recordRelease } from '../gameplan.js';
import { createZones, updateZones, contains } from './zones.js';
import { punish } from './punish.js';

const { sin, cos, atan2, hypot, exp, min, max, PI } = Math;
const EPS = 1e-7;
const noEvent = ()=>{};
const CHARGE = .24;
const BUFFER = .30;
const endOf = m=>m.hits[m.hits.length-1].at;
const distance = (a,b)=>hypot(a.x-b.x,a.z-b.z);
const clamp = (n,lo,hi)=>min(hi,max(lo,n));

function limit(a,r,slide=false) {
  const d=hypot(a.x,a.z);
  if(d>r) {
    if (slide) {
      const outward=max(0,a.x*a.vx+a.z*a.vz)/(d*d);
      a.vx-=a.x*outward;
      a.vz-=a.z*outward;
    }
    a.x*=r/d;
    a.z*=r/d;
  }
}

function action(a,name,duration=0) {
  a.action=name;
  a.actionTime=0;
  a.actionDuration=duration;
}

function neutral(a) {
  action(a,'idle');
  a.vx=a.vz=a.flash=a.knockLeft=a.pullTimer=0;
  a.stamina=a.maxStamina=100;
  a.invulnerable=a.parry=a.riposte=false;
  a.glide=0;
  a.strike=null;
}

function cancel(b) {
  b.move=null;
  b.charge=0;
  b.held=b.released=false;
  b.delay=0;
  b.holdTime=0;
  b.delaying=false;
  b.hitIndex=0;
  b.combo=null;
  b.comboTime=b.canCombo ? .25 : 0;
  action(b,'idle');
}

function setPhase(state) {
  const {boss:b,enemy:e}=state;
  neutral(b);
  neutral(e);
  b.canCombo=null;
  cancel(b);
  b.queued=-1;
  b.bufferAccepted=false;
  b.bufferHeld=0;
  b.bufferDown=false;
  b.buffer=0;
  state.zones=[];
  state.hitstop=0;
  state.transitionPending=false;
}

// Preserve references to these characters for rigging, UI and replay capture.
export function resetCombat(state,emit=noEvent) {
  const b=state.boss??={}, e=state.enemy??={};
  setPhase(state);
  state.fightTime=0;
  state.phaseTime=0;
  Object.assign(b,{x:0,z:5,yaw:0,maxHp:100,hp:state.phase===2?50:100});
  Object.assign(e,{x:0,z:-5,phaseFromX:0,phaseFromZ:-5,yaw:PI,maxHp:100,hp:100});
  resetAI(state);
}

export function transformCombat(state,emit=noEvent) {
  state.phase=2;
  state.phaseTime=0;
  setPhase(state);
  const {boss:b,enemy:e}=state;
  e.phaseFromX=e.x;
  e.phaseFromZ=e.z;
  // Lift-off pushes the employee clear. At the wall the impulse deflects
  // along the glass instead of pinning them inside the boss model.
  const push=5.5;
  if (distance(e,b)<push) {
    let a=atan2(e.z-b.z,e.x-b.x);
    const r=hypot(b.x,b.z), outward=atan2(b.z,b.x);
    const cosMax=(14.5*14.5-r*r-push*push)/(2*push*r);
    if (cos(a-outward)>cosMax) {
      a=outward+(sin(a-outward)<0?-1:1)*Math.acos(clamp(cosMax,-1,1));
    }
    e.x=b.x+push*cos(a);
    e.z=b.z+push*sin(a);
  }
  b.yaw=atan2(b.x-e.x,b.z-e.z);
  e.yaw=b.yaw+PI;
  // No inherited hurtboxes or partially charged attacks from the human form.
  if (state.practice) b.hp=50;
}

function queue(b,input) {
  for (let i=0;i<4;i++) {
    if (!input?.pressed?.[i]) continue;
    b.queued=i;
    // Decide once at the press edge. A presentation frame may straddle
    // recovery's endpoint by a fraction of a tick, especially at 24 Hz.
    b.bufferAccepted=!b.move || b.move.duration-b.actionTime<=BUFFER+EPS;
    b.bufferHeld=0;
    b.bufferDown=!!input.held?.[i];
    b.buffer=BUFFER;
    break;
  }
}

function cast(s,id,emit) {
  const b=s.boss, move=moves[id];
  if (!move.charged) {
    b.combo=b.canCombo?.to===move.slot ? b.canCombo : null;
    b.canCombo=null;
    b.comboTime=0;
    action(b,'attack',move.duration);
    b.queued=-1;
    b.bufferAccepted=false;
    b.held=b.bufferDown;
    b.holdTime=b.bufferHeld;
    b.charge=0;
    b.hitIndex=0;
    b.released=false;
  } else {
    b.charge=1;
    b.actionDuration=move.duration;
  }
  b.move=move;
  createZones(s,move);
  emit(move.charged?'charge':'attack',{move,distance:distance(b,s.enemy),x:b.x,z:b.z,yaw:b.yaw,phase:s.phase});
}

function moveBoss(s,input,dt) {
  const {boss:b,enemy:e,phase}=s;
  const angel=phase===2, m=b.move;
  const aim = atan2(b.x-e.x,b.z-e.z);
  const delta = atan2(sin(aim-b.yaw),cos(aim-b.yaw));
  const next=m?.hits[b.hitIndex];
  const locked=next && (next.at-b.actionTime <= (next.lock??.17)+EPS);
  const rate=(angel ? 8.3 : 7.0)*(m ? .82 : 1)*dt;
  if (!locked) b.yaw+=clamp(delta,-rate,rate);

  // Movement is lock-relative. Backpedal trades speed for safety. The chair
  // needs about a fifth of a second to coast to a complete stop.
  const x=input?.x || 0, y=input?.y || 0;
  const speed=(angel ? 5.1 : 3.85) / max(1,hypot(x,y));
  let mobility = !m ? 1 : b.actionTime>=endOf(m) ? .54 : locked ? 0 : .43;
  if(angel && m) {
    // Wings stay pitched into a turn through the windup and unfurl into a
    // skating recovery. Reversing the stick counter-steers against the glide.
    const t=b.actionTime-endOf(m);
    mobility = t<0 ? (locked ? .15 : .49) : .83+.29*sin(PI*min(1,t/m.recovery));
  }
  const side=speed*x*mobility*(angel ? 1.1 : 1);
  const forward=speed*y*mobility*(y<0 ? (angel ? .88 : .78) : 1);
  const vx=side*cos(aim)-forward*sin(aim), vz=-side*sin(aim)-forward*cos(aim);
  const brake=b.vx*vx+b.vz*vz<0;
  const thrust=angel ? (brake ? 12 : hypot(x,y)<.1 ? 5.4 : 8.6) : 9.5;
  const accel=1-exp(-dt*thrust);
  b.vx+=(vx-b.vx)*accel;
  b.vz+=(vz-b.vz)*accel;
  b.glide=angel ? min(1,hypot(b.vx,b.vz)/5.5) : 0;
  b.x+=b.vx*dt;
  b.z+=b.vz*dt;
  if (m?.lunge && !b.released) {
    const t1 = m.windup-(m.hits[0].lock??.17);
    const t0 = max(CHARGE,t1-.20);
    const span=max(.04,t1-t0);
    const ratio=t=>clamp((t-t0)/span,0,1);
    const travel=min(max(0,distance(b,e)-1.75),m.lunge*(ratio(b.actionTime)-ratio(b.actionTime-dt)));
    b.x-=sin(b.yaw)*travel;
    b.z-=cos(b.yaw)*travel;
  }
  if(b.knockLeft>0) {
    const step=b.knockLeft*(1-exp(-dt*17));
    b.x+=b.knockX*step;
    b.z+=b.knockZ*step;
    b.knockLeft-=step;
    if(b.knockLeft<.004) b.knockLeft=0;
  }
  limit(b,14.25,true);
  if(!m) {
    const name=hypot(b.vx,b.vz)>.16?'move':'idle';
    if(b.action!==name) action(b,name);
  }
}

// Decaying displacement is separate from AI walking and hitstun duration.
// Grab targets follow a single tether, not a series of overlapping hits.
function displace(s,dt) {
  const b=s.boss,e=s.enemy;
  if(e.pullTimer>0) {
    const ratio=min(1,dt/e.pullTimer);
    const d=max(distance(e,b),.01);
    const t=(1-(1-ratio)**2)*(d-2)/d;
    e.x+=(b.x-e.x)*t;
    e.z+=(b.z-e.z)*t;
    e.pullTimer=max(0,e.pullTimer-dt);
  } else if(e.knockLeft>0) {
    const step=e.knockLeft*(1-exp(-dt*14));
    e.x+=e.knockX*step;
    e.z+=e.knockZ*step;
    e.knockLeft-=step;
    if(e.knockLeft<.01) e.knockLeft=0;
  }
  const d=distance(b,e);
  if(e.action==='roll' && d<1.04) {
    // Redirect a head-on roll around a wheel. Keep the roll moving and
    // prevent a pass through the pivot of the lock-on camera.
    const side=(e.x-b.x)*e.rollZ-(e.z-b.z)*e.rollX;
    const a=atan2(e.z-b.z,e.x-b.x)+(side<0?-1:1)*(1.04-d)*.84;
    e.x=b.x+1.04*cos(a);
    e.z=b.z+1.04*sin(a);
  } else if(d<1.52 && e.action!=='roll') {
    const x=d>.001?(e.x-b.x)/d:-sin(b.yaw);
    const z=d>.001?(e.z-b.z)/d:-cos(b.yaw);
    const p=1.52-d;
    e.x+=x*p*.82;
    e.z+=z*p*.82;
    b.x-=x*p*.18;
    b.z-=z*p*.18;
  }
  limit(e,14.6);
  limit(b,14.25,true);
}

function hurt(s,target,damage,yaw,move,grab,emit,label='') {
  const v=s[target];
  v.hp=max(0,v.hp-damage);
  v.flash=1;
  if(target==='boss' && s.practice) v.hp=max(1,v.hp);
  if(!v.hp) action(v,'dead');
  s.hitstop=max(s.hitstop,target==='boss' ? .044 : damage>=25 ? .061 : .033);
  emit('hit',{target,x:v.x,z:v.z,yaw,damage,move,phase:s.phase,lethal:v.hp<=0,grab:!!grab,punish:label});
}

function enemyStrike(s,data,emit) {
  const b=s.boss, e=s.enemy;
  const zone={x:e.x,z:e.z,yaw:e.yaw,range:data.range??3,angle:data.angle??2,width:data.width??1.4,inner:0,shape:data.ranged?'line':'arc'};
  if(contains(zone,b.x,b.z,.45)) {
    s.ai.whiffs=0;
    if(s.phase===1 && !data.ranged) {
      const d=max(.01,distance(b,e));
      b.knockX=(b.x-e.x)/d;
      b.knockZ=(b.z-e.z)/d;
      b.knockLeft=clamp(.08+.012*data.damage,.18,.35);
    }
    hurt(s,'boss',data.damage,e.yaw,e.strike || data,false,emit);
  } else {
    s.ai.whiffs=(s.ai.whiffs||0)+1;
    emit('miss',{target:'boss',reason:'range',x:b.x,z:b.z,move:e.strike || data,phase:s.phase});
  }
}

function bossStrike(s,emit) {
  const {boss:b, enemy:e, phase}=s;
  const move=b.move,index=b.hitIndex++,hit=move.hits[index];
  const zones=s.zones.filter(z=>z.index===index);
  s.zones.splice(0,zones.length);
  const yaw=zones[0]?.yaw??b.yaw;
  const contact=zones.some(z=>contains(z,e.x,e.z));
  if(index===0) recordRelease(s,move,distance(b,e));
  emit('strike',{move,hit,index,x:b.x,z:b.z,yaw,zones,phase});
  let reason;
  if(!contact) reason='range';
  else if(e.invulnerable) reason='roll';
  else if(e.parry && !hit.grab && e.stamina>=24) {
    reason='block';
    e.stamina-=24;
    s.ai.regenAt=s.ai.t+(s.ai.regenDelay??.65);
    e.parry=false;
    e.riposte=true;
  }
  if(reason) {
    emit('miss',{target:'enemy',reason,x:e.x,z:e.z,move,phase});
    return;
  }
  const label=punish(s);
  const d=max(.01,distance(e,b));
  e.knockX=(e.x-b.x)/d;
  e.knockZ=(e.z-b.z)/d;
  e.knockLeft=hit.knock??0;
  e.pullTimer=hit.grab ? .30 : 0;
  e.invulnerable=e.parry=false;
  e.vx=e.vz=0;
  action(e,'stun',hit.stun??.25);
  // The co-founder can force a renegotiation at 50%. This is the only
  // opponent with an explicit power to trigger the phase transition.
  const amount=b.combo ? Math.round(hit.damage*1.15) : hit.damage;
  const clause=s.index===7 && phase===1 && e.hp-amount<=50;
  const damage=clause ? max(0,e.hp-50) : amount;
  if(!b.canCombo) {
    b.canCombo=combos[move.slot];
    if(b.combo) emit('combo',{combo:b.combo,x:e.x,z:e.z,yaw,move,damage});
  }
  hurt(s,'enemy',damage,yaw,move,hit.grab,emit,label);
  if(clause) {
    emit('clause',{x:e.x,z:e.z,index:s.index});
    if(b.hp>50) hurt(s,'boss',b.hp-50,e.yaw,{name:"Founder's Clause"},false,emit);
  }
}

function outcome(s) {
  const {boss:b,enemy:e}=s;
  if (b.hp<=0) return 'die';
  if (e.hp<=0) return 'kill';
  if (s.phase===1 && b.hp<=50 && (s.index>=2 || s.practice)) {
    s.transitionPending=true;
    s.zones.length=0;
    return 'transform';
  }
}

function tick(s,dt,input,emit,aiEvent) {
  const {boss:b, enemy:e}=s;
  if(s.hitstop>0) {
    const freeze=min(dt,s.hitstop);
    s.hitstop-=freeze;
    dt-=freeze;
    if(dt<EPS) return;
  }
  s.fightTime+=dt;
  s.phaseTime+=dt;
  b.flash=max(0,b.flash-dt/.22);
  e.flash=max(0,e.flash-dt/.22);
  if(b.move && b.actionTime+EPS>=b.move.duration) cancel(b);
  // Give a buffered hold credit for time already spent holding the button.
  // The staff still see the full common .24s windup before a branch.
  if(b.queued>=0 && b.move && b.bufferDown) {
    b.bufferDown=!!input?.held?.[b.queued];
    if(b.bufferDown) b.bufferHeld+=dt;
  }
  if(!b.move && b.queued>=0 && b.bufferAccepted) cast(s,(s.phase-1)*8+b.queued,emit);
  if(!b.move && b.canCombo) {
    b.comboTime=max(0,b.comboTime-dt);
    if(b.comboTime<=EPS) b.canCombo=null;
  }
  if(b.queued>=0) {
    b.buffer=max(0,b.buffer-dt);
    if(b.buffer<=EPS && !b.bufferAccepted) b.queued=-1;
  }
  const t=b.actionTime;
  b.actionTime+=dt;
  b.delaying=false;
  if(b.move) {
    b.held=b.held && !!input?.held?.[b.move.slot];
    if(!b.move.charged) {
      if(b.held) b.holdTime+=dt;
      b.charge=b.held||b.holdTime>=CHARGE-EPS ? min(1,b.actionTime/CHARGE) : 0;
      if(b.charge>=1-EPS) cast(s,b.move.id+4,emit);
    } else if (b.held && b.actionTime>.40 && b.delay<.225-EPS) {
      // Keep winding past the variant tell to compress .30s of anticipation
      // into .075s of animation. Release early to spring the trap at will.
      const delay=min(.225-b.delay,.75*(b.actionTime-max(t,.4)));
      b.delay+=delay;
      b.actionTime-=delay;
      b.delaying=true;
    }
  }
  moveBoss(s,input,dt);
  if(b.move) {
    updateZones(s);
    if(!b.released && s.zones[0]?.locked) {
      b.released=true;
      emit('release',{move:b.move,x:b.x,z:b.z,yaw:b.yaw,phase:s.phase});
    }
  }
  stepAI(s,dt,aiEvent);
  displace(s,dt);
  if(!outcome(s)) {
    while (b.move && b.move.hits[b.hitIndex]?.at<=b.actionTime+EPS) {
      bossStrike(s,emit);
      if(outcome(s)) break;
    }
  }
  return outcome(s);
}

export function stepCombat(s,dt,input,emit=noEvent) {
  const result=outcome(s);
  if(result) return result;
  queue(s.boss,input);
  const aiEvent=(type,data)=>{
    emit(type,data);
    if(type==='enemyStrike') enemyStrike(s,data,emit);
  };
  for(let remaining=min(dt,.1);remaining>EPS;remaining-=1/60) {
    const result=tick(s,min(1/60,remaining),input,emit,aiEvent);
    if(result) return result;
  }
}
