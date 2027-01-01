// MUSIC DIRECTOR (s86). The boss theme is a waltz, because the chair spins. The orchestra works here too: with every employee you beat
// another section is laid off (whole orchestra + organ -> brass and strings -> five strings and a typewriter -> one piano for the last one).
// Phase 2 is software: nobody plays it.
//   G.music.play(id,{sec,fade,lp,via,vol}) · stop(fade) · tapeStop(sec) · section('a'|'b') · cue(name) · hush(level,sec) · beat() 0..1 · bar() n
//   cues: hit riser reboot farewell silence tapestop drop ding type chance heartbeat
// Everything happens on the bar line, everything tonal is in D minor. All loops have 0.25 s of pre-roll, so no decoder can click.
const DIR='assets/audio/music/',PRE=.25;
const TR={ // bpm, beats per bar, trim (levels the tracks against each other), sections: bars
  hold:{bpm:116,bpb:4,v:.5,s:{a:16}},
  full:{bpm:162,bpb:3,v:.62,s:{a:40,b:16},stems:{a:['choir'],b:['choir']}},
  mid:{bpm:162,bpb:3,v:.95,s:{a:48,b:30},stems:{a:['midi'],b:['midi']}},
  quintet:{bpm:174,bpb:3,v:.92,s:{a:40,b:12}},
  last:{bpm:90,bpb:3,v:1.0,s:{a:24}},
  p2:{bpm:140,bpb:4,v:.5,s:{a:26,bells:8},stems:{a:['choir']}},
  p2last:{bpm:140,bpb:4,v:.58,s:{a:28,b:16},stems:{a:['choir'],b:['choir']}},
};
const LADDER=[0,2,3,5,7,8,11,12,14,15]; // d minor, one step for every blow they slip
const INS=new Set(['intern','sales','rhonda','helpdesk','hr','marketing','accountant','copyroom','legal','sysadmin','remote','assistant','nightguard','contractor']);
const clamp=(x,a,b)=>x<a?a:x>b?b:x,semi=n=>Math.pow(2,n/12);

class Deck{
  constructor(m,id){this.m=m;this.id=id;this.T=TR[id];this.beatS=60/this.T.bpm;this.barS=this.beatS*this.T.bpb;this.rate=1;this.sec=null;this.live=[];this.stemG={};this.dead=false;this.t0=0;
    const c=m.ctx;this.g=c.createGain();this.g.gain.value=0;this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.Q.value=.5;this.g.connect(this.lp);this.out=c.createGain();this.lp.connect(this.out);this.out.connect(m.main);}
  via(kind){ // out of a small speaker instead of out of the orchestra pit
    const c=this.m.ctx;try{this.out.disconnect();}catch(e){}
    if(kind==='laptop'||kind==='far'){const h=c.createBiquadFilter(),p=c.createBiquadFilter(),l=c.createBiquadFilter();h.type='highpass';h.frequency.value=kind==='far'?420:330;p.type='peaking';p.frequency.value=1500;p.Q.value=.9;p.gain.value=6;l.type='lowpass';l.frequency.value=kind==='far'?2600:3800;
      this.out.connect(h);h.connect(p);p.connect(l);l.connect(this.m.main);if(kind==='far'&&this.m.G.audio.send){const s=c.createGain();s.gain.value=.55;l.connect(s);s.connect(this.m.G.audio.send);}}
    else this.out.connect(this.m.main);this.viaKind=kind;}
  files(sec){return filesOf(this.id,sec,this.m.missing);}
  // start a section at time t. The first beat of the loop falls exactly on t
  launch(sec,t,xf=.05){
    const c=this.m.ctx,L=this.T.s[sec]*this.barS,nodes=[];
    for(const f of this.files(sec)){const b=this.m.buf(f);if(!b)continue;const s=c.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=PRE;s.loopEnd=PRE+L;s.playbackRate.value=this.rate;
      const g=c.createGain();g.gain.setValueAtTime(0,Math.max(0,t-xf));g.gain.linearRampToValueAtTime(1,t);s.connect(g);
      const stem=f.match(/_[a-z]+_([a-z]+)\.mp3$/)?.[1];
      if(stem){let k=this.stemG[stem];if(!k){k=this.stemG[stem]=c.createGain();k.gain.value=this.m.stemStart(stem);k.connect(this.g);}g.connect(k);}else g.connect(this.g);
      const st=Math.max(c.currentTime,t-xf);s.start(st,PRE-(t-st)*this.rate);nodes.push({s,g});}
    for(const n of this.live){n.g.gain.cancelScheduledValues(t-xf);n.g.gain.setValueAtTime(1,Math.max(c.currentTime,t-xf));n.g.gain.linearRampToValueAtTime(0,t+.09);n.s.stop(t+.15);}
    this.live=nodes;this.sec=sec;this.t0=t;this.nextAt=0;}
  pos(){return Math.max(0,(this.m.ctx.currentTime-this.t0)*this.rate/this.barS);}
  nextBar(every=1){const p=this.pos(),n=Math.floor(p/every+1)*every;let t=this.t0+n*this.barS/this.rate;if(t<this.m.ctx.currentTime+.09)t+=every*this.barS/this.rate;return t;}
  async go(sec,every=2){if(this.dead||sec===this.sec||sec===this.want||!this.T.s[sec])return;this.want=sec;await this.m.need(this.files(sec));if(this.dead||this.want!==sec)return;this.launch(sec,this.nextBar(every),.05);this.want=null;}
  level(v,t=.1){const p=this.g.gain,c=this.m.ctx.currentTime;this.lv=v;p.cancelScheduledValues(c);p.setTargetAtTime(v*this.T.v,c,Math.max(.004,t/3));}
  cut(f,t=.1){const c=this.m.ctx.currentTime;this.lpf=f;this.lp.frequency.cancelScheduledValues(c);this.lp.frequency.setTargetAtTime(f,c,Math.max(.004,t/3));}
  speed(r,t=.2){this.rate0=r;const c=this.m.ctx.currentTime,p=this.pos();for(const n of this.live)n.s.playbackRate.setTargetAtTime(r,c,Math.max(.004,t/3));this.t0=c-p*this.barS/r;this.rate=r;}
  stop(f=.4){if(this.dead)return;this.dead=true;const c=this.m.ctx.currentTime;this.g.gain.cancelScheduledValues(c);this.g.gain.setTargetAtTime(0,c,Math.max(.004,f/3.5));for(const n of this.live)try{n.s.stop(c+f+.1);}catch(e){}setTimeout(()=>{try{this.out.disconnect();this.g.disconnect();}catch(e){}},(f+.6)*1000);}
  tape(sec=1.1){if(this.dead)return;this.dead=true;const c=this.m.ctx.currentTime;for(const n of this.live){n.s.playbackRate.cancelScheduledValues(c);n.s.playbackRate.setValueAtTime(this.rate,c);n.s.playbackRate.exponentialRampToValueAtTime(.04,c+sec);n.s.stop(c+sec+.02);}
    this.g.gain.cancelScheduledValues(c);this.g.gain.setValueAtTime(this.g.gain.value,c);this.g.gain.setValueAtTime(this.g.gain.value,c+sec*.55);this.g.gain.linearRampToValueAtTime(0,c+sec);setTimeout(()=>{try{this.out.disconnect();}catch(e){}},(sec+.5)*1000);}
}

const filesOf=(id,sec,miss)=>[`${id}_${sec}.mp3`,...((TR[id].stems&&TR[id].stems[sec])||[]).map(x=>`${id}_${sec}_${x}.mp3`).filter(f=>!miss.has(f))];

class Music{
  constructor(G){this.G=G;this.ctx=G.audio.ctx;this.missing=new Set();this.ladder=0;this.ladderT=0;this.heat=0;this.tok=0;this.hushV=1;this.hushT=0;this.breathT=-9;this.beatN=-1;this.idle=0;
    const c=this.ctx;this.main=c.createGain();this.duck=c.createGain();this.fxg=c.createGain();this.fxg.gain.value=.8;this.main.connect(this.duck);this.duck.connect(G.audio.bus.music);this.fxg.connect(G.audio.bus.music);
    this.need(['m_hit.mp3','m_pizz.mp3','m_celesta.mp3','m_ding.mp3','m_key1.mp3','m_key2.mp3','m_key3.mp3','m_riser.mp3','m_reboot.mp3','m_farewell.mp3']);}
  buf(f){return this.G.audio.buf.get(DIR+f)||null;}
  need(l){return Promise.all(l.map(f=>this.buf(f)?0:this.G.audio.load(DIR+f).catch(()=>{this.missing.add(f);})));}
  stemStart(s){return s==='choir'?.5:.15;}
  evict(keep){const b=this.G.audio.buf;for(const u of [...b.keys()])if(u.startsWith(DIR)&&!/\/m_/.test(u)&&!keep.some(k=>u.startsWith(DIR+k+'_')))b.delete(u);}
  one(f,{vol=1,rate=1,at=0,fade=0,len=0,to=null}={}){const b=this.buf(f+'.mp3');if(!b)return null;const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),t=Math.max(c.currentTime,at);s.buffer=b;s.playbackRate.value=rate;g.gain.value=vol;if(fade){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+fade);}if(len){g.gain.setValueAtTime(vol,t+len*.6);g.gain.linearRampToValueAtTime(0,t+len);s.stop(t+len+.02);}s.connect(g);g.connect(to||this.fxg);s.start(t);return{s,g};}
  async play(id,o){
    o=o||{};
    if(id==='stop'||id==='silence')return this.stop(o.fade??.25);
    if(id==='intro'){if(this.deck&&!this.deck.dead&&this.deck.id==='hold')return;return this.play('hold',{via:'laptop',vol:.55,fade:.5});}
    if(id==='boss_sting')return this.nameCard(o.sec||1.8);
    if(id==='ending')return this.play('last',{vol:.9,fade:1.2});
    if(!TR[id])return;const tok=++this.tok,sec=o.sec||'a';if(this.deck&&!this.deck.dead&&this.deck.id===id&&this.deck.viaKind===o.via&&!o.restart){this.deck.level(o.vol??1,o.fade??.6);this.deck.cut(o.lp||20000,o.fade??.6);return this.deck;}
    const d=new Deck(this,id);if(o.via)d.via(o.via);d.viaKind=o.via;if(o.rate)d.rate=o.rate;await this.need(d.files(sec));if(tok!==this.tok)return;
    const c=this.ctx,old=this.deck;let t=c.currentTime+.05;if(old&&!old.dead&&o.onBar&&old.live.length)t=old.nextBar();
    if(o.lp){d.lp.frequency.value=o.lp;d.lpf=o.lp;}d.launch(sec,t);d.g.gain.setValueAtTime(0,c.currentTime);const f=o.fade??.05;d.g.gain.setTargetAtTime((o.vol??1)*d.T.v,Math.max(c.currentTime,t-.02),Math.max(.004,f/3));d.lv=o.vol??1;
    if(old&&!old.dead){const wait=Math.max(0,t-c.currentTime-.03);setTimeout(()=>old.stop(o.out??Math.max(.12,f)),wait*1000);}
    this.deck=d;for(const s in d.T.s)if(s!==sec)this.need(d.files(s));return d;}
  // the chair turns, the glasses flare, the name appears: and there the waltz begins, on that frame
  nameCard(sec){const at=this.ctx.currentTime+sec;this.stop(.3);this.cue('riser',{sec:sec+.02,vol:.85});const tok=this.tok;this.need(['full_a.mp3','full_a_choir.mp3']).then(()=>{if(tok!==this.tok)return;const d=new Deck(this,'full'),t=Math.max(at,this.ctx.currentTime+.03);d.launch('a',t);d.g.gain.value=d.T.v;d.lv=1;this.deck=d;this.one('m_hit',{vol:1,at:t,rate:semi(-5)});this.one('m_hit',{vol:.8,at:t});});}
  stop(f=.4){this.tok++;this.deck?.stop(f);this.deck=null;}
  tapeStop(sec=1.1){this.tok++;this.deck?.tape(sec);this.deck=null;}
  section(s,every){this.deck?.go(s,every);}
  hush(v=.4,sec=1){this.hushV=v;this.hushT=sec;}
  beat(){const d=this.deck;return d&&d.live.length?(d.pos()*d.T.bpb)%1:0;}
  bar(){const d=this.deck;return d?Math.floor(d.pos()):0;}
  heartbeat(at,v=.5){const c=this.ctx;for(const[dt,k]of[[0,1],[.17,.62]]){const o=c.createOscillator(),g=c.createGain(),t=Math.max(c.currentTime,at+dt);o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(38,t+.12);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*k,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+.26);o.connect(g);g.connect(this.fxg);o.start(t);o.stop(t+.3);}}
  arp(notes,dt,v,f='m_celesta',base=0){const t=this.ctx.currentTime;notes.forEach((n,i)=>this.one(f,{rate:semi(n+base),vol:v*(1-.08*i),at:t+i*dt}));}
  cue(n,o={}){switch(n){
    case'hit':return this.one('m_hit',{vol:o.vol??1,rate:o.rate??1});
    case'riser':{const len=o.sec||5.1;return this.one('m_riser',{vol:o.vol??.9,rate:clamp(5.1/len,.6,2.4)});}
    case'reboot':return this.one('m_reboot',{vol:o.vol??1});
    case'farewell':return this.one('m_farewell',{vol:o.vol??.7});
    case'silence':case'bsod':return this.stop(.015);
    case'tapestop':return this.tapeStop(o.sec||1.1);
    case'drop':return this.phase2();
    case'ding':return this.one('m_ding',{vol:o.vol??.5});
    case'type':return this.one('m_key'+(1+Math.random()*3|0),{vol:o.vol??.5,rate:.94+Math.random()*.12});
    case'chance':return this.arp([0,3,7,12],.055,o.vol??.3);
    case'heartbeat':return this.heartbeat(this.ctx.currentTime,o.vol??.6);}}

  // ---- what the fight decides
  tierAt(i){const n=this.G.run?.list?.length||9,k=n>1?i/(n-1):0;return k>=.999?'last':k<.3?'full':k<.62?'mid':'quintet';}
  tier(){const r=this.G.run,e=this.G.emp,i=r?.index??0;if(e?.def?.id==='nightguard'||e?.id==='nightguard')return'last';if(this.G.practice&&e){const o=e.def?.order??e.order??1;return o<=4?'full':o<=8?'mid':o===13?'last':'quintet';}
    return this.tierAt(i);}
  isLast(){return this.tier()==='last';}
  special(){const s=this.G.special,e=this.G.emp,id=e?.def?.id||e?.id;if(id==='consultant')return{id:'hold'};if(id==='replacement')return{id:'p2',sec:'bells'};if(id==='speedrun')return{id:'quintet',rate:1.12};if(id==='board')return{id:'full',sec:'b'};if(id==='nohit')return{id:'quintet',sec:'b'};if(s?.mod==='dark'&&this.tier()!=='last')return{id:'quintet',lp:900};return null;}
  enter(){ // the lift comes up: their music is already playing behind the doors
    if(this.G.boss?.phase===2){this.phase2();return;}
    const s=this.special(),id=s?.id||this.tier();this.fightId=id;this.fightO=s||{};const same=this.deck&&!this.deck.dead&&this.deck.id===id&&!s;this.play(id,{sec:s?.sec,rate:s?.rate,lp:420,vol:.55,fade:.5,out:.3,restart:!same});this.motif();}
  // everybody arrives with the same waltz phrase, on the instrument they are. The night guard whistles it down the corridor
  motif(){const e=this.G.emp,id=e?.def?.id||e?.id;if(!id||id==='quiet')return;const f='m_in_'+(id==='kevin_again'?'intern':id==='speedrun'?'sysadmin':id);if(!INS.has(f.slice(5)))return;this.need([f+'.mp3']).then(()=>{if(this.G.emp!==e||this.G.state==='fight')return;this.mot=this.one(f,{vol:id==='nightguard'?.95:.62,rate:id==='kevin_again'?semi(-5):1,at:this.ctx.currentTime+.35});});}
  hushMotif(){const m=this.mot,n=this.ctx.currentTime;this.mot=null;if(m)try{m.g.gain.setTargetAtTime(0,n,.22);m.s.stop(n+1.2);}catch(e){}}
  open(){const n=this.ctx.currentTime;if(n-(this.openT??-9)<.6)return;this.openT=n;this.hushMotif();const d=this.deck;if(!d||d.dead||!d.live.length||(this.fightId&&d.id!==this.fightId)){if(this.G.boss?.phase===2)return this.phase2();const id=this.fightId||this.tier();this.play(id,{sec:this.fightO?.sec,lp:this.fightO?.lp,vol:1,fade:.05});return;}
    if(this.G.boss?.phase===2)return;
    d.cut(this.fightO?.lp||20000,.12);d.level(1,.12);if(d.id!=='last'&&d.id!=='hold')this.one('m_hit',{vol:.6});}
  phase2(){if(this.p2on&&this.deck&&!this.deck.dead)return;this.p2on=true;const last=this.isLast();this.play(last?'p2last':'p2',{fade:.02,out:.05,vol:1,restart:true});this.one('m_hit',{vol:1,rate:semi(-5)});this.one('m_hit',{vol:.7});}
}

export default {
  id:'music',order:45,
  init(G){
    if(G.headless||typeof document==='undefined')return;if(!G.audio?.ctx){this.late0=true;return;}this.late0=false;let M;try{M=new Music(G);}catch(e){console.warn('music',e);return;}G.music=M;
    const on=(n,f)=>G.bus.on(n,d=>{try{f(d||{});}catch(e){console.warn('music '+n,e);}});
    const title=()=>{M.p2on=false;M.idle=0;M.after=null;M.play('hold',{via:'laptop',vol:.8,fade:.8});M.need(['full_a.mp3','full_a_choir.mp3']);};
    on('state',({to,from})=>{
      if(to==='title')title();
      else if(to==='fight'&&from!=='fight'&&!M.p2on)M.open();
      else if(to==='over'){if(!M.deck||M.deck.dead||M.deck.id!=='hold')M.play('hold',{via:'laptop',vol:.6,fade:1.5});}
      else if(to==='ending'){if(!M.deck||M.deck.dead)M.play('hold',{via:'far',vol:.55,fade:3});}});
    on('scene',({id})=>{M.sceneId=id;
      if(id==='intro'){if(!M.deck||M.deck.dead)title();}
      else if(id==='lose'){M.p2on=false;M.tapeStop(1.6);M.after=[2.2,()=>M.play('hold',{via:'laptop',vol:.7,fade:.6})];}
      else if(id==='win'){M.p2on=false;M.stop(.02);}
      else if(id==='transform'||id==='transform_short'){M.stop(.012);}});
    on('empEnter',()=>{M.after=null;M.p2on=false;M.ladder=0;M.heat=0;M.enter();});
    on('fight',()=>{if(G.boss?.phase===2)M.phase2();else if(!M.p2on)M.open();
      setTimeout(()=>{const p=M.isLast()?'p2last':'p2',keep=[p,'hold',M.deck?.id||'full'];M.evict(keep);for(const s in TR[p].s)M.need(filesOf(p,s,M.missing));},3500);});
    on('half',()=>{M.stop(.012);});
    on('xf_reveal',()=>M.phase2());
    on('sceneEnd',({id})=>{M.sceneId=null;if((id==='transform'||id==='transform_short')&&!M.p2on)M.phase2();});
    on('phase',({n})=>{if(n===2&&!M.p2on)M.phase2();});
    // every blow they slip climbs one step of the scale. The blow that lands resolves it, and the longer it took the bigger the chord
    on('dodge',d=>{if(G.state!=='fight')return;const n=M.ladder=Math.min(M.ladder+1,LADDER.length-1);M.ladderT=4.5;M.one('m_pizz',{rate:semi(LADDER[n]-12),vol:.16+.03*n});if(d.perfect)M.one('m_celesta',{rate:semi(LADDER[n]),vol:.08});});
    on('hit',d=>{const n=M.ladder,dm=d.dmg||10;M.heat=Math.min(1,M.heat+.22+dm/160);if(G.t-(M.lastStab||-9)>.22){M.lastStab=G.t;const v=clamp(.22+n*.07+dm/110,.25,1);if(dm>=14||n>2)M.one('m_hit',{vol:v,rate:n>=6?semi(-12):n>=3?semi(-5):1});}M.ladder=0;});
    on('exhausted',()=>{if(M.ctx.currentTime-(M.exT??-9)<1.6)return;M.exT=M.ctx.currentTime;M.arp([0,3,7,12],.055,.3);});           // out of breath: four rising bells = now
    on('heal',()=>{M.arp([12,8,5],.09,.2);});                      // somebody turns their back to drink: three falling bells
    on('empDead',()=>{if(M.deck&&M.deck.id!=='hold')M.tapeStop(.85);else M.stop(.3);M.p2on=false;M.one('m_hit',{vol:.9,rate:semi(-12)});M.after=[1.05,()=>M.one('m_farewell',{vol:.5,rate:semi([0,0,-5,3][(G.run?.index||0)%4])})];});
    on('empDead',()=>{const t=M.tierAt((G.run?.index||0)+1);M.need(filesOf(t,'a',M.missing));});   // the next line-up tunes up
    on('bossDead',()=>{M.one('m_hit',{vol:1,rate:semi(-17)});});
    on('intro',({beat})=>{if(beat==='laidoff')M.tapeStop(1.3);else if(beat==='ding'){M.heartbeat(M.ctx.currentTime+.6,.5);M.heartbeat(M.ctx.currentTime+1.7,.7);}});
    on('win:alone',()=>{if(!M.deck||M.deck.dead)M.after=[2.4,()=>{if(!M.deck||M.deck.dead)M.play('hold',{via:'far',vol:.5,fade:2});}];});
    on('sceneSkip',()=>{M.after=null;if(G.boss?.phase!==2)M.duck.gain.value=1;});
    on('pause',({on:p})=>{const d=M.deck;if(d){if(p){d._lp=d.lpf||20000;d.cut(420,.15);}else d.cut(d._lp||20000,.2);}});
    if(G.state==='title')title();
  },
  update(G,dt,raw){
    if(this.late0&&G.audio?.ctx)this.init(G);
    const M=G.music;if(!M||!M.play)return;raw=raw||dt||0;const c=M.ctx,now=c.currentTime,b=G.boss,e=G.emp,d=M.deck;
    if(M.after){M.after[0]-=raw;if(M.after[0]<=0){const f=M.after[1];M.after=null;try{f();}catch(err){}}}
    M.heat=Math.max(0,M.heat-raw*.09);if(M.ladderT>0&&(M.ladderT-=raw)<=0)M.ladder=0;
    // the hold music has been playing for a while. Nobody has picked up.
    if(d&&d.id==='hold'&&G.state==='title'&&!d.dead){M.idle+=raw;const w=clamp((M.idle-38)/50,0,1);if(w>0&&d.live.length){const r=1-.16*w+Math.sin(M.idle*.7)*.012*w;for(const n of d.live)n.s.playbackRate.setTargetAtTime(r,now,.3);}}
    // the orchestra holds its breath just before a heavy blow
    let target=1;const T=G.threats;
    if(G.state==='fight'&&T&&G.t-M.breathT>2.6){for(let i=0;i<T.length;i++){const h=T[i],w=h.hitAt-G.t;if(w>.02&&w<.26&&h.delay>.35&&h.dmg>=24&&!h.dead&&!h.fired){M.breathT=G.t;M.breathEnd=G.t+w;break;}}}
    if(M.breathEnd&&G.t<M.breathEnd)target=.34;else if(M.breathEnd){M.breathEnd=0;}
    if(M.hushT>0){M.hushT-=raw;target=Math.min(target,M.hushV);}
    if(target!==M._tg){M._tg=target;M.duck.gain.cancelScheduledValues(now);M.duck.gain.setTargetAtTime(target,now,target<1?.03:.07);}
    if(!d||d.dead||!d.live.length)return;
    if(G.state==='fight'&&b&&e){
      const bh=b.hp/(b.maxHp||b.hpMax||b.max||1000),eh=e.hp/(e.maxHp||e.hpMax||e.def?.hp||100),tight=bh<.34||eh<.4;
      if(d.T.s.b&&!M.fightO?.sec){if(tight&&d.sec==='a')d.go('b');else if(!tight&&d.sec==='b'&&bh>.42&&eh>.5)d.go('a');}
      const I=clamp(.35+M.heat*.6+(bh<.34?.3:0)+(M.ladder>3?.2:0),0,1);
      for(const s in d.stemG){const v=s==='choir'?.35+.75*I:.08+.26*I;if(Math.abs((d.stemG[s]._v??-1)-v)>.03){d.stemG[s]._v=v;d.stemG[s].gain.setTargetAtTime(v,now,.35);}}
      // your own heart, on the beat, when it gets close
      const n=Math.floor(d.pos());if(bh<.3&&n!==M.beatN){M.beatN=n;M.heartbeat(now+.01,.34+.5*(.3-bh)/.3);}
      if(d.id==='quintet'||d.id==='last'){const k=Math.floor(d.pos()*d.T.bpb*2);if(k!==M.keyN){M.keyN=k;if(d.id==='quintet'&&(k%6!==5)&&Math.random()<.25+.5*I)M.cue('type',{vol:.10});}}
    }
    // time slows down: the orchestra is suddenly in the next room
    const ts=(G._slowT>0?G._slow:1)*(G.timeScale||1),slow=G.state==='fight'&&ts<.55;if(slow!==M._slow){M._slow=slow;if(!G.paused)d.lp.frequency.setTargetAtTime(slow?700:(d.lpf||20000),now,slow?.02:.12);}
  }
};
