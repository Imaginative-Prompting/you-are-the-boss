// The decision layer only receives a fighter's view of the duel. The shared
// clock below executes commitments and is independent of the rendering rate.
import { prepareDuel } from '../gameplan.js';
import * as pip from './e0.js';
import * as dex from './e1.js';
import * as iris from './e2.js';
import * as omar from './e3.js';
import * as vera from './e4.js';
import * as cal from './e5.js';
import * as mae from './e6.js';
import * as noel from './e7.js';
import { dodge, learnedStep } from './dodge.js';
import { retreat, walk } from './footwork.js';

const fighters = [pip, dex, iris, omar, vera, cal, mae, noel];
const { min, max, sin, cos, atan2, hypot } = Math;
const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t));
const standing = {type:'move', forward:0, side:0};
const defaults = {range:3, angle:2, width:1.4, lunge:0, cost:16};

function random(seed) {
  // An isolated generator per duel makes each CPU opponent replayable.
  let s = Math.imul(seed, 48271) | 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

export function resetAI(state) {
  const {index, enemy:e, phase} = state;
  const read = prepareDuel(state);
  const {profile, decide} = fighters[index];
  // Experience changes the length of the recovery, never the health pool.
  // Quick rolls get back to neutral sooner but also lose protection sooner.
  const trained = profile.training ?? max(0,min(1,(profile.skill-.34)/.64));
  Object.assign(e, {
    invulnerable:false, parry:false, riposte:false, readStep:false,
    heals:1, rollX:0, rollZ:0,
    stamina:100, maxStamina:100, strike:null, windup:0, lungeLeft:0
  });
  state.ai = {
    t:0, dt:0, e, m:{}, index, phase, profile, decide,
    rng:random((state.run || 1)*8+index), read, variant:read.variant,
    open:0, threat:false, d:0, ux:0, uz:1, regenAt:0, whiffs:0,
    regenDelay:.65-.4*trained, regenSpeed:25+16*trained,
    rollTime:.56-.165*trained, rollReach:3+.5*trained, rollSafe:.32-.07*trained
  };
}

function payload(c) {
  const {e,index} = c;
  return {x:e.x, z:e.z, yaw:e.yaw, index};
}

function start(e, action, duration) {
  e.action = action;
  e.actionTime = 0;
  e.actionDuration = duration;
  e.vx = e.vz = 0;
}

function approach(c, a) {
  const {e,dt} = c;
  const prev = e.action;
  walk(c, a || standing);
  e.action = e.vx*e.vx + e.vz*e.vz > .04 ? 'move' : 'idle';
  e.actionTime = prev === e.action ? e.actionTime+dt : 0;
  e.actionDuration = 0;
}

function commit(c, a, emit) {
  const {e, ux, uz} = c;
  const slip = a?.type === 'roll' && learnedStep(c);
  const type = slip ? 'dash' : a?.type;
  if (!a || type === 'move') return approach(c, a);
  if (type === 'heal' && e.heals > 0) {
    e.heals--;
    start(e, type, 1.1);
    emit('heal', payload(c));
    return;
  }
  const cost = type === 'roll' ? 24 : type === 'dash' ? 12 : (a.cost ?? 16);
  if (e.stamina < cost) return approach(c);
  e.stamina -= cost;
  c.regenAt = c.t + (type==='roll' ? max(c.regenDelay,c.rollTime) : c.regenDelay);
  if (type === 'attack') {
    const strike = e.strike = {...defaults, ...a};
    // A raised hammer, a running jump or a long thrust plants the feet.
    // The red footprint stops following the chair while it can still turn
    // clear. After missing twice, take the time to line up a wider finish.
    const windup = e.windup = strike.windup;
    const linear = ['thrust','slam','leap'].includes(strike.style);
    strike.aimLock = strike.ranged ? windup : min(.18,windup);
    if (linear && windup >= .31 && c.whiffs < 2) {
      const planted = windup >= .44;
      const wings = c.phase === 2 && c.profile.skill >= .6;
      // The veterans widen their stance against the faster second form.
      const lock = wings ? (planted ? .46 : .28) : (planted ? .56 : .35);
      const angle = wings ? (planted ? .90 : 1.26) : (planted ? .74 : 1.08);
      strike.aimLock = min(windup, lock);
      strike.angle = min(strike.angle, angle);
    }
    e.lungeLeft = max(0, min(strike.lunge, c.d-1.7));
    e.parry = !!strike.parry;
    start(e, type, strike.windup+strike.recovery);
    emit('enemyAttack', {...strike,...payload(c)});
  } else {
    const roll = type === 'roll';
    const f = a.forward || 0, side = a.side || 0;
    const length = hypot(f, side) || 1;
    e.rollX = (ux*f - uz*side)/length;
    e.rollZ = (uz*f + ux*side)/length;
    e.readStep = slip;
    if (slip) c.steppedAt = c.t;
    c.travel = slip ? 2.85 : a.distance ?? (roll ? c.rollReach : 3.6);
    start(e, type, roll ? c.rollTime : .32);
    emit(type, {...payload(c), dx:e.rollX, dz:e.rollZ, readStep:slip});
  }
}

function displace(c, dx, dz) {
  const {e,dt} = c;
  e.x += dx;
  e.z += dz;
  e.vx = dx/dt;
  e.vz = dz/dt;
}

function advanceStrike(c, prev, t, emit) {
  const {e} = c;
  const a = e.strike;
  if (t < a.windup-a.aimLock) e.yaw = atan2(-c.ux,-c.uz);
  if (prev >= a.windup) {
    e.vx = e.vz = 0;
    return;
  }
  // Follow the planted front foot. If the boss drives into our reach we
  // shorten the step instead of snapping to the far side of the chair.
  const span = min(.22, a.windup);
  const u = smooth(1+(t-a.windup)/span);
  const last = smooth(1+(prev-a.windup)/span);
  const left = max(0, c.d-1.7);
  const step = min(left, (u-last)*a.lunge);
  e.lungeLeft = max(0,min(left-step,(1-u)*a.lunge));
  displace(c,-sin(e.yaw)*step,-cos(e.yaw)*step);
  if (t >= a.windup) {
    e.parry = false;
    // The ground marker fades at the point of contact, even when collision
    // resolution nudges the two bodies apart immediately afterwards.
    a.impactX = e.x;
    a.impactZ = e.z;
    emit('enemyStrike', {...a,...payload(c)});
  }
}

function advance(c,emit) {
  const {e,dt} = c;
  const prev = e.actionTime;
  const t = e.actionTime = min(prev+dt+1e-10, e.actionDuration);
  switch (e.action) {
    case 'attack': advanceStrike(c,prev,t,emit); break;
    case 'roll':
    case 'dash': {
      const roll = e.action === 'roll';
      // A fast push, travel, then a planted recovery before another input.
      const span = roll ? c.rollTime*.8 : .29;
      const step = c.travel*(smooth(t/span)-smooth(prev/span));
      displace(c,e.rollX*step,e.rollZ*step);
      e.invulnerable = t>=.03 && (roll ? t<=c.rollSafe : e.readStep && t<=.205);
      break;
    }
    case 'heal':
      if (t >= e.actionDuration) {
        e.hp = min(e.maxHp,e.hp+25);
        emit('healed',payload(c));
      }
      break;
    case 'stun':
      // Combat drives knockback and the grab. Do not steer while staggered.
      e.parry = e.invulnerable = e.riposte = e.readStep = false;
      e.strike = null;
      e.lungeLeft = 0;
      break;
  }
  if (t >= e.actionDuration && e.hp > 0) {
    e.parry = e.invulnerable = e.readStep = false;
    e.strike = null;
    e.lungeLeft = 0;
    start(e,'idle',0);
  }
}

export function stepAI(state,dt,emit) {
  const c = state.ai;
  const {enemy:e,boss} = state;
  if (dt <= 0 || e.hp<=0 || e.action==='dead') return;
  c.dt = dt;
  c.t += dt;
  if (c.phase !== state.phase) {
    c.phase = state.phase;
    c.transformAt = c.t;
    e.parry = e.invulnerable = e.riposte = e.readStep = false;
    e.strike = null;
    e.lungeLeft = 0;
    start(e,'idle',0);
  }
  c.read = state.read;
  const dx = boss.x-e.x, dz = boss.z-e.z;
  c.d = hypot(dx,dz);
  c.ux = c.d ? dx/c.d : 0;
  c.uz = c.d ? dz/c.d : 1;
  if (c.t >= c.regenAt) e.stamina = min(100,e.stamina+dt*c.regenSpeed);
  const locked = e.action!=='idle' && e.action!=='move';
  const reaction = dodge(c,state,locked);
  if (locked) return advance(c,emit);
  e.yaw = atan2(-c.ux, -c.uz);
  // Iris lights the stylus only while lining up the next stroke. A retreat
  // or an evasive step can replace her decision before she updates the pose.
  if (c.m.lineup) c.m.lineup = 0;
  commit(c, reaction || retreat(c) || c.decide(c), emit);
}
