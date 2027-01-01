// Sterling Voss | Physical acting and chair animation.
// Goals are in the chest's frame, metres relative to the shoulder. This keeps
// the blade, holograms and tie in step with his hands on a spinning chair.
import * as T from 'three';
import {buildNotice} from './notice.js';

const TAU = Math.PI*2;
const {min,max,sin,cos,exp,abs} = Math;
const clamp = (x,a=0,b=1) => min(b,max(a,x));
const mix = (a,b,t) => a+(b-a)*t;
function ease(t,a,b) {
  const x=clamp((t-a)/(b-a));
  return x*x*(3-2*x);
}
const beat = (t,a,b,c) => ease(t,a,b)*(1-ease(t,b,c));
const wrap = a => Math.atan2(sin(a),cos(a));
const defaultArm = [.08,-.327,.254,.135,.27,.19,0,0,0];
function reach(target,w,out,height,forward,pole=.45,curl=.28,index=curl,bank=0,lift=0,twist=0) {
  const a=target.pose;
  a[0]=mix(a[0],out,w);    a[1]=mix(a[1],height,w);
  a[2]=mix(a[2],forward,w); a[3]=mix(a[3],pole,w);
  a[4]=mix(a[4],curl,w);   a[5]=mix(a[5],index,w);
  a[6]=mix(a[6],bank,w);   a[7]=mix(a[7],lift,w);
  a[8]=mix(a[8],twist,w);
}

// Exact two-link arm solve. The elbow pole is part of the performance:
// confined to the armrest at rest, flaring out when gathering power.
function armChain(rig,side) {
  const key = side>0?'l':'r';
  const shoulder=rig[key+'Shoulder'], elbow=rig[key+'Elbow'], hand=rig[key+'Hand'];
  const upper=elbow.position.length(), fore=hand.position.length();
  const restU=elbow.position.clone().normalize(),restF=hand.position.clone().normalize();
  const axis=new T.Vector3().crossVectors(restU,restF).normalize();
  const restAngle=restU.angleTo(restF);
  const normal=new T.Vector3(), perp=new T.Vector3(), frame=new T.Matrix4();
  const direction=new T.Vector3(), pole=new T.Vector3(), u=new T.Vector3(), f=new T.Vector3();
  const palm=new T.Quaternion(), euler=new T.Euler();
  function basis(x,y) {
    return frame.makeBasis(x,y,perp.crossVectors(x,y));
  }
  const undo=new T.Quaternion().setFromRotationMatrix(basis(axis,restU)).invert();
  const pose=new Float64Array(defaultArm);
  function solve(steeple,tap) {
    direction.set(side*pose[0],pose[1],-pose[2]);
    const dist=direction.length();
    direction.multiplyScalar(1/max(dist,.001));
    const d=clamp(dist,.155,upper+fore-.003);
    const along=(upper*upper-fore*fore+d*d)/(2*d);
    const height=Math.sqrt(max(0,upper*upper-along*along));
    pole.set(side*pose[3],-.61,.79);
    pole.addScaledVector(direction,-pole.dot(direction)).normalize();
    u.copy(direction).multiplyScalar(along).addScaledVector(pole,height);
    f.copy(direction).multiplyScalar(d).sub(u).normalize();
    u.normalize();
    normal.crossVectors(u,f).normalize();
    shoulder.quaternion.setFromRotationMatrix(basis(normal,u)).multiply(undo);
    elbow.quaternion.setFromAxisAngle(axis,Math.acos(clamp(u.dot(f),-1,1))-restAngle);
    hand.rotation.set(pose[7],side*pose[8],side*pose[6],'YXZ');
    if(steeple>0) {
      // Fingers meet on the midline. Express the palm pose in chest space.
      palm.copy(shoulder.quaternion).multiply(elbow.quaternion).invert();
      euler.set(.718,side*1.04,-side*(.59+.25*tap),'YXZ');
      palm.multiply(elbowGoal.setFromEuler(euler));
      hand.quaternion.slerp(palm,steeple);
    }
    hand.userData.clench?.(pose[4],pose[5],steeple,tap);
  }
  const elbowGoal=new T.Quaternion();
  return {pose,solve};
}

function posture(p,w,swivel,lean,twist,bank,lookUp,lookSide,lookRoll=0) {
  p.swivel+=w*swivel; p.lean+=w*lean; p.twist+=w*twist; p.bank+=w*bank;
  p.nod+=w*lookUp; p.turn+=w*lookSide; p.tilt+=w*lookRoll;
}
function clearPose(p) {
  p.left.pose.set(defaultArm); p.right.pose.set(defaultArm);
  p.swivel=p.lean=p.twist=p.bank=p.nod=p.turn=p.tilt=0;
  p.spin=p.pitch=p.roll=p.bounce=p.kick=p.spread=p.hands=p.tap=0;
}

function battle(p,b) {
  const move=b.move;
  const elapsed=b.actionTime||0;
  const strike=elapsed-move.windup;
  const id=move.id;
  const last=move.hits?.at(-1)?.at??move.windup;
  const recovery=move.duration-last;
  const done=1-ease(elapsed,last+recovery*.28,move.duration);
  // While the player decides whether to hold, the two versions must match.
  const shift=id>=4?ease(elapsed,.24,min(move.windup-.19,.58)):0;
  const quick=1-shift;
  const a=done*ease(elapsed,0,min(.27,move.windup-.17));
  const snap=ease(strike,-.17,.015);
  const impact=beat(strike,-.11,.025,.21);
  const l=p.left,r=p.right;
  const slot=id%4;

  if(slot===0) {
    // Severance. Coil at the elbow, draw back, then slash diagonally through
    // the centre. Hip rotation precedes the sword hand by about two frames.
    const slash=ease(strike,-.13,.103);
    const body=ease(strike,-.17,.085);
    const through=sin(slash*Math.PI);
    const coil=beat(elapsed,.015,.093,.27);
    posture(p,a*quick,.275-.72*body,-.105-.20*through,.12-.46*body,-.069+.14*body,.04-.09*through,-.085+.15*body);
    p.pitch+=quick*a*(.038-.112*impact);
    p.roll+=quick*a*(.044-.087*body);
    p.kick+=quick*impact*.43;
    reach(r,a,.31-.55*slash,.32-.54*slash+.08*through,.395+.18*through,.73,1,1,-.7,.06);
    reach(r,coil*.46,-.003,-.088,.36,.55,.9,.9,-.7);
    reach(l,a,.115+.28*slash,-.245+.16*slash,.28-.18*slash,.56,.65);
    if(shift>0) {
      // Spin-Off. The chair completes each revolution independently, braking
      // between attacks. Never interpolate a whole turn back during recovery.
      const second=elapsed-(move.hits?.[1]?.at??move.windup+.65);
      const turn=ease(strike,-.17,.275)+ease(second,-.17,.265);
      const force=beat(strike,-.17,.045,.28)+beat(second,-.17,.04,.27);
      p.spin-=TAU*turn;
      posture(p,done*shift,.72*(1-snap)+.17*beat(strike,.18,.39,.56),-.08-.22*force,.21*(1-snap),.045*force,-.1,-.23);
      p.bounce+=shift*done*(.018-.032*force);
      p.pitch-=shift*done*.053*force;
      p.kick+=shift*done*(.26+.64*force);
      p.spread+=shift*done*.11;
      const bank=.128*(1-2*ease(strike,.23,.48));
      reach(l,shift*done,.546,.084-.056*force-bank,.145,.57,.19,.1,-.48,.07);
      reach(r,shift*done,.546,.084-.056*force+bank,.144,.57,.21,.15,-.69,.08);
    }
  } else if(slot===1) {
    // Downsize. Gather both fists overhead. The piston rises with him, then
    // bottoms out on the same frame as the stamp.
    const gather=beat(elapsed,0,.12,.43);
    const drop=ease(strike,-.17,.026);
    const weight=a*quick;
    posture(p,weight,.095*(1-drop),.032-.34*drop-.16*gather,.08-.14*drop,0,.14-.32*drop,-.04);
    p.pitch+=weight*(.035-.1*impact);
    p.bounce+=weight*(.04-.048*drop-.035*impact);
    p.kick+=weight*(.43*(1-drop)+.46*impact);
    p.spread+=weight*.075;
    for(const arm of [l,r]) {
      reach(arm,a,-.125+.205*drop,.488-.69*drop,.226+.196*drop+.145*sin(drop*Math.PI),.85,1,1,-1.2,.12);
      reach(arm,gather*.71,.205,-.092,.318,1,.87,.87,-.69);
    }
    if(shift>0) {
      // Golden Parachute. Show an empty open palm and turn it over. A second
      // small impulse knocks loose the aftershocks.
      const lower=ease(strike,-.215,-.027);
      const stamp=beat(elapsed,last-.24,last-.07,last+.14);
      posture(p,shift*done,-.25+.3*lower,-.058-.24*lower,-.158+.32*lower,.08-.14*lower,.11-.29*lower,.07);
      reach(r,shift*done,.133,-.23,.287,.25,.79,.76);
      reach(l,shift*done,.297,.343-.446*lower-.14*stamp,.254+.105*lower,.74,.09,.025,-2.65+2.66*lower,-.09-.24*lower);
      p.pitch+=shift*done*(.024-.086*impact);
      p.bounce+=shift*done*(.026-.04*lower-.016*stamp);
    }
  } else if(slot===2) {
    // Reply All. Conduct two volleys of envelopes, first vertical, then
    // horizontal. Snaps track the projectile lock times, not their landings.
    const lock1=move.hits[0].lock??.33, lock2=move.hits.at(-1).lock??.33;
    const toss=beat(strike,-lock1,-lock1+.155,-lock1+.41);
    const sweep=ease(elapsed,last-lock2,last-lock2+.2);
    posture(p,a*quick,.165-.3*sweep,-.102-.095*toss,-.13+.27*sweep,.057-.15*sweep,.11-.16*toss,-.084);
    reach(l,a,.24-.264*toss+.16*sweep,.31-.32*toss-.35*sweep,.22+.26*toss+.19*sweep,.66,.79,.014,-1.3,.26-.47*toss);
    reach(r,a,.225-.24*sweep,-.23+.26*sweep,.31+.22*sweep,.53,.25,.054,-.23);
    if(shift>0) {
      // Layoff Wave. Alternate hands, re-cock, spread both for the finisher.
      const first=beat(strike,-.19,-.01,.29);
      const second=beat(elapsed,move.hits[1].at-.19,move.hits[1].at-.01,move.hits[1].at+.31);
      const third=ease(elapsed,last-.186,last+.016);
      const clap=beat(elapsed,last-.405,last-.176,last+.01);
      posture(p,done*shift,.273*(second-first),-.051-.2*(first+second+third),.253*(second-first),.125*(second-first),.043-.11*third,0);
      reach(r,shift*done,.34-.452*first-.49*clap+.1*third,.12-.193*first+.13*clap-.16*third,.24+.28*first+.035*third,.72,.15,.08,-.1);
      reach(l,shift*done,.34-.452*second-.49*clap+.1*third,.12-.193*second+.13*clap-.16*third,.24+.28*second+.035*third,.72,.15,.08,-.1);
      p.roll+=shift*done*.073*(first-second);
      p.pitch-=shift*done*.055*third;
      p.kick+=shift*done*.48*third;
    }
  } else {
    // Recall. Snag the tie at the lapel, crack it out, haul in with the
    // opposite hand. The chin dips behind the gold knot on the pull.
    const release=ease(strike,-.173,-.016);
    const tug=ease(strike,.025,.177);
    posture(p,a*quick,-.14+.35*release,.025-.36*release+.3*tug,-.198+.28*release,.048-.09*release,-.15+.22*release-.23*tug,.077);
    reach(r,a,-.265+.49*release,.005-.083*release,.26+.18*release,.81,.79-.63*release,.72-.67*release,-.64);
    reach(l,a,.133-.3*release,-.256+.332*release,.254+.216*release-.22*tug,.68,.3+.7*tug,.14+.86*tug,-1.08);
    p.kick+=.65*impact*quick;
    if(shift>0) {
      // Hostile Takeover. Curl each fist at a different time so the giant
      // projection reads as a single, deliberate grasp.
      const close=ease(strike,-.052,.089);
      const pull=ease(strike,.071,.274);
      posture(p,done*shift,-.19+.31*snap,-.062-.29*snap+.293*pull,-.136+.31*snap,.08-.14*snap,.09-.14*snap,.051);
      reach(l,shift*done,.433-.442*snap,.25-.22*snap+.062*pull,.219+.348*snap-.318*pull,.83,.026+.974*close,.004+.996*close,-1.14,.153-.23*snap);
      reach(r,shift*done,-.12+.35*snap,-.11-.084*snap,.282,.47,.88,.75,-.53);
      p.pitch+=shift*done*(.017-.085*impact);
      p.kick+=shift*done*.59*impact;
    }
  }
}

function opening(p,t) {
  // VO begins at .24. "Team ... saved every job ... company", pause, "PDF",
  // a breath and the final flourish.
  const glance=beat(t,.46,1.27,2.66);
  const clarify=ease(t,2.59,3.4);
  const present=ease(t,5.14,5.37);
  const away=ease(t,6.302,6.937);
  const fired=beat(t,5.81,6.13,6.68);
  const all=beat(t,5.26,5.63,6.039);
  const gesture=beat(t,1,1.72,3.25);
  const accent=beat(t,.26,.56,.87)+beat(t,1.39,1.57,1.99)+
    beat(t,2.07,2.29,2.56)+beat(t,2.73,2.97,3.33)+
    beat(t,4.02,4.24,4.47)+beat(t,4.44,4.71,5.12);
  posture(p,1,0,-.037-.062*glance-.043*fired,0,0,
    .012-.28*glance-.047*accent+.065*clarify-.17*fired,
    .084*glance-.072*beat(t,3.11,3.79,4.86),
    -.082*beat(t,.36,.93,1.63)+.056*clarify-.068*fired);
  const toss=ease(t,6.16,6.294);
  reach(p.right,1,-.052,-.208+.07*glance,.392,.65,.33,.18,-1.25,.065);
  reach(p.right,present,.365+.141*toss,-.029+.063*beat(t,5.22,5.48,5.89)+.032*fired,
    .449+.046*fired-.13*toss,.75,.30-.27*toss,.13-.11*toss,-1.39-.36*toss,.348-.15*toss,.66);
  reach(p.right,away,.08,-.327,.254,.135,.27,.19);
  reach(p.left,gesture,.047,.057,.353,.52,.112,.036,-2.58,-.24);
  reach(p.left,all+.9*fired,.039,.042,.48,.44,.74,.016,-.86,-.25);
}
function interlude(p,t) {
  p.hands=1;
  p.tap=beat(t%6.7,2.628,2.903,3.046)+.62*beat(t%6.7,3.067,3.23,3.334);
  posture(p,1,0,-.087,.036,0,.018+.018*sin(t*.96),.055+.063*sin(t*.68),-.043+.024*sin(t*.54));
  for(const arm of [p.left,p.right]) {
    reach(arm,1,-.112,-.043+.005*sin(t*1.76),.306,.63,.062,0);
  }
}
// A second selection holds the pose instead of restarting the gesture.
function fitting(p, amount, elapsed) {
  const cuff=beat(elapsed,.02,.767,1.54);
  const turn=beat(elapsed,.34,1.55,2.85);
  const glance=beat(elapsed,.1,.723,1.206);
  const approve=beat(elapsed,1.18,1.422,1.672);
  p.hands*=1-amount;
  p.tap*=p.hands;
  posture(p,amount,-.27*turn,.083-.047*cuff,.072*cuff,-.053*turn,
    -.239*glance-.077*approve+.041*turn,.31*glance,.067*glance);
  p.kick+=amount*turn*.25;
  reach(p.left,amount,.082,-.327,.259,.157,.29,.176);
  reach(p.right,amount,.087-.178*cuff,-.327+.326*cuff,.262+.119*cuff,
    .156+.5*cuff,.26+.31*cuff,.16+.34*cuff,-.69*cuff,-.18*cuff,.297*cuff);
}
function change(p,t) {
  const coil=beat(t,0,.122,.247), rise=ease(t,.128,.265), soar=ease(t,.275,.48);
  posture(p,1,0,-.052-.098*coil+.085*rise,0,0,-.15*coil+.397*rise,0,0);
  p.bounce=-.016*coil+.023*rise+.08*soar;
  p.pitch=.04*rise;
  p.spin=-TAU*soar;
  p.spread=.15*soar;
  p.kick=.15*rise+.8*soar;
  for(const arm of [p.left,p.right]) {
    reach(arm,coil,-.134,-.071,.36,.92,1);
    reach(arm,rise,.47-.14*soar,.017+.44*soar,.18,.52,.067,.057,-1.78);
  }
}
function outro(p,mode,t) {
  if(mode==='defeat') {
    const crash=beat(t,0,.19,.52);
    const sink=ease(t,.167,.93);
    posture(p,1,-.47*sink,.047*crash-.472*sink,.147*sink,.135*crash-.176*sink,
      .398*crash-.531*sink,-.127*sink,.12*crash-.26*sink);
    p.pitch=.117*crash-.067*sink;
    p.roll=-.081*sink;
    p.bounce=.031*crash-.04*sink;
    p.kick=.86*crash;
    reach(p.left,crash,.258,.25,.29,.35,.134);
    reach(p.right,crash,.344,.077,.318,.45,.234);
    reach(p.left,sink,.235,-.338,.167,.58,.22);
    reach(p.right,sink,.397,-.396,.164,.71,.24);
    return;
  }
  if(mode==='win'&&t>=2.6) {
    // No one to impress anymore. Look into the empty seat, wait, wilt.
    const deflate=ease(t,3.37,5.24);
    posture(p,1,0,-.07-.23*deflate,0,.02,-.031-.26*deflate,
      -.28*beat(t,2.6,3.1,3.7)+.19*beat(t,3.27,3.8,4.44),.081*deflate);
    reach(p.right,deflate,.268,-.349,.25,.45,.23);
    reach(p.left,deflate,.278,-.357,.29,.49,.178);
    return;
  }
  const wave=beat(t,.44,.89,1.93), shoo=ease(t,1.046,1.218);
  posture(p,wave,.224,-.09,.083,.043,.063-.045*shoo,-.157,.084);
  reach(p.right,wave,.05+.265*shoo,.164-.07*shoo,.303,.58,.33,.017,-1.42,-.258,.186-.67*shoo);
}

function legs(rig,side,p,motion,t,hushed) {
  const key=side>0?'l':'r';
  const thigh=rig[key+'Thigh'],knee=rig[key+'Knee'],ankle=rig[key+'Ankle'];
  const lift=(1+sin(3.3*t+side*1.57))*.023*motion;
  const tap=side>0&&hushed?beat(t%4.15,.47,.57,.684)+beat(t%4.15,.731,.824,.936):0;
  const kick=p.kick*(side>0?.75:1);
  const angle=.104*side*motion+lift*3+.76*kick;
  const toe=.09*motion+(side<0?.64:.34)*kick+.063*tap;
  const rise=.04*motion+lift+.117*kick;
  const x=rise-p.pitch-p.roll*side*.474+max(0,-p.bounce*2.22);
  thigh.rotation.set(x,-side*(p.spread+.062*motion),0,'YXZ');
  knee.rotation.x=angle-x-p.pitch;
  ankle.rotation.set(toe-angle,-side*(.036*motion+.098*kick),side*.034*motion);
}

// Secondary movement is filtered in seconds. A sharp stop sends the torso
// forward, while the seat banks and springs back to neutral under him.
export function build(rig) {
  const notice=buildNotice(rig);
  const p={left:armChain(rig,1),right:armChain(rig,-1)};
  let prevYaw=0, drift=0, coastX=0, coastZ=0, rolled=0;
  let previousMode='', tailoring=0, fittingTime=0;
  return function poseFrame({dt,time,state,boss:b,shift}) {
    const mode=state.mode,t=state.modeTime;
    if(mode==='pause') return;
    if(shift>=1) {
      notice(mode,t);
      return;
    }
    const fighting=mode==='fight';
    const yaw=b.yaw||0;
    const vx=b.vx||0,vz=b.vz||0;
    const lateral=fighting?(vx*cos(yaw)-vz*sin(yaw))/3.85:0;
    const forward=fighting?(-vz*cos(yaw)-vx*sin(yaw))/3.85:0;
    const speed=clamp(Math.hypot(lateral,forward));
    const dtSafe=clamp(dt||0,0,.1);
    rolled+=speed*dtSafe;
    if(previousMode!==mode) {
      prevYaw=yaw;
      coastX=coastZ=drift=0;
      tailoring=fittingTime=0;
      previousMode=mode;
    }
    drift=clamp((drift+wrap(prevYaw-yaw))*exp(-dtSafe*10),-.365,.365);
    prevYaw=yaw;
    const drag=1-exp(-dtSafe*6.53);
    coastX+=drag*(lateral-coastX);
    coastZ+=drag*(forward-coastZ);
    clearPose(p);
    const attacking=fighting&&b.action==='attack'&&b.move;
    const breath=sin(time*2.14)+.35*sin(time*3.51+.86);
    p.lean=-.045+.013*breath;
    p.nod=.017*sin(time*1.74);
    p.tilt=.024*sin(time*.91);
    p.bounce=.0012*breath;
    if(fighting) {
      const effort=attacking?.28:1;
      p.swivel=effort*(drift-.135*lateral);
      p.roll=effort*(.153*(lateral-coastX)-.059*lateral+.003*speed*sin(rolled*16));
      p.pitch=effort*(.137*(forward-coastZ)-.037*forward);
      p.bank=-.115*lateral*effort;
      p.lean-=.093*max(0,forward)*effort;
      p.bounce+=.0043*speed*sin(rolled*33);
      p.twist=-.074*drift;
      const enemy=state.enemy;
      if(enemy) {
        const distance=Math.hypot(enemy.x-b.x,enemy.z-b.z);
        p.nod-=clamp(.62/max(distance,.1),.031,.277);
        p.turn+=clamp(wrap(Math.atan2(b.x-enemy.x,b.z-enemy.z)-yaw),-.49,.49)*.71;
      }
      p.right.pose[4]+=.46*speed;
      p.left.pose[4]+=.46*speed;
      if(attacking) battle(p,b);
      const shock=b.flash||0;
      if(shock>0) {
        const side=sin((b.hp||1)*1.801)>0?1:-1;
        const hit=beat(1-shock,-.05,.22,.98);
        p.swivel+=side*.191*hit;
        p.lean+=.124*hit;
        p.tilt-=side*.159*hit;
        p.nod+=.347*hit;
        p.pitch+=.106*hit;
        p.roll+=side*.058*hit;
        p.bounce-=.037*hit;
        p.kick+=.47*hit;
        if(!attacking) reach(side>0?p.left:p.right,hit,.215,-.072,.283,.49,.176);
      }
    } else if(mode==='menu') {
      interlude(p,t);
      if(!state.reduceFX) {
        const inspect=t-(state.tailorTime??-Infinity)<3.5;
        if(inspect||tailoring>0) {
          fittingTime+=dtSafe;
          tailoring=clamp(tailoring+(inspect?1:-1)*dtSafe*2.18);
          if(!tailoring) fittingTime=0;
          else fitting(p,ease(tailoring,0,1),fittingTime);
        }
      }
    } else if(mode==='intro') {
      opening(p,t);
    } else if(mode==='transform') {
      change(p,t/(state.modeDuration||5));
    } else if(mode==='enter') {
      const notice=beat(t,0,.71,1.93);
      posture(p,notice,.169,-.082,.083,.034,-.097,-.1,.058);
      reach(p.right,notice,.055,-.098,.314,.24,.56);
    } else if(mode==='victory'||mode==='win'||mode==='defeat') {
      if(mode==='victory'&&b.action==='attack'&&b.move) battle(p,b);
      else outro(p,mode,mode==='defeat'?max(0,t-.14):t);
    }

    rig.spin.rotation.y=p.spin+p.swivel;
    rig.seat.rotation.set(p.pitch,0,p.roll,'YXZ');
    rig.seat.position.y=.5+p.bounce;
    rig.chest.rotation.set(p.lean,p.twist,p.bank,'YXZ');
    rig.head.rotation.set(p.nod-.71*p.lean-.58*p.pitch,
      p.turn-.65*(p.twist+p.swivel),p.tilt-.67*(p.bank+p.roll),'YXZ');
    p.left.solve(p.hands,p.tap);
    p.right.solve(p.hands,p.tap);
    legs(rig,1,p,speed,time,!attacking);
    legs(rig,-1,p,speed,time,!attacking);
    notice(mode,t);
  };
}
