// Employee combat acting. Each strike has a loaded silhouette, contact and a
// finish. Interpolate wrist targets, solve elbows, then aim the cutting edge.
// All distances in metres, authored rotations in degrees.
import * as T from 'three';
import {mat} from './rig.js';
import * as motion from './motion.js';

const D = Math.PI / 180, sq=x=>x*x, clamp=x=>Math.max(0,Math.min(x,1));
const mix = (x,y,a) => x + (y-x)*a;
const smooth = (start,end,x) => { const u=clamp((x-start)/(end-start)); return u*u*(3-2*u); };
const euler = new T.Euler(), basis = new T.Matrix4();
const right = new T.Vector3(), up = new T.Vector3(), back = new T.Vector3();
const target = new T.Vector3(), aim = new T.Vector3(), helper = new T.Vector3();
const aq = new T.Quaternion(), fq = new T.Quaternion(), q = new T.Quaternion();
const neutralR = new T.Quaternion(), neutralL = new T.Quaternion();

function turn(bone,x,y,z,k=1) {
  q.setFromEuler(euler.set(x*D,y*D,z*D,'YXZ'));
  bone.quaternion.slerp(q,k);
}

// Two-bone IK. The requested endpoint is relative to the shoulder but
// expressed in the body's coordinate frame. The elbow points away from
// the breastplate, even when a swing crosses the chest.
function arm(r,side,k,orientation=null,px=.78,py=-.84,pz=.75) {
  const a=r['arm'+side], b=r['fore'+side], c=r['hand'+side];
  const reach=Math.max(.05,Math.min(.6097,target.length()));
  const fore=.295, upper=.315;
  const along=(upper*upper-fore*fore+reach*reach)/(2*reach);
  const offset=Math.sqrt(Math.max(0,upper*upper-along*along));
  const bend=Math.acos((reach*reach-fore*fore-upper*upper)/(2*fore*upper));
  target.normalize();
  back.set(side==='R'? px : -px,py,pz);
  back.addScaledVector(target,-back.dot(target)).normalize();
  up.copy(target).multiplyScalar(-along).addScaledVector(back,-offset).normalize();
  right.crossVectors(up,back).normalize();
  back.crossVectors(right,up);
  aq.setFromRotationMatrix(basis.makeBasis(right,up,back));
  // Local upper arm vs chest, local forearm curls in one plane.
  a.quaternion.slerp(q.copy(r.chest.quaternion).invert().multiply(aq),k);
  fq.setFromEuler(euler.set(bend,0,0,'XYZ'));
  b.quaternion.slerp(fq,k);
  if (orientation) {
    q.setFromEuler(euler.set(orientation.x*D,orientation.y*D,orientation.z*D,'YXZ'));
    // Blending at the wrist instead of the weapon would double the motion
    // through the elbow and shoulder. Blend the blade in body space.
    if (k<1) {
      if (side==='R' && r.guardAim) {
        // Degree paths control which side of the body the blade passes.
        // A shortest quaternion path can reverse when the hilt crosses 180°.
        const g=r.guardAim;
        q.setFromEuler(euler.set(mix(g.x,orientation.x*D,k),
          mix(g.y,orientation.y*D,k),mix(g.z,orientation.z*D,k),'YXZ'));
        q.premultiply(fq.copy(r.body.quaternion).invert().slerp(aq.identity(),k));
      } else q.slerp(side==='R'?neutralR:neutralL,1-k);
    }
    c.quaternion.copy(r.chest.quaternion).multiply(a.quaternion)
      .multiply(b.quaternion).invert().multiply(q);
  } else turn(c,-10,0,side==='R'? 5 : -5,k);
}

// chest pitch/yaw/bank, hip height & z, wrist offsets and blade angles.
const key = (chest,y,z,R,blade,L) => ({chest,y,z,R,blade,L});
const slash = [
  key([-8,-53,-10],.865,.09,[.44,.12,.14],[24,-134,55],[-.09,-.14,-.48]),
  key([-18,31,3],.818,-.18,[.08,-.025,-.60],[-4,8,78],[-.29,-.24,.32]),
  key([-23,63,12],.797,-.21,[-.33,-.23,-.35],[-13,111,112],[-.29,-.31,.21])
];
const backhand = [
  key([-18,52,11],.814,-.05,[-.39,-.17,-.35],[5,97,-105],[-.20,-.40,.23]),
  key([-12,25,-5],.855,-.18,[.07,-.045,-.59],[3,11,-83],[-.17,-.26,.36]),
  key([1,-40,-18],.915,-.12,[.53,.18,-.12],[37,-94,-58],[-.02,-.27,-.40])
];
const slam = [
  key([10,-28,-8],.951,.065,[.06,.49,.04],[121,-8,3],[-.11,-.02,-.50]),
  key([-19,24,4],.805,-.165,[.05,.075,-.594],[-5,10,0],[-.29,-.22,.32]),
  key([-38,36,6],.764,-.20,[.02,-.31,-.49],[-16,8,4],[-.31,.10,.45])
];
const thrust = [
  key([-9,-54,4],.797,.125,[.11,-.20,-.21],[4,9,-15],[-.03,-.07,-.598]),
  key([-21,52,6],.766,-.25,[.025,.02,-.61],[1,11,5],[-.20,.03,.54]),
  key([-23,53,7],.763,-.25,[.025,-.035,-.608],[-4,10,6],[-.21,-.06,.54])
];
const spin = [
  key([-18,-36,-12],.786,.034,[.435,-.17,-.26],[7,-100,79],[-.18,-.09,-.44]),
  key([-9,8,4],.879,-.08,[.02,-.06,-.601],[1,9,90],[-.13,-.1,.55]),
  key([-21,-34,-6],.826,-.12,[.26,-.24,-.38],[-16,-40,90],[-.20,-.27,-.33])
];
const guard = [
  key([-19,33,8],.828,-.03,[.13,-.09,-.455],[12,90,0],[.035,-.10,-.4]),
  key([-20,44,5],.791,-.199,[.03,-.05,-.59],[4,16,18],[-.19,-.32,.27]),
  key([-13,49,10],.824,-.157,[-.14,-.18,-.52],[-7,43,28],[-.24,-.25,.25])
];
const cast = [
  key([7,-40,-5],.906,.065,[.22,.23,-.31],[60,-54,45],[-.14,-.08,-.49]),
  key([-16,22,4],.828,-.164,[.09,.105,-.572],[1,10,0],[-.29,-.22,.10]),
  key([-10,30,14],.853,-.14,[.12,.20,-.36],[32,-4,19],[-.24,-.32,.03])
];
const castKeys = [
  key([-16,8,2],.88,.03,[.20,-.16,-.39],[0,90,-90],[.09,.15,-.45]),
  key([-18,14,5],.834,-.084,[.12,-.19,-.45],[3,90,-90],[.10,-.085,-.50]),
  key([-7,18,9],.876,-.035,[.14,-.10,-.40],[0,79,-74],[-.015,.04,-.395])
];
const styles = {slash,backhand,slam,thrust,spin,cast,guard,leap:slam};


// Bespoke grip and posture variants. A pose still belongs to its base attack
// family, so a player's read of the timing carries over to the next duel.
const penPoint = [
  key([-12,-63,-7],.76,.101,[.16,-.21,-.20],[6,10,-4],[-.055,.08,-.57]),
  key([-19,60,6],.728,-.27,[.045,.038,-.609],[2,1,1],[-.21,.24,.514]),
  key([-20,56,3],.737,-.27,[.03,.021,-.608],[0,1,4],[-.19,.16,.531])
];
const invoice = [
  key([-7,-26,-8],.866,.12,[.13,-.05,-.21],[42,-24,-13],[.09,.18,-.32]),
  key([-13,29,9],.88,-.21,[.04,.02,-.598],[3,11,14],[-.385,.158,.348]),
  key([-31,47,13],.753,-.23,[.02,-.14,-.58],[-15,9,-7],[-.26,.208,.36])
];
const drive = [
  key([-16,-53,-8],.921,.046,[.186,.212,-.341],[138,-74,0],[.44,.155,.04]),
  key([-23,3,2],.839,-.188,[-.17,-.167,-.486],[-4,3,12],[.35,-.15,-.42]),
  key([2,57,15],.927,-.107,[-.419,.21,-.20],[47,124,-21],[.04,.10,-.488])
];
const chip = [
  key([-22,-47,-16],.86,.05,[.134,.01,-.294],[32,-132,45],[.44,.033,-.02]),
  drive[1],
  key([-17,44,16],.846,-.13,[-.353,.085,-.36],[23,116,-12],[.06,-.02,-.53])
];
const ruling = [
  key([13,-17,-11],.932,.044,[.038,.53,-.12],[112,-16,13],[-.16,.07,-.554]),
  slam[1],
  key([-44,23,15],.724,-.235,[.055,-.333,-.47],[-22,13,-8],[-.39,.175,.25])
];
const sever = [
  key([-21,62,9],.745,-.094,[-.371,-.23,-.31],[-4,98,-91],[-.18,-.34,.32]),
  key([-19,28,-11],.73,-.27,[.035,.031,-.594],[1,7,-123],[-.29,-.18,.45]),
  key([-1,-41,-17],.809,-.105,[.471,.265,-.21],[48,-86,-78],[-.17,-.34,-.25])
];
const halfSword = [
  key([-6,-21,-8],.884,.033,[-.104,-.134,-.348],[36,56,8],[.17,-.15,-.21]),
  key([-21,8,5],.801,-.15,[-.126,-.026,-.495],[10,6,-8],[.17,-.21,-.33]),
  key([-26,23,6],.795,-.18,[-.21,-.13,-.489],[-7,34,18],[.15,-.18,-.44])
];
const vote = [
  key([4,-8,-2],.921,.06,[-.143,.402,-.255],[136,3,0],[.21,.33,-.20]),
  key([-17,5,1],.837,-.19,[-.157,.005,-.52],[-2,3,2],[.31,.03,-.40]),
  key([-29,12,7],.767,-.20,[-.182,-.22,-.41],[-18,4,0],[.26,-.19,-.35])
];
const signature = [
  {thrust:invoice},
  {slam:drive,slash:chip,leap:drive},
  {thrust:penPoint},
  {cast:castKeys},
  {slam:ruling},
  {guard},
  {backhand:sever},
  {guard:halfSword,slam:vote,leap:vote}
];

// Reach from the opposite shoulder to a point in prop space. Work in the
// body frame instead of calling getWorldPosition for every moving joint.
const bladeQ=new T.Quaternion();
function propTarget(r,x,y,z) {
  bladeQ.copy(r.chest.quaternion).multiply(r.armR.quaternion)
    .multiply(r.foreR.quaternion).multiply(r.handR.quaternion);
  target.copy(r.handR.position).applyQuaternion(r.foreR.quaternion)
    .add(r.foreR.position).applyQuaternion(r.armR.quaternion)
    .add(r.armR.position).sub(r.armL.position).applyQuaternion(r.chest.quaternion)
    .add(helper.set(x,y-.092,z).applyQuaternion(bladeQ));
}
function doubleGrip(frames) {
  return frames===drive || frames===chip || frames===vote || frames===halfSword;
}
function pullWithinReach(r) {
  // The outside arm limits how far a two-handed swing can follow through.
  // Keep the authored strike direction but move the hilt toward that shoulder.
  bladeQ.setFromEuler(euler.set(aim.x*D,aim.y*D,aim.z*D,'YXZ'));
  helper.subVectors(r.armR.position,r.armL.position).applyQuaternion(r.chest.quaternion)
    .add(back.set(0,0,.113).applyQuaternion(bladeQ)).add(target);
  const length=helper.length();
  if (length>.605) target.addScaledVector(helper,.605/length-1);
}
function offhand(r,frames,k,u,finish) {
  if (doubleGrip(frames)) {
    // One fist of separation from the dominant hand along the grip.
    propTarget(r,0,.092,.113);
    arm(r,'L',k,aim,1,-1,.37);
  } else if (frames===castKeys) {
    // Descend onto the keyboard, then rebound from the switch.
    const lift=finish?u:1-u;
    propTarget(r,-.206-.185*lift,.048,-.499);
    arm(r,'L',k,aim.set(0,5,5),1,-.35,.57);
  } else {
    arm(r,'L',k);
  }
}

function vec(out,x,y,t) {
  return out.set(mix(x[0],y[0],t),mix(x[1],y[1],t),mix(x[2],y[2],t));
}
function step(r,side,k,x,z,lift=0,pitch=0,yaw=0,bend=0) {
  if (!motion.plant) return;
  const foot=r['stance'+side];
  if (foot && k<1) {
    x=mix(foot.x,x,k); z=mix(foot.z,z,k);
    lift=mix(foot.y,lift,k); pitch=mix(foot.pitch,pitch,k);
    yaw=mix(foot.yaw,yaw,k); bend=mix(foot.bend,bend,k);
  }
  motion.plant(r,side,x,z,lift,pitch,yaw,bend);
}

function attack(r,p,f,prepare=0) {
  const strike=f.enemy.strike||{}, style=prepare?'thrust':strike.style;
  const frames = signature[p.id]?.[style] || styles[style] || slash;
  const wind = f.enemy.windup || strike.windup || f.d*.5;
  const t=prepare?-wind:f.t-wind, recovery=Math.max(.06,f.d-wind);
  const finish=t>=0;
  const start=frames[finish?1:0], end=frames[finish?2:1];
  const progress=prepare?0:f.t/wind;
  const leadIn=p.id===2 && style==='thrust' && strike.lunge>1.5 ? r.pressure||0 : 0;
  const k=prepare || mix(leadIn,1,smooth(0,Math.min(.16,.395*wind),f.t))*(1-smooth(.39,1,t/recovery));
  const release=Math.min(.51*wind,style==='leap'?.18:.135);
  const sw=clamp(1+t/release), overswing=clamp(t/Math.min(.132,.45*recovery));
  const u=finish ? 1-sq(1-overswing) : sq(sw);
  const taut = smooth(.31,.9,progress)*(1-sw);
  const spinMove=style==='spin', jump=style==='leap';
  // Spin crosses the target on the first full turn. In the air the
  // trailing knee folds while the leading foot seeks the landing.
  const turnStart=Math.max(.19*wind,wind-.38);
  const pivot=spinMove?smooth(turnStart,wind,f.t):0;
  const spinAngle=spinMove ? -45*smooth(.0,.28,progress)+405*pivot : 0;
  const twirl=4*pivot*(1-pivot);
  const air=jump?clamp((progress-.20)/.80):0;
  const altitude=4*air*(1-air);
  const dip=jump?smooth(0,.18,progress)*(1-smooth(.18,.35,progress)):0;
  const high=p.id===0?.68:p.id===6?1.08:.85;
  const height=mix(start.y,end.y,u)-.035*taut+altitude*high-.245*dip+.065*twirl;
  r.body.position.lerp(helper.set(0,height,mix(start.z,end.z,u)),k);
  turn(r.body,0,0,0,k);
  r.body.rotateY(spinAngle*D);
  vec(helper,start.chest,end.chest,u);
  const lean=helper.x-6*dip, twist=helper.y*(1+.09*taut), bank=helper.z;
  turn(r.hips,0,twist*.28,bank*.15,k);
  turn(r.chest,lean,twist,bank,k);
  turn(r.neck,-lean*.4,-twist*.35,-bank*.33,k);
  turn(r.head,4-lean*.44,-twist*.49,-bank*.36,k);
  vec(target,start.R,end.R,u);
  vec(aim,start.blade,end.blade,u);
  aim.x+=(frames===castKeys?0:7)*taut;
  if (p.id===0) { // Pip strains to keep the clipboard still.
    aim.z+=4*Math.sin(38*f.t)*(1-sw);
  }
  if (doubleGrip(frames)) pullWithinReach(r);
  arm(r,'R',k,aim);
  vec(target,start.L,end.L,u);
  offhand(r,frames,k,u,finish);
  const lunge=style==='thrust' || (strike.lunge||0)>1.5;
  const lead=mix(.19,frames===penPoint?.62:lunge?.52:.38,smooth(-release-.06,.01,t));
  if (spinMove) {
    // Turn over the trailing toe. The outside foot travels with the hips.
    const a=(spinAngle-(pivot>.5?360:0))*D,c=Math.cos(a),s=Math.sin(a);
    const drag=.237-.20*twirl, x=-.263+.16*twirl;
    step(r,'R',k,.244*c-lead*s,-lead*c-.244*s,.22*twirl,-.64*twirl,a-.105,a-.23);
    step(r,'L',k,x*c+drag*s,drag*c-x*s,0,-.42*twirl-.43*u,a+.62,a+.63);
  } else {
    step(r,'R',k,.244,-lead,altitude*(high+.30),-.19*altitude,-.105,-.23);
    step(r,'L',k,-.263,.237,altitude*(high+.21),-.43*u-.59*altitude,.62,.63);
  }
}

export function build(r,p) {
  // A glowing can of overtime. Grip centre matches the knuckles.
  const drink=r.drink=new T.Group();
  drink.userData.dynamic=true;
  drink.name='Second shift';
  r.handL.add(drink);
  drink.position.y=-.092;
  const silver=mat('#d5eaff',.65,.3);
  const tonic=mat('#40eedc',.0,.3,'#1ecfbc');
  function ring(y,h,r1,r2,m) {
    const item=new T.Mesh(new T.CylinderGeometry(r2,r1,h,16),m);
    item.rotation.x=-Math.PI*.5;
    item.position.z=-y;
    drink.add(item);
  }
  ring(0,.162,.036,.036,tonic);
  ring(-.002,.077,.037,.037,mat(p.ink));
  ring(.084,.012,.036,.031,silver);
  ring(.092,.005,.033,.033,silver);
  ring(-.083,.006,.034,.034,silver);
  const tab=new T.Mesh(new T.TorusGeometry(.009,.0025,4,12),silver);
  tab.scale.y=1.5;
  tab.position.z=-.097;
  drink.add(tab);
  drink.visible=false;
}

function heal(r,p,f) {
  const t=f.u;
  const k=smooth(0,.22,t)*(1-smooth(.8,1,t));
  const sip=smooth(.09,.42,t)*(1-smooth(.71,.92,t));
  const swallow=Math.sin(t*38)*sip;
  turn(r.chest,6*sip,-8*k,-4,k);
  turn(r.neck,10*sip,-6,3,k);
  turn(r.head,14*sip+1.8*swallow,1,0,k);
  target.set(.19,-.42,.04);
  arm(r,'R',k,aim.set(-17,-74,-23),1,-.35,1);
  // Match the rim to the lower lip, including the swallowing motion.
  aim.set(91+109*sip,0,90);
  q.setFromEuler(euler.set(aim.x*D,0,aim.z*D,'YXZ'));
  target.set(0,.051,-.141).applyQuaternion(r.head.quaternion).add(r.head.position)
    .applyQuaternion(r.neck.quaternion).add(r.neck.position).sub(r.armL.position)
    .applyQuaternion(r.chest.quaternion)
    .sub(helper.set(0,-.092,-.095).applyQuaternion(q))
    .lerp(helper.set(.038,-.14,-.34),1-sip);
  arm(r,'L',k,aim,.80,-.47,-.96);
  r.drink.visible=t>.032 && t<.962;
  r.drink.scale.setScalar(smooth(.03,.11,t)*(1-smooth(.88,.965,t)));
}
function react(r,p,f) {
  const t=f.u, blast=smooth(.32,.52,t), k=smooth(.14,.55,t)*(1-smooth(.89,1,t));
  const tremor=2*Math.sin(f.time*27+p.id);
  turn(r.chest,8+tremor, -29, -7,k);
  turn(r.head,19+5*blast,25,6,k);
  target.set(.13,-.38,.26);
  arm(r,'R',k,aim.set(-19,-93,20));
  target.set(.18,.29,-.245);
  arm(r,'L',k,aim.set(18,15,73),1,-.1,-.45);
  r.body.position.lerp(helper.set(0,.807,.084),k);
  step(r,'R',k,.29,.26,0,0,-.7,-.56);
  step(r,'L',k,-.23,-.23,0,0,.2,.3);
}
function stun(r,p,f) {
  const flail=f.enemy.pullTimer>0?Math.sin(Math.PI*clamp(f.enemy.pullTimer/.3)):0;
  const k=Math.max(flail,smooth(0,.055,f.t)*(1-smooth(.34,1,f.u)));
  const s=p.id%2===0?-1:1;
  turn(r.chest,23,-23*s,13*s,k);
  turn(r.head,22,-8*s,4*s,k);
  target.set(.415,-.19+flail*.45,-.24);
  arm(r,'R',k,aim.set(27,-82,27));
  target.set(-.44,.05+flail*.23,-.30);
  arm(r,'L',k);
  r.body.position.z+=.085*k;
  r.body.position.y-=.046*k;
  if (flail>0) {
    turn(r.thighR,-40,-12,15,flail);
    turn(r.thighL,58,28,-16,flail);
    turn(r.shinL,-104,0,0,flail);
    turn(r.shinR,-47,0,0,flail);
    turn(r.footL,-38,0,0,flail);
    turn(r.footR,-25,0,0,flail);
  }
}
function seated(r,p,f) {
  const t=f.t,h=p.height||1, breath=Math.sin(3*t+p.id);
  const speak=smooth(.06,.39,t)*(1-smooth(1.9,2.67,t));
  const gesture=smooth(.3,.6,t)*(1-smooth(.98,1.55,t));
  const read=1-smooth(.23,.56,t)+smooth(2.31,2.49,t)*(1-smooth(2.70,2.98,t));
  const visor=smooth(1.88,2.15,t)*(1-smooth(2.33,2.52,t));
  r.grip.visible=false;
  r.body.position.set(0,.8/h+.112,-.14);
  turn(r.body,0,0,0);
  turn(r.hips,0,0,0);
  turn(r.chest,12-19*speak+breath,3,-1);
  turn(r.neck,-4,0,0);
  turn(r.head,-7+9*speak+breath*1.35+3*gesture-18*read+5*visor,-3-15*read,-3*gesture);
  for (const side of ['R','L']) {
    const sign=side==='R'?1:-1;
    turn(r['thigh'+side],88,-9*sign,0);
    turn(r['shin'+side],-86+sign*breath*3,0,0);
    turn(r['foot'+side],-9,-6*sign,0);
    if (side==='R') {
      // Keep the layoff notice framed through the lean and the visor reveal.
      // The fist closes around its vertical edge, with the wrist behind it.
      aim.set(90-4*read+2*breath,-3*read,2*breath);
      q.setFromEuler(euler.set(aim.x*D,aim.y*D,aim.z*D,'YXZ'));
      target.set((.30-.018*read)/(p.width||1),(1.19+.021*read+.007*breath)/h,-.56/h)
        .sub(r.body.position).sub(r.chest.position)
        .sub(helper.copy(r.armR.position).applyQuaternion(r.chest.quaternion))
        .sub(helper.copy(r.grip.position).applyQuaternion(q));
      arm(r,side,1,aim,1.24,-.64,.59);
    } else {
      target.set(-.25+.18*gesture,-.15+.27*gesture,-.30);
      arm(r,side,1,null,.9,-.7,.6);
    }
  }
}
function dead(r,p,f) {
  // The last hit holds for 140 ms, then the body impacts at 1.27 s.
  const t=Math.max(0,f.t-.14)*(1.36/1.13);
  const lift=clamp(t/1.36), k=smooth(0,.145,f.t);
  const late=smooth(.4,1.36,t), flop=smooth(1.20,1.57,t);
  const bounce=t>1.36?Math.abs(Math.sin((t-1.36)*16))*Math.exp(-8*(t-1.36)):0;
  const style=(p.id%3-1);
  const y=.944+.285*Math.sin(Math.PI*lift)-.787*lift*lift+.157*bounce;
  r.body.position.lerp(helper.set(.07*style*late,y,.95*smooth(0,1.72,t)),k);
  turn(r.body,18*smooth(0,.38,t)+72*late-10*bounce,style*8*late,0,k);
  turn(r.hips,0,0,0,k);
  turn(r.chest,12*(1-late),-12*(1-late),6*style,k);
  turn(r.head,14-20*late+12*bounce,style*31*flop,3,k);
  target.set(.49,-.19-.13*flop,-.22+.169*late);
  arm(r,'R',k,aim.set(7-20*late,-80-10*late,34+56*late),.7,-.8,-.4);
  target.set(-.42,.26-.59*flop,-.3+.25*late);
  arm(r,'L',k,null,.77,-1,-.3);
  for (const side of ['R','L']) {
    const s=side==='R'?1:-1, bend=(s>0?45:22)*(1-flop)+13*bounce;
    turn(r['thigh'+side],9+bend,-s*14,s*9,k);
    turn(r['shin'+side],-15-1.41*bend,0,0,k);
    turn(r['foot'+side],-24+5*s,-8*s,0,k);
  }
}

export function animate(r,p,f) {
  if (r.drink) r.drink.visible=false;
  r.grip.visible=true;
  if(f.fresh || (f.action!=='attack' && f.action!=='move' && f.action!=='idle')) r.pressure=0;
  if(f.action==='move'||f.action==='idle') {
    if(p.id!==2) return;
    // A roll returns to idle one tick before the AI updates its lineup.
    // Iris only signals this pose during a measured approach.
    const prep=f.action==='move' ? f.state.ai?.m?.lineup||0 : 0;
    const desired=.74*smooth(0,1,prep), rate=5.5*Math.min(.04,f.dt||0);
    const last=r.pressure||0;
    r.pressure=Math.max(last-rate,Math.min(last+rate,desired));
    if(!r.pressure) return;
  }
  neutralR.copy(r.chest.quaternion).multiply(r.armR.quaternion).multiply(r.foreR.quaternion).multiply(r.handR.quaternion);
  neutralL.copy(r.chest.quaternion).multiply(r.armL.quaternion).multiply(r.foreL.quaternion).multiply(r.handL.quaternion);
  switch (f.action) {
    case 'idle': case 'move': return attack(r,p,f,r.pressure);
    case 'attack': return attack(r,p,f);
    case 'heal': return heal(r,p,f);
    case 'react': return react(r,p,f);
    case 'stun': return stun(r,p,f);
    case 'seated': return seated(r,p,f);
    case 'dead': return dead(r,p,f);
  }
}
