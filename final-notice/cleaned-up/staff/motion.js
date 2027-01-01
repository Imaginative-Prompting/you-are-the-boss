// Employee locomotion and evasion. All distances are in character space.
// The simulation owns travel and facing, even while the character is tumbling.
import * as T from 'three';

const TAU = 2 * Math.PI;
const {sin,cos,abs,max,min,hypot} = Math;
const {lerp, clamp} = T.MathUtils;
function smooth(a,b,x) {
  const t = clamp((x-a)/(b-a),0,1);
  return t*t*(3-2*t);
}
const vec = () => new T.Vector3();
const axisX = new T.Vector3(1,0,0);
const rotation = () => new T.Quaternion();
const frame = new T.Matrix4(), euler = new T.Euler();
const sideAxis=vec(), upAxis=vec(), backAxis=vec(), hip=vec();
const hipQ=rotation(), alignQ=rotation(), swingQ=rotation();

// Exact two-link IK. The plane of the knee is set independently of the toe.
// x,z are the neutral ankle position, y lifts the sole, pitch pivots about
// the grounded heel or toe. Also used for planted strikes and hit reactions.
export function plant(r,side,x,z,y=0,pitch=0,yaw=0,bend=0) {
  const out = r['stance'+side] ??= {};
  out.x=x; out.z=z; out.y=y; out.pitch=pitch; out.yaw=yaw; out.bend=bend;
  const thigh=r['thigh'+side], shin=r['shin'+side], foot=r['foot'+side];
  const pivot=pitch>0 ? .092 : -.232;
  const cp=cos(pitch), sp=sin(pitch), dz=pivot*(1-cp)+.105*sp;
  // Construct the straight leg's basis, +Y up the leg, +X along the knee hinge.
  hipQ.multiplyQuaternions(r.body.quaternion,r.hips.quaternion);
  hip.copy(thigh.position).applyQuaternion(r.hips.quaternion).add(r.hips.position);
  hip.applyQuaternion(r.body.quaternion).add(r.body.position);
  upAxis.set(hip.x-x-sin(yaw)*dz, hip.y-y-.105*cp-pivot*sp, hip.z-z-cos(yaw)*dz);
  const length=upAxis.length();
  if (length>.00001) upAxis.multiplyScalar(1/length);
  else upAxis.set(0,1,0);
  backAxis.set(sin(bend),0,cos(bend));
  sideAxis.crossVectors(upAxis,backAxis);
  if (sideAxis.lengthSq()<.00001) sideAxis.set(1,0,0);
  sideAxis.normalize();
  backAxis.crossVectors(sideAxis,upAxis);
  alignQ.setFromRotationMatrix(frame.makeBasis(sideAxis,upAxis,backAxis));

  const a=.445, b=.45, c=clamp(length,.03,a+b);
  const top=Math.acos(clamp((c*c+a*a-b*b)/(2*a*c),-1,1));
  const bot=Math.acos(clamp((c*c+b*b-a*a)/(2*b*c),-1,1));
  thigh.quaternion.copy(hipQ).invert().multiply(alignQ).multiply(swingQ.setFromAxisAngle(axisX,top));
  shin.rotation.x=-top-bot;
  foot.quaternion.copy(alignQ).multiply(swingQ.setFromAxisAngle(axisX,-bot)).invert();
  foot.quaternion.multiply(swingQ.setFromEuler(euler.set(pitch,yaw,0,'YXZ')));
}

// Each employee's rest silhouette. Stronger fighters breathe more slowly,
// hold still and settle their weight firmly between exchanges.
// height,stance,stagger,spine,turn,         sword arm x/y/z/elbow,      blade elevation/heading/roll,     off arm x/y/z/elbow,    breath
const style = [
  [.875,.19, .11,-.20,-.22,    .28,-.22, .23,1.16,    .98,-.81, .39,     .45,-.54,-.44,1.56, 5.5], // Pip, ward off a blow
  [.902,.22, .20,-.27,-.49,   -.28, .18, .53,1.22,   1.12,-1.98, .17,     .36,-.49,-.30, .97, 4.6], // Dex, carry club across shoulder
  [.906,.18,-.235,-.08, .42,   .29,-.40, .35, .65,    .27,-.50,-.41,    -.27, .67,-.62, .39, 3.7], // Iris, lunge
  [.876,.24, .13,-.18,-.26,    .45,-.19, .28, .63,    .61,-.79, .65,     .29,-.67,-.42,1.12, 3.8], // Omar, bent-knee guard
  [.940,.17, .16,-.04,-.41,    .08,-.15, .44,1.13,   1.19,-.69, .17,     .02,-.16,-.29, .57, 3.4], // Vera, high gavel
  [.886,.23,-.17,-.11, .34,    .35,-.31, .12,1.08,    .32,1.30, .21,   -.12, .07,-.46, .76, 3.7], // Cal, shield
  [.792,.23,-.23,-.32, .26,   -.18,-.31, .62, .65,   -.11,-1.12,-.62,    .26,-.41,-.40,1.29, 4.2], // Mae, crouch
  [.904,.21, .21,-.09,-.40,   -.18, .09, .46,1.22,   1.11,-.84, .62,     .39,-.18,-.37, .62, 3.0], // Noel, guard
];

const handQ=rotation(), weaponQ=rotation();
// Point the weapon in character space independent of body twist.
function aim(r,pitch,yaw,roll) {
  (r.guardAim ??= vec()).set(pitch,yaw,roll);
  handQ.copy(r.body.quaternion).multiply(r.chest.quaternion)
       .multiply(r.armR.quaternion).multiply(r.foreR.quaternion).invert();
  weaponQ.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'));
  r.handR.quaternion.copy(handQ).multiply(weaponQ);
}

function initialise(f,p) {
  const e=f.enemy;
  return {
    id:p.id, time:f.time, x:e.x, z:e.z, action:f.action, u:f.u, turn:e.yaw,
    phase:0, vx:e.vx||0, vz:e.vz||0, bank:0, tired:0
  };
}

// A step has a constant-speed contact phase. Pulling the toe up last
// gives the passing foot clearance, even for sidesteps and backpedalling.
function step(r,side,S,phase,walk,run,dx,dz,span,duty,extraBend) {
  const sign=side==='R'?1:-1;
  const contact = phase<duty;
  const u = contact ? phase/duty : (phase-duty)/(1-duty);
  const stride = contact ? .5-u : -.5 + u - 1.42*sin(u*TAU)/TAU;
  const lift = contact ? 0 : sin(Math.PI*u);
  const cycle = contact ? 0 : lift*lift;
  const arc = span*stride;
  const lateral = abs(dx);
  // Stagger the passing foot behind the weight-bearing knee on strafes.
  const guard = S[2]*(1-walk*.88)+.189*dx*lateral*walk;

  const width = lerp(S[1],.106+lateral*.116,walk);
  const x=sign*(width+cycle*.048*walk)+arc*dx*(1-.13*lateral);
  const z=sign*guard + arc*dz - cycle*lateral*walk*.069;
  const pitch = contact ? 0 : cycle*dz*walk*(.24+run*.63)*cos(3.3*u-.52);
  const yaw=-sign*(.26-walk*.17)-dx*walk*.50;
  const y=cycle*walk*(.091+run*.204);
  plant(r,side,x,z,y,pitch,yaw,-sign*(.33-walk*.22)-dx*walk*.58+extraBend);
}

function locomotion(r,p,f,m) {
  const e=f.enemy, dt=clamp(f.dt||0,0,.08), S=style[p.id]||style[0];
  // The actor can take a few frames to pivot after dashing through the
  // boss. Step relative to that visible heading throughout the turn.
  const time=f.time||0, yaw=r.root.rotation.y;
  const moving = f.action==='move' || f.action==='idle' || f.action==='dash';
  const dashing=f.action==='dash';
  const dash=dashing ? smooth(0,.2,f.u)*smooth(1,.67,f.u) : 0;
  let vx = moving ? e.vx||0 : 0;
  let vz = moving ? e.vz||0 : 0;
  if(f.state?.mode==='enter' && dt>.001 && !(vx||vz)) {
    const dx=(e.x-m.x)/dt, dz=(e.z-m.z)/dt;
    if(hypot(dx,dz)<13){vx=dx; vz=dz;}
  }
  const damping=1-Math.exp(-dt*(dashing?25:moving?17:13));
  m.vx=lerp(m.vx,vx,damping); m.vz=lerp(m.vz,vz,damping);

  const speed=hypot(m.vx,m.vz);
  const dx=speed>.001 ? (m.vx*cos(yaw)-m.vz*sin(yaw))/speed : 0;
  const dz=speed>.001 ? (m.vz*cos(yaw)+m.vx*sin(yaw))/speed : -1;
  const walk=smooth(.03,1.88,speed);
  const run=smooth(1.75,6.5,speed);
  // Contact ends when the ground has moved the width of a stride.
  // Faster sprints lengthen the airborne part of the cycle.
  const hz=min(3.06,.96+speed*.30);
  const duty=clamp(.727*hz/max(.01,speed),.266,.56);
  const span=min(.744,speed*duty/hz);
  m.phase=(m.phase+dt*hz*smooth(.02,.52,speed))%1;
  const theta=m.phase*TAU;
  const beat=cos(theta-duty*Math.PI);
  const swing=-sin(theta-duty*Math.PI)*walk;
  const bounce=-cos(theta*2-duty*TAU)*walk;
  const angle=yaw-(m.turn??yaw);
  const turn=dt>0?clamp(Math.atan2(sin(angle),cos(angle))/dt,-6,6):0;
  m.bank=lerp(m.bank,turn,1-Math.exp(-dt*9));
  const stamina=(e.stamina??100)/(e.maxStamina||100);
  m.tired=lerp(m.tired,smooth(.275,.119,stamina),1-Math.exp(-dt*11));
  const tired=m.tired, pant=sin(time*9.1+p.id);
  const breath=lerp(sin(time*S[16]+p.id*2.7),pant,tired);
  const sway=sin(time*2.1+p.id*2.7);
  const strain=tired*(1-walk*.45);
  const lean=walk*(.09+.17*run)+.10*dash;
  const twist=swing*(.11+.18*run);
  const bob=breath*(.008+.014*strain)+bounce*(.025+run*.019);

  r.body.position.set(.019*sway*(1-walk)+.026*beat*walk,
    lerp(S[0],.904-run*.038,walk)+bob-.076*strain-.102*dash, 0);
  r.body.rotation.set(dz*lean*.62, -.19*dx*walk, -dx*lean*.56 + m.bank*.016);
  r.hips.rotation.set(0, -.15*S[2] + twist*.50, -.042*beat*walk);
  step(r,'R',S,m.phase,walk,run,dx,dz,span,duty,m.bank*.019);
  step(r,'L',S,(m.phase+.5)%1,walk,run,dx,dz,span,duty,m.bank*.019);

  const spine=S[3]*(1-.38*walk)-strain*.28+breath*(.015+.04*strain);
  r.chest.rotation.set(spine + dz*lean*.38,
    S[4]*(1-.40*walk)-twist+.036*sway,-dx*lean*.44-.065*beat*walk);
  const lookingUp=f.state?.phase===2 ? .20 : 0;
  r.neck.rotation.x=-.48*spine-.19*dz*lean;
  r.head.rotation.set(-.45*spine-.61*dz*lean-.056 +lookingUp-.14*strain,
    -r.body.rotation.y-r.chest.rotation.y-m.bank*.02,
    -r.chest.rotation.z*.7-r.body.rotation.z*.55+.036*sway);

  const pump=swing*(.17+.31*run);
  r.armR.rotation.set(S[5]-pump*.48-.22*dash,S[6],S[7]+.08*walk);
  r.foreR.rotation.set(S[8]+.05*breath+.07*walk-.26*strain,0,0);
  r.armL.rotation.set(S[12]+pump+.15*dash-.43*strain,S[13],S[14]-.11*walk-.32*dash);
  r.foreL.rotation.set(S[15]+.24*run-.48*strain,.08*sway,0);
  r.handL.rotation.set(.04,0,.10);
  const height=S[9]+.028*breath+.042*sway+(.09*bounce-.11*swing)*run-(p.id===6?.065:.22)*strain;
  aim(r,height,S[10] + twist*.45 + .035*sway,S[11]-.14*dx*walk);
}

const tumbleQ=rotation(), blendQ=rotation(), contactPoint=vec();
function blend(joint,u,x,y=0,z=0) {
  joint.quaternion.slerp(blendQ.setFromEuler(euler.set(x,y,z,'XYZ')),u);
}

const torsoQ=rotation(), wrist=vec(), reach=vec();
// Grip targets for the elevator close-ups. Solve in root space relative to
// the moving waist, keeping both hands on an object through the stride.
function carry(r,side,k,x,y,z,pitch,yaw,roll) {
  const right=side==='R';
  const arm=right?r.armR:r.armL, fore=right?r.foreR:r.foreL, hand=right?r.handR:r.handL;
  torsoQ.multiplyQuaternions(r.body.quaternion,r.chest.quaternion);
  weaponQ.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'));
  wrist.set(0,.092,0).applyQuaternion(weaponQ);
  hip.copy(arm.position).applyQuaternion(r.chest.quaternion).add(r.chest.position).applyQuaternion(r.body.quaternion);
  reach.set(x,y,z).add(wrist).sub(hip);
  const d=clamp(reach.length(),.05,.60985);
  upAxis.copy(reach).normalize().negate();
  backAxis.set(right?.84:-.84,-.77,.86);
  sideAxis.crossVectors(upAxis,backAxis).normalize();
  backAxis.crossVectors(sideAxis,upAxis);
  alignQ.setFromRotationMatrix(frame.makeBasis(sideAxis,upAxis,backAxis));
  const a=.315,b=.295;
  const elbow=Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1));
  const shoulder=Math.acos(clamp((d*d+a*a-b*b)/(2*a*d),-1,1));
  alignQ.multiply(swingQ.setFromAxisAngle(axisX,-shoulder));
  arm.quaternion.slerp(torsoQ.invert().multiply(alignQ),k);
  fore.quaternion.slerp(swingQ.setFromAxisAngle(axisX,elbow),k);
  alignQ.multiply(swingQ).invert().multiply(weaponQ);
  if (right) {
    // Rotate the grip around its shaft. The fist can follow the forearm
    // while the broad face of the weapon stays oriented toward the lens.
    reach.set(0,1,0).applyQuaternion(handQ.copy(alignQ).invert());
    const twist=clamp(-reach.x/(.76+max(0,reach.y)),-1,1)*1.36;
    // Interpolate the blade in root space to avoid the long tip dipping
    // into the ground as shoulder, elbow, and wrist all change axes.
    const from=r.guardAim;
    const dz=roll-from.z, dy=yaw-from.y;
    weaponQ.setFromEuler(euler.set(lerp(from.x,pitch,k)+.19*sin(Math.PI*k),
      from.y+k*dy,from.z+k*(dz+twist),'YXZ'));
    handQ.copy(r.body.quaternion).multiply(r.chest.quaternion)
      .multiply(arm.quaternion).multiply(fore.quaternion).invert();
    hand.quaternion.copy(handQ).multiply(weaponQ);
    r.grip.rotation.z=-twist*k;
  } else hand.quaternion.slerp(alignQ,k);
}

function portrait(r,k,bust,turn,tilt,pitch,yaw,roll) {
  torsoQ.setFromEuler(euler.set(bust,turn,tilt,'YXZ'));
  r.chest.quaternion.slerp(blendQ.copy(r.body.quaternion).invert().multiply(torsoQ),k);
  handQ.setFromEuler(euler.set(pitch,yaw,roll,'YXZ'));
  blend(r.neck,k,(pitch-bust)*.42,(yaw-turn)*.26,roll*.18);
  r.head.quaternion.slerp(torsoQ.multiply(r.neck.quaternion).invert().multiply(handQ),k);
}

function entrance(r,p,f) {
  const t=f.t;
  const k=smooth(1.91,1.34,t);
  if(!k) return;
  const wind=smooth(.39,.82,t), snap=smooth(.87,1.17,t), finish=smooth(1.23,1.56,t);
  // Keep the larger tools close to the body until the lift has opened.
  const clear=smooth(.26,.54,t);
  const lift=sin(t*10+p.id)*.014;
  const beat=sin(r.motion.phase*TAU);
  switch(p.id) {
    case 0: { // Read the last bullet. Realize who wrote it.
      const flinch=smooth(.64,.92,t)-.45*finish;
      const open=smooth(1.07,1.48,t);
      portrait(r,k,-.16+.08*flinch,-.06-.23*open,.03*beat,
        -.27+.29*flinch,.08-.19*wind+.18*snap,.05-.18*flinch);
      carry(r,'R',k,.49,.13+.025*flinch+lift,-.345-.08*open,
        .13+.055*flinch+.74*open,1.54-2.3*open,-.13+.45*open);
      carry(r,'L',k,-.48+.04*open,.16+.07*flinch+.14*open+lift,-.35+.02*open,
        .36,-.89,.24);
      break;
    }
    case 1: { // Drag the driver behind him, flip it up like a trophy.
      const flick=smooth(.83,1.21,t);
      portrait(r,k,-.04-.12*flick,-.38+.09*beat,.08,
        .08-.18*snap,-.18+.13*snap,.21-.17*finish);
      carry(r,'R',k,.188+.245*clear+.10*sin(flick*Math.PI),.012+.27*flick+lift,-.22+.37*clear-.43*flick,
        -.515+1.615*flick,-2.02-.88*clear+1.01*flick,.1+.24*flick);
      carry(r,'L',k,-.32,-.01+.19*wind-.16*flick,-.35-.09*beat,.41,.08,-.23);
      break;
    }
    case 2: { // A portrait measured at arm's length, then a line drawn through it.
      portrait(r,k,-.09,.16+.18*snap,-.07,
        -.035,.13-.29*wind+.11*snap,-.22+.19*snap);
      carry(r,'R',k,.29-.07*wind+.16*snap,.12+.13*wind+lift,-.28-.2*clear-.07*wind,
        1.43-.21*wind-.93*snap,-1.48+1.06*clear+.39*wind-.15*snap,.22-.35*wind);
      carry(r,'L',k,-.4-.26*snap,-.08+.11*wind,.11+.08*beat,.21,.04,-.38);
      break;
    }
    case 3: { // Type, hesitate, slam Return.
      const hit=smooth(.96,1.06,t), ready=smooth(1.12,1.42,t);
      const tap=.05*sin(t*37)*(1-wind);
      portrait(r,k,-.18-.08*hit,.08-.26*ready,.025*beat,-.24+.22*hit,-.12,.08-.14*hit);
      carry(r,'R',k,.53,.14+.08*ready+lift,-.34-.06*clear,.06+.54*ready,1.56-2.24*ready,1.29-.72*ready);
      // Keep the typing wrist in line with its sleeve. Pull clear of the keys
      // as the right arm raises them, then let the forearm follow through.
      const pull=smooth(1.09,1.24,t);
      carry(r,'L',k,-.17-.08*sin(t*11)-.28*pull,.285+tap+.30*wind-.309*hit+.12*pull,
        -.42+.23*pull,1.4,-.67,.24);
      r.handL.quaternion.slerp(blendQ.identity(),.56*k);
      break;
    }
    case 4: { // Inspect the gavel, then pass judgment with a nod.
      const verdict=smooth(1.05,1.19,t)-smooth(1.19,1.42,t);
      portrait(r,k,-.04,-.17-.13*wind,.025,.034-.14*verdict,-.27+.21*wind,.12-.09*wind);
      carry(r,'R',k,.43+.06*wind,.09+.12*wind+lift,-.16-.19*clear,
        1.36-.85*clear+.56*wind-.34*verdict,-1.41+.93*clear-.48*wind,.11+.45*wind-.57*verdict);
      carry(r,'L',k,-.33,-.10+.08*beat,.03-.12*beat,.11,.08,-.06);
      break;
    }
    case 5: { // Check the time. Bring the briefcase between us.
      portrait(r,k,-.13,-.14+.46*snap,.05*beat,-.23+.22*wind,.24-.14*snap,-.12+.09*wind);
      carry(r,'R',k,.45-.16*snap,.09+.13*snap+lift,-.13-.34*snap,
        -.93+1.29*snap,-1.68+1.33*snap,-.20-1.21*snap);
      carry(r,'L',k,.04-.43*snap,.38-.45*snap,-.35+.42*snap,.62,.21,.88);
      break;
    }
    case 6: { // Present the shears for the cut.
      const cross=smooth(.52,.90,t), slash=smooth(1.01,1.23,t);
      portrait(r,k,-.23,.10+.21*cross-.53*slash,-.10,
        -.13+.12*wind,-.17+.12*slash,-.16+.26*cross);
      carry(r,'R',k,.45-.10*cross+.29*slash,.11+.09*cross-.15*slash+lift,-.20-.17*clear-.14*cross,
        1.25-.39*clear+.17*cross-.89*slash,-1.36+.30*clear+.47*cross-.72*slash,1.01-.06*cross-.19*slash);
      carry(r,'L',k,-.33-.11*cross,.13+.14*slash,-.35+.15*beat,.19,-.05,-.24);
      break;
    }
    case 7: { // A solemn salute. The last duelist accepts the challenge.
      const raise=smooth(.37,.85,t), lower=smooth(1.03,1.48,t);
      portrait(r,k,-.045,-.08-.20*lower,0,-.17+.14*raise,0,.02);
      carry(r,'R',k,.41-.02*raise+.10*lower,.06+.14*raise-.10*lower+lift,-.13-.29*clear,
        1.33-.41*clear+.61*raise-.53*lower,-1.36+.67*clear+.53*raise-.92*lower,.56+.69*raise-.71*lower);
      carry(r,'L',k,-.05-.34*lower,.34-.39*lower,-.23+.25*lower,.76,.11,.53);
      break;
    }
  }
}

function slideFoot(r,side,k,lead,dx,dz,lift,deep) {
  const stance=r['stance'+side];
  const sign=side==='R'?1:-1;
  const stride=(lead?.34:-.51)*(deep?1.10:1);
  const x=sign*.16+stride*dx;
  const z=sign*.06+stride*dz;
  const pitch=lead ? .18*lift : -.41*(1+lift);
  const yaw=-sign*.23-dx*(lead?.83:.40);
  plant(r,side,lerp(stance.x,x,k),lerp(stance.z,z,k),
    lerp(stance.y,lift*(lead?.12:.024),k),lerp(stance.pitch,pitch,k),
    lerp(stance.yaw,yaw,k),lerp(stance.bend,yaw*.82,k));
}

// One committed drive on the lead leg. A learned sidestep reads differently
// from a gap closer: shoulders duck away from the blow, forearm shields face.
function dash(r,p,f) {
  const u=f.u, e=f.enemy, yaw=e.yaw||0;
  const vx=e.rollX??0, vz=e.rollZ??0;
  const dx=vx*cos(yaw)-vz*sin(yaw);
  const dz=vx*sin(yaw)+vz*cos(yaw);
  const right=abs(dx)>.13 ? dx>0 : p.id%2===0;
  const read=e.readStep;
  const k=smooth(0,read?.19:.28,u)*smooth(1,.64,u);
  const air=sin(Math.PI*smooth(.14,.72,u));
  const preload=smooth(0,.1,u)*smooth(.38,.12,u);
  r.body.position.x=lerp(r.body.position.x,dx*.066,k);
  r.body.position.y=lerp(r.body.position.y,read?.642:.718,k)-.065*preload+.044*air;
  r.body.position.z=lerp(r.body.position.z,dz*.063,k);
  blend(r.body,k,dz*.13,-dx*.22,-dx*.13);
  blend(r.hips,k,0,-dx*.12,0);
  slideFoot(r,'R',k,right,dx,dz,air,read);
  slideFoot(r,'L',k,!right,dx,dz,air,read);
  if(read) {
    portrait(r,k,-.47+.14*dz,-.51-.17*dx,-.39*dx,-.04,-dx*.15,-dx*.2);
    carry(r,'R',k,.61-.06*dx,.05-.14*dz,.17-.16*dz,.13,-1.94+.1*dx,.61);
    carry(r,'L',k,-.09,.42,-.58,1.04,.14,.57);
  } else {
    portrait(r,k,-.24+.17*dz,-.39-.23*dx,-.31*dx,-.01,-dx*.12,-dx*.15);
    carry(r,'R',k,.48-.12*dx,.05,.12-.15*dz,.25,-1.41-.48*dx,.55);
    carry(r,'L',k,-.35+.08*dx,.18,-.55,.46,.34,.04);
  }
}

// Lowest point of each contact sphere relative to the pelvis. Solving the
// support height lets even diagonal and reverse rolls travel over a shoulder.
function support(r,bone,y,z,radius) {
  contactPoint.set(0,y,z);
  while(bone!==r.body) {
    contactPoint.applyQuaternion(bone.quaternion).add(bone.position);
    bone=bone.parent;
  }
  return radius-contactPoint.applyQuaternion(r.body.quaternion).y;
}

function roll(r,p,f) {
  const u=f.u, e=f.enemy;
  const vx=e.rollX||0, vz=e.rollZ||0, yaw=e.yaw||0;
  const dx=vx*cos(yaw)-vz*sin(yaw);
  const dz=vx*sin(yaw)+vz*cos(yaw);
  const direction=dz>.02 ? -1:1;
  const heading=dx||dz ? Math.atan2(-dx*direction,-dz*direction) : 0;
  const tuck=smooth(0,.21,u)*smooth(.995,.655,u);
  const fly=smooth(.03,.16,u)*smooth(.93,.68,u);
  const angle=-direction*TAU*smooth(.014,.82,u);
  const shoulder=.48*direction*sin(angle);
  const weight=smooth(0,.15,u)*smooth(1,.69,u);
  const axis=heading*weight;
  const standY=r.body.position.y;
  // Tilt the roll axis to protect the head, chin drawn down to the chest.
  tumbleQ.setFromEuler(euler.set(angle,axis,shoulder,'YXZ'));
  r.body.quaternion.slerp(tumbleQ,weight);
  r.body.position.x*=1-weight;
  r.body.position.z=0;
  blend(r.hips,tuck,-.04,.09,-.09);
  blend(r.chest,tuck,-.96,-.23,.23);
  blend(r.neck,tuck,-.67);
  blend(r.head,tuck,-.41,.20,.12);
  blend(r.armL,weight,.75,-.33,-.44);
  blend(r.foreL,weight,1.61,-.44,-.05);
  blend(r.armR,weight,.54,-.40,.67);
  blend(r.foreR,weight,.84,.08,.08);
  const extend=.32*sin(angle);
  blend(r.thighR,tuck,2.02+extend,-.16,.19);
  blend(r.shinR,tuck,-2.38);
  blend(r.footR,tuck,-.30);
  blend(r.thighL,tuck,1.94-extend,.17,-.21);
  blend(r.shinL,tuck,-2.25);
  blend(r.footL,tuck,-.35);

  // Keep the weapon parallel to the hinge through the tumble, clear of
  // the floor. Choose the rotation arc once from the normal guard pose,
  // so a mid-roll change in breathing or fatigue cannot reverse the arc.
  const carry=smooth(0,.18,u)*smooth(.98,.69,u);
  const grip=r.guardAim;
  const turns=Math.round((heading-Math.PI/2-style[p.id][10])/TAU);
  handQ.setFromEuler(euler.set(lerp(grip.x,.164,carry),
      lerp(grip.y,axis-Math.PI/2-turns*TAU,carry),angle+grip.z*(1-carry),'YXZ'));
  alignQ.copy(r.body.quaternion).multiply(r.chest.quaternion)
        .multiply(r.armR.quaternion).multiply(r.foreR.quaternion).invert();
  r.handR.quaternion.copy(alignQ).multiply(handQ);
  const floor=max(.22,
    support(r,r.head,.14,0,.19),
    support(r,r.neck,0,0,.145),
    support(r,r.armL,0,0,.14),
    support(r,r.armR,0,0,.14),
    support(r,r.foreL,0,0,.084),
    support(r,r.foreR,0,0,.084),
    support(r,r.handL,-.085,0,.09),
    support(r,r.grip,0,0,p.id===4||p.id===7?.205:.145),
    support(r,r.shinR,0,0,.108),
    support(r,r.shinL,0,0,.108),
    support(r,r.footR,-.048,-.16,.069),
    support(r,r.footL,-.048,-.16,.069),
    support(r,r.footR,-.048,.02,.069),
    support(r,r.footL,-.048,.02,.069));
  const rise=smooth(.70,.99,u);
  const arc=lerp(standY,.24,smooth(0,.27,u))+rise*(standY-.24);
  r.body.position.y=max(floor-.012*(1-weight),arc)+.029*fly;
}

export function animate(r,p,f) {
  let m=r.motion;
  if(!m || p.id!==m.id || f.time<m.time || f.time-m.time>.6) m=r.motion=initialise(f,p);
  locomotion(r,p,f,m);
  if (f.state?.mode==='enter') entrance(r,p,f);
  if (f.action==='dash') dash(r,p,f);
  if (f.action==='roll') roll(r,p,f);
  m.x=f.enemy.x; m.z=f.enemy.z; m.time=f.time; m.turn=r.root.rotation.y;
  m.action=f.action; m.u=f.u;
}
