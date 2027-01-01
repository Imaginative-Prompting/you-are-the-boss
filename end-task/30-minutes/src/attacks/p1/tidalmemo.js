// THE TIDAL WAVE. He has written a memo. All of it arrives at once.
// The tide goes out (every loose sheet slides back to him), a breaker made of paper rises under his chair, and he SURFS it
// right across the office. One gap.
//   stick   = moves the gap (and him along the crest)
//   HOLD    = the wave stands still in front of them, towering. Whoever rolls now is rolling too early. Let go: it breaks.
//   HOLD at the far wall = 'P.S.': the backwash comes back low and fast, for the one who ran in to collect.
// It ends with him sitting in his own paperwork: the longest opening he has.
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ap=(v,t,d)=>v<t?Math.min(t,v+d):Math.max(t,v-d),sm=k=>{k=clamp(k,0,1);return k*k*(3-2*k);};
const pick=(A,l)=>l[Math.floor(A.rand(0,l.length))%l.length];
const OPEN=['I wrote a short memo.','You all got my memo.','One page. Then a few more.','Please read this to the end.'];
const RIDE=['Now THAT is surfing.','To all staff!','Forward to everyone!','I saw this coming in ninety-five.'];
const HANG=['Wait for it.','Still loading.','Any questions so far?'];
const HITL=['It was in the memo.','You should have read it.','That was the summary.'];
const PSL=['P.S.','P.S. - Turn around.','P.S. Good luck out there.'];

export default {
  id:'tidalmemo', name:'THE TIDAL WAVE', phase:1, btn:'room', dir:'f', cd:16, move:0,
  desc:'A wall of paper across the whole room, one gap. Steer the gap. HOLD: it hangs, then breaks. HOLD at the wall: P.S.',
  tip:'Drag the gap away at the last moment, or stall until they roll. Then punish the greedy one with the P.S.',
  tags:['room','sweep','delay'],
  *run(G,b,A){
    const T=G.headless?null:G.tidal, C=G.combat, hx=G.arena?.hx??18, hz=G.arena?.hz??13;
    // straight along the room, so it goes from wall to wall
    let q=Math.round(A.angleTo()/(Math.PI/2)); const yaw=q*Math.PI/2, ux=Math.round(Math.sin(yaw)), uz=Math.round(Math.cos(yaw)), rx=uz, rz=-ux;
    const hw=Math.abs(rx)*hx+Math.abs(rz)*hz, hl=Math.abs(ux)*hx+Math.abs(uz)*hz;
    const F=p=>p.x*ux+p.z*uz, S=p=>p.x*rx+p.z*rz;
    const H=3.7, GAP=4.8, END=hl-1.9;
    let f=clamp(F(b.pos)-3.1,-hl-1,hl-7), lat=S(b.pos), rise=0, gv=0, stall=0, surf=0, hopT=9, latTo=lat;
    // the gap opens a good sprint away from them, on the side with more room
    const es=A.target?S(A.target.pos):0; let side=es>0?-1:1; if(Math.abs(es)<hw*.35)side=A.rand()<.5?-1:1;
    let gap=clamp(es+side*A.rand(5.2,7.6),-hw+GAP/2+.6,hw-GAP/2-.6);
    if(Math.abs(gap-lat)<GAP/2+1.6)gap=clamp(gap+Math.sign(gap-lat||side)*(GAP/2+1.7-Math.abs(gap-lat)),-hw+GAP/2+.6,hw-GAP/2-.6);
    const t0=G.t, W=1.05;
    const th={shape:'wall',kind:'wave',x:0,z:0,yaw,halfW:hw+1,thick:1.35,gap,gapW:GAP+.5,speed:12.5,reach:hl*2,startAt:t0+W*.8,hitAt:t0+W,delay:W,dmg:36,kb:11,atk:A.def,owner:A,born:t0,uid:'tidal'+t0,o:{},breaks:false,hit:false,r:2,safe:true};
    th.cancel=()=>{th.dead=true;};
    // waves come in sets: two lower crests follow. A roll gets you through one of them; the honest answer is the gap.
    const tail=[3.6,7.2].map((o,i)=>({...th,uid:'tidal'+i+t0,dmg:18-i*2,thick:1,hit:false,back:o,cancel:th.cancel}));
    const place=()=>{th.x=ux*f;th.z=uz*f;th.gap=gap;th.reach=Math.max(0,END+1.6-f);for(const w of tail){const g=f-w.back;w.x=ux*g;w.z=uz*g;w.gap=gap;w.speed=th.speed;w.startAt=th.startAt;w.reach=Math.max(0,END+1.6-g);}};
    // two floor marks, wall to gap, that shrink as it comes
    const mk=[-1,1].map(s=>({s,shape:'rect',kind:'strike',x:0,z:0,yaw,w:1,len:1,delay:W,hitAt:t0+W,until:1e9,fired:false}));
    const marks=C.tele?mk.map(m=>C.tele.add(m,0xffa030,{alpha:.75})):[];
    const markUp=()=>{for(const m of mk){const a=m.s<0?-hw:gap+GAP/2,z=m.s<0?gap-GAP/2:hw,len=Math.max(.05,END+1.6-f-.8),w=Math.max(.05,z-a),mf=f+.8+len/2,ms=(a+z)/2;m.w=w;m.len=len;m.x=ux*mf+rx*ms;m.z=uz*mf+rz*ms;m.hitAt=stall>0&&stalling?G.t+.28*m.delay:G.t+Math.min(m.delay,Math.max(.02,eta));}};
    let stalling=false,eta=W,wf=-99;
    // furniture goes with it; what is already in pieces gets swept along
    const wreck=()=>{const Q=G.destroy;if(!Q||f-wf<.45)return;const a=wf;wf=f;try{
      for(const p of Q.props?.()||[]){if(p.broken)continue;const pf=p.x*ux+p.z*uz,ps=p.x*rx+p.z*rz;if(pf<=f+.5&&pf>Math.max(a,f-2)-.2&&Math.abs(ps-gap)>GAP/2-.2)Q.prop(p,{x:ux,z:uz},1.3);}
      for(const s of [-.75,-.4,0,.4,.75]){const q=s*hw;if(Math.abs(q-gap)<GAP/2+1)continue;const X=ux*(f-.8)+rx*q,Z=uz*(f-.8)+rz*q;for(const k in Q.pools||{})Q.pools[k].push(X,Z,3.6,2.2,3.5);}
    }catch(e){}};
    const off=()=>{for(const o of [th,...tail]){const i=G.threats.indexOf(o);if(i>=0)G.threats.splice(i,1);}for(const m of marks)C.tele.remove(m);b.pos.y=0;b.surf=0;T?.release?.();};
    const steer=dt=>{const w=b.wish?b.wish():{x:0,z:0,l:0},l=w.x*rx+w.z*rz;gv=ap(gv,l*7,26*dt);gap=clamp(gap+gv*dt,-hw+GAP/2+.4,hw-GAP/2-.4);
      latTo+=l*3.2*dt;const m=GAP/2+1.5;if(Math.abs(latTo-gap)<m){const sd=latTo>=gap?1:-1;latTo=gap+sd*m;if(Math.abs(latTo)>hw-1.4)latTo=gap-sd*m;}latTo=clamp(latTo,-hw+1.4,hw-1.4);
      if(Math.abs(latTo-lat)>2.4&&hopT>1)hopT=0;hopT+=dt;lat+=(latTo-lat)*Math.min(1,dt*(hopT<.5?7:9));return l;};
    const ridePos=(dt)=>{const hop=hopT<.5?Math.sin(hopT/.5*Math.PI)*1.3:0,ff=f+.1;b.pos.x=clamp(ux*ff+rx*lat,-hx+1,hx-1);b.pos.z=clamp(uz*ff+rz*lat,-hz+1,hz-1);b.pos.y=rise*(H*.93+Math.sin(G.t*7)*.09)+hop;if(b.vel){b.vel.x=b.vel.z=0;}b.surf=rise;};
    try{
      place();G.threats.push(th,...tail);
      // ---- the tide goes out
      A.pose('readMemo',.3);A.say(pick(A,OPEN));A.sfx('paper-tide');A.sfx('printer',{vol:.4});
      T?.begin?.({yaw,ux,uz,rx,rz,hw,hl,f,gap,gapW:GAP});
      G.cam?.frame?.({dist:1.6,height:1.5,fov:5},W+3.4,{in:.7,out:.6});
      const sy=b.yaw,f0=f,fb0=F(b.pos);let k=0,poseB=false;
      while(k<W){const dt=(yield)||1/60;k+=dt;const e=Math.min(1,k/W);steer(dt*.6);
        b.yaw=sy+(((yaw-sy+Math.PI)%TAU+TAU)%TAU-Math.PI)*sm(e*1.6);
        // the crest comes up from behind and arrives under his wheels exactly at the end; he himself stays where he is
        f=f0+(Math.max(f0,fb0-.1)-f0)*sm(e);
        if(e>.5){rise=sm((e-.5)/.5);if(!poseB){poseB=true;A.pose('surf',.35);A.sfx('paper-wave');A.shake(.25,.7);}
          b.pos.x=clamp(ux*fb0+rx*lat,-hx+1,hx-1);b.pos.z=clamp(uz*fb0+rz*lat,-hz+1,hz-1);b.pos.y=rise*H*.93;if(b.vel)b.vel.x=b.vel.z=0;b.surf=rise;}
        place();eta=W-k+.3;markUp();T?.frame?.({f,gap,lat,h:H*(.12+.88*sm((e-.25)/.75)),shape:e<.45?'flat':'swell',speed:3,glow:e*.7,tide:e});}
      // ---- he rides it
      A.say(pick(A,RIDE));A.shake(.35,.4);A.sfx('whoosh-heavy');b.armor=.6;
      let v=6,said=false,surge=0,maxStall=1.25,carried=0,got=false;
      while(f<END){
        const dt=(yield)||1/60,e=A.target,l=steer(dt);
        const ef=e?F(e.pos)-f:99, wall=e?Math.abs(S(e.pos)-gap)>GAP/2+.1:false;
        // HOLD: it stands in front of them
        stalling=A.holding&&stall<maxStall&&ef>.9&&ef<3.5&&!th.hit;
        if(stalling&&!surge)G.bus?.emit('hold',{id:'tidalmemo',atk:A.def,emp:e});else if(!stalling&&surge===1){surge=2;G.bus?.emit('release',{id:'tidalmemo',atk:A.def,emp:e,held:stall});A.sfx('whoosh-heavy');A.shake(.3,.25);}
        if(stalling){stall+=dt;v=ap(v,.55,70*dt);if(!said&&stall>.12){said=true;A.say(pick(A,HANG));A.shake(.2,.5);A.sfx('chair_creak');}surge=surge||1;}
        else v=ap(v,surge?17:12.5,(surge?90:34)*dt);
        f+=v*dt;th.speed=Math.max(v,stalling?3.2:9);place();ridePos(dt);
        th.startAt=G.t;eta=Math.max(0,(ef-.6)/th.speed);th.hitAt=G.t+eta;markUp();
        // through the wall, or through the gap, or through your roll
        if(!th.hit&&e&&!e.dead&&e.hp>0){const pf=F(e.pos)-f,ps=S(e.pos);
          if(Math.abs(pf)<th.thick/2+.3){
            if(Math.abs(ps-gap)>GAP/2+.25){th.hit=true;G.bus?.emit('impact',{th,x:e.pos.x,z:e.pos.z,r:2,breaks:true,dmg:th.dmg,atk:A.def});
              if(C.hurtEmp(36,{atk:A.def,dir:{x:ux,z:uz},kb:13,th,from:th,color:0xfff0c8})){A.hits++;got=true;carried=.55;A.say(pick(A,HITL));}else th.slipped=true;}
            else if(pf<-.2){th.hit=true;th.slipped=true;G.bus?.emit('dodge',{emp:e,perfect:false,atk:A.def,th});}
          }}
        // the crests behind it: only for somebody the first one hasn't already taken along
        for(const w of tail){const wf2=f-w.back;if(w.hit||!e||e.hp<=0||wf2<-hl)continue;
          if(Math.abs(F(e.pos)-wf2)<w.thick/2+.3){w.hit=true;if(Math.abs(S(e.pos)-gap)>GAP/2+.25&&!got){
            G.bus?.emit('impact',{th:w,x:e.pos.x,z:e.pos.z,r:2,breaks:false,dmg:w.dmg,atk:A.def});if(C.hurtEmp(w.dmg,{atk:A.def,dir:{x:ux,z:uz},kb:9,th:w,from:w,color:0xfff0c8})){A.hits++;got=true;carried=.3;A.say(pick(A,['Waves come in sets.','There was a page two.','Reply all.']));}}}}
        if(carried>0&&e&&e.hp>0){carried-=dt;const m=v*dt*.86;if(F(e.pos)<hl-1.4){e.pos.x+=ux*m;e.pos.z+=uz*m;}}   // swept along
        T?.frame?.({f,gap,lat,h:H*(stalling?1.12:1),shape:stalling?'stand':'curl',speed:v,glow:stalling?1:.75,lean:l,stall:stalling?stall/maxStall:0});
        if(T)wreck();
      }
      // ---- and it breaks on the far wall
      for(const o of [th,...tail]){const i=G.threats.indexOf(o);if(i>=0)G.threats.splice(i,1);}for(const m of marks)C.tele.remove(m);marks.length=0;
      A.sfx('paper-crash');A.sfx('slam-huge',{vol:.7});A.shake(.85,.55);G.hitstop?.(.07);G.cam?.punch?.(5);A.pose('spin',.12);
      for(let i=-3;i<=3;i++){const X=ux*(hl-1)+rx*i*hw/3.4,Z=uz*(hl-1)+rz*i*hw/3.4;G.bus?.emit('impact',{th:{shape:'circle',x:X,z:Z,r:3,dmg:30,breaks:false,atk:A.def},x:X,z:Z,r:3.2,breaks:false,dmg:30,atk:A.def});}
      T?.crash?.({f:END});const y0=b.pos.y,fb=END-.5;let c=0,ps=false;
      while(c<.42){const dt=(yield)||1/60;c+=dt;const e=clamp(c/.42,0,1);b.pos.y=y0*(1-e*e)*(1-.0*e);b.surf=1-e;b.spin0=0;const ff=f+(fb-f)*e;b.pos.x=clamp(ux*ff+rx*lat,-hx+1,hx-1);b.pos.z=clamp(uz*ff+rz*lat,-hz+1,hz-1);if(b.vel)b.vel.x=b.vel.z=0;if(A.holding&&c>.12)ps=true;T?.frame?.({f,gap,lat,h:H*(1-.5*e),shape:'crash',speed:3,glow:.4*(1-e)});}
      b.pos.y=0;b.surf=0;b.armor=1;A.pose('slump',.2);A.shake(.5,.3);A.sfx('chair_thud');T?.settle?.({lat});
      // ---- P.S.
      if(ps){
        A.track(9);yield .12;A.track(0);A.pose('point',.16);A.say(pick(A,PSL));A.sfx('paper-tide',{rate:1.5,vol:.8});
        const L=Math.min(hl*2*.72,END+hl-3),r0=END-1.6,d2=.6,by=yaw+Math.PI;
        const t2={...th,yaw:by,halfW:hw+1,gap:99,gapW:0,thick:.9,speed:14,dmg:18,startAt:G.t+d2,hitAt:G.t+d2,delay:d2,born:G.t,uid:'tidalps'+G.t,hit:false,dead:false,safe:false,x:ux*r0,z:uz*r0,reach:L};
        const m2={shape:'rect',kind:'strike',yaw:by,w:hw*2,len:L,x:ux*(r0-L/2),z:uz*(r0-L/2),delay:d2,hitAt:G.t+d2,until:1e9};if(C.tele)marks.push(C.tele.add(m2,0xffd070,{alpha:.7}));
        G.threats.push(t2);let g=0,gone=0;
        T?.backwash?.({f:r0});
        try{while(gone<L){const dt=(yield)||1/60;g+=dt;if(g>=d2){if(!t2.go){t2.go=true;A.sfx('paper-wave',{rate:1.35,vol:.7});A.shake(.3,.3);A.pose('cast',.12);}gone+=14*dt;}
          const bf=r0-gone;t2.x=ux*bf;t2.z=uz*bf;t2.reach=L-gone;m2.len=Math.max(.05,L-gone);m2.x=ux*(bf-m2.len/2);m2.z=uz*(bf-m2.len/2);m2.hitAt=g<d2?G.t+d2-g:G.t;
          const e=A.target;if(t2.go&&!t2.hit&&e&&e.hp>0&&Math.abs(F(e.pos)-bf)<.75){t2.hit=true;G.bus?.emit('impact',{th:t2,x:e.pos.x,z:e.pos.z,r:1.5,breaks:false,dmg:18,atk:A.def});if(C.hurtEmp(18,{atk:A.def,dir:{x:-ux,z:-uz},kb:9,th:t2,from:t2,color:0xfff0c8}))A.hits++;}
          T?.frame?.({f:bf,back:true,gap:999,lat,h:1.5*Math.min(1,g/d2)*clamp((L-gone)/4,0,1),shape:g<d2?'swell':'curl',speed:g<d2?0:14,glow:.8});}}
        finally{const i=G.threats.indexOf(t2);if(i>=0)G.threats.splice(i,1);for(const m of marks)C.tele.remove(m);marks.length=0;}
        A.pose('slump',.3);
      }
      T?.release?.();
      // ---- up to the chest in his own paperwork
      A.recover();A.say(ps?'...and cc everybody.':pick(A,['Who printed all this?','Could have been an email.','I need a moment to read it.']));A.sfx('glasses');
      yield ps?1.0:1.15;
      A.pose('dust',.3);T?.dugout?.();yield .2;
    }finally{off();}
  }
};
