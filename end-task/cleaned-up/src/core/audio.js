// AUDIO ENGINE (s85). Buses, space, ducking, slow motion, the hanging-computer effect, and a synth for every name that has no file.
// G.sfx(name,{pos,vol,rate,delay}) · G.audio.play(nameOrUrl,{bus,pos,vol,rate,loop,fade,duck,filter,offset,delay,onEnd}) -> handle
// G.audio.loop(name,{pos,vol,rate}) -> handle {set({vol,rate,pos}),stop(fade)} · G.audio.playVoice(url,{pos,vol,duck,filter})
import {synth} from './audio-synth.js';
import ALIAS from './audio-alias.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const BUS={sfx:.7,voice:1.5,call:1.25,ui:.6,amb:.5,music:.62}; // measured with an offline mix of real fights: voices sit on top of the blows, music 6 dB under them
class Handle{
  constructor(){this.stopped=false;this.dur=0;this.level=1;this.r=1;this.done=new Promise(r=>this._r=r);this.playing=false;}
  _end(){if(this.ended)return;this.ended=true;this.playing=false;this._r(this);this.onEnd?.();}
  stop(f=.05){if(this.stopped)return this;this.stopped=true;const a=this._a;if(!this.src){this._end();return this;}
    const t=a.ctx.currentTime;try{this.g.gain.cancelScheduledValues(t);this.g.gain.setTargetAtTime(0,t,Math.max(.004,f/3.5));this.src.stop(t+f+.03);}catch(e){this._end();}return this;}
  vol(v,t=.05){this.level=v;if(this.g&&!this.stopped)this.g.gain.setTargetAtTime(v*this._base,this._a.ctx.currentTime,Math.max(.003,t/3));return this;}
  rate(r,t=.05){this.r=r;if(this.src)this.src.playbackRate.setTargetAtTime(clamp(r*this._a._ts,.05,4),this._a.ctx.currentTime,Math.max(.003,t/3));return this;}
  get volume(){return this.level;}set volume(v){this.vol(v);}setVolume(v){this.vol(v);}
  set(o){if(o.vol!==undefined)this.vol(o.vol,o.t??.08);if(o.rate!==undefined)this.rate(o.rate,o.t??.08);if(o.pos)this.pos=o.pos;return this;}
}
export class Audio{
  constructor(G,o={}){
    this.G=G;this.mute=!!o.mute;this.bus={};this.names={};this.files={};this.buf=new Map();this.pend=new Map();this.live=new Set();this.last={};this.lastTake={};
    this._ts=1;this._slow=1;this._duck=[];this.space='office';this.lis={x:0,y:2,z:8,rx:1,rz:0,fx:0,fz:-1};this.missing=new Set();this.vols={master:1,music:1,sfx:1,voice:1};
    try{this.ctx=new (globalThis.AudioContext||globalThis.webkitAudioContext)({latencyHint:'interactive'});}catch(e){this.ctx=null;return;}
    this._graph();this._unlock();this.ready=this._index();
  }
  _graph(){
    const c=this.ctx,g=v=>{const n=c.createGain();n.gain.value=v;return n;};
    this.master=g(this.mute?0:.9);this.pre=g(1);this.time=c.createBiquadFilter();this.time.type='lowpass';this.time.frequency.value=20000;this.time.Q.value=.4;
    const comp=c.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=3;comp.attack.value=.008;comp.release.value=.16;comp.knee.value=10;
    const lim=c.createDynamicsCompressor();lim.threshold.value=-2.5;lim.ratio.value=20;lim.attack.value=.001;lim.release.value=.07;lim.knee.value=0;
    this.hangIn=g(1);this.pre.connect(this.time);this.time.connect(comp);comp.connect(this.hangIn);this.hangIn.connect(lim);lim.connect(this.master);this.master.connect(c.destination);this._lim=lim;
    this.meters={};this.sduck=g(1);this.sduck.connect(this.pre);
    for(const k in BUS){const b=g(BUS[k]);b._v=BUS[k];this.bus[k]=b;if(k!=='music')b.connect(k==='ui'?comp:k==='sfx'?this.sduck:this.pre);const a=c.createAnalyser();a.fftSize=512;a._d=new Float32Array(512);b.connect(a);this.meters[k]=a;}
    this.mduck=g(1);this.bus.music.connect(this.mduck);this.mduck.connect(this.pre);
    this.music=this.bus.music;this.voiceBus=this.bus.voice;this.sfxBus=this.bus.sfx;
    // out-of-the-call speaker colour on the whole 'call' bus is done per sound (filter:'laptop')
    this.send=g(1);this.revA=c.createConvolver();this.revB=c.createConvolver();this.gA=g(1);this.gB=g(0);this.send.connect(this.revA);this.send.connect(this.revB);this.revA.connect(this.gA);this.revB.connect(this.gB);this.ret=g(.9);this.gA.connect(this.ret);this.gB.connect(this.ret);this.ret.connect(this.pre);
    this._revOn='A';setTimeout(()=>{try{const b=this._ir('office');if(!this.revA.buffer)this.revA.buffer=b;}catch(e){}},1500);['empty','half','os'].forEach((k,i)=>setTimeout(()=>{try{this._ir(k);}catch(e){}},2600+i*900)); // dry until then: nothing audio may hold up the start
    if(c.audioWorklet)c.audioWorklet.addModule(new URL('./audio-hang.js',import.meta.url)).then(()=>{const n=new AudioWorkletNode(c,'hang',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});this.hangIn.disconnect();this.hangIn.connect(n);n.connect(lim);this.hangNode=n;}).catch(()=>{});
  }
  // rooms. office = full of people and carpet, empty = the same room without them, os = inside the operating system
  _ir(kind){return(this._irc||={})[kind]||=this._mkIr(kind);} // built once each, in quiet moments after the start, never in the middle of a fight
  _mkIr(kind){
    const c=this.ctx,P={office:[.75,.5,5200,.5],half:[1.3,.75,4600,.62],empty:[2.5,1.15,4200,.8],os:[3.6,1.5,7000,.9]}[kind]||[1,.6,5000,.6],sr=c.sampleRate,n=Math.round(P[0]*sr),b=c.createBuffer(2,n,sr),os=kind==='os',kd=Math.exp(-3.2/P[1]/sr),att=Math.round(.012*sr);
    for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0,e=1,a=.5,am=1,r=ch?0x2545F491:0x1B873593;
      const w1=6.283185*(ch?311:233)/sr,w2=6.283185*(ch?622:932)/sr,c1=2*Math.cos(w1),c2=2*Math.cos(w2);let p0=-Math.sin(w1),p1=0,q0=-Math.sin(w2),q1=0;
      for(let i=0;i<n;i++){if((i&63)===0){const t=i/sr;a=1-Math.exp(-6.283*(P[2]*Math.exp(-t*1.4/P[1])+500)/sr);am=1+Math.sin(t*37);}
        r^=r<<13;r^=r>>>17;r^=r<<5;let x=r/2147483648;if(os){let y=c1*p1-p0;p0=p1;p1=y;x=x*.6+y*.1*am;y=c2*q1-q0;q0=q1;q1=y;x+=y*.05;}
        e*=kd;lp+=a*(x-lp);d[i]=lp*e*(i<att?i/att:1);}
      for(const[tm,g]of os?[[.09,.5],[.18,.4],[.27,.3],[.36,.22]]:[[.011,.6],[.019,.45],[.031,.38],[.047,.3],[.063,.2]]){const i=Math.round((tm+(ch?.0017:0))*sr);if(i<n)d[i]+=g*(ch?1:-1)*.8;}
      let s=0;for(let i=0;i<n;i++)s+=d[i]*d[i];const k=.992*P[3]/Math.sqrt(s);for(let i=0;i<n;i++)d[i]*=k;}
    return b;}
  setSpace(kind,t=1.2){if(!this.ctx||kind===this.space)return;this.space=kind;const n=this.ctx.currentTime,B=this._revOn==='A';(B?this.revB:this.revA).buffer=this._ir(kind);this._revOn=B?'B':'A';this.gA.gain.setTargetAtTime(B?0:1,n,t/3);this.gB.gain.setTargetAtTime(B?1:0,n,t/3);}
  _unlock(){const go=()=>{if(this.ctx.state!=='running')this.ctx.resume?.().catch(()=>{});};this.unlock=go;for(const e of['pointerdown','keydown','touchend','click'])globalThis.addEventListener?.(e,go,{capture:true,passive:true});
    globalThis.document?.addEventListener('visibilitychange',()=>{if(!this.ctx)return;const h=document.hidden;this.master.gain.setTargetAtTime(h||this.mute?0:.9*this.vols.master,this.ctx.currentTime,.08);});}
  async _index(){
    try{const j=await (await fetch(new URL('../../assets/audio.json',import.meta.url))).json();this.files=j.files||{};}catch(e){this.files={};}
    for(const f in this.files){const o=this.files[f];o.url=f;const base=f.replace(/^.*\//,'').replace(/\.\w+$/,'');
      if(o.kind==='voice'){this.names['voice/'+f.replace(/^assets\/voice\//,'').replace(/\.\w+$/,'')]=[o];continue;}
      const m=base.match(/^(.*?)[_-](\d+)$/);const key=(m?m[1]:base).toLowerCase();(this.names[key]||=[]).push(o);if(m)(this.names[base.toLowerCase()]||=[]).push(o);}
    // sound effects are decoded in the background, a few at a time; music and voices only when somebody asks
    // decoded in the background, a few at a time: first what the first fight needs, the second form when it comes near (G.audio.warm('p2')), the rest on demand
    const grp=f=>/\/p1\//.test(f)?'p1':/\/p2\//.test(f)?'p2':/\/emp/.test(f)?'emp':'root';this.groups={p1:[],p2:[],emp:[],root:[]};for(const o of Object.values(this.files))if(o.kind==='sfx'&&o.d<(grp(o.url)==='root'?4:7))this.groups[grp(o.url)].push(o);for(const k in this.groups)this.groups[k].sort((a,b)=>a.d-b.d);
    (async()=>{while(this.G.state==='boot')await new Promise(r=>setTimeout(r,250));this.warm('p1');this.warm('root');})();
    return this;}
  warm(k){const q=this.groups?.[k];if(!q||q.on||this.mute)return;q.on=true;let i=0;const w=async()=>{while(i<q.length){await this.load(q[i++].url).catch(()=>{});await new Promise(r=>setTimeout(r,12));}};w();w();}
  url(u){return /^(https?:|blob:|data:|\/)/.test(u)?u:new URL('../../'+u.replace(/^\.\//,''),import.meta.url).href;}
  load(u){
    if(!this.ctx)return Promise.reject();if(this.buf.has(u))return Promise.resolve(this.buf.get(u));if(this.pend.has(u))return this.pend.get(u);
    const p=fetch(this.url(u)).then(r=>{if(!r.ok)throw new Error('no '+u);return r.arrayBuffer();}).then(b=>this.ctx.decodeAudioData(b)).then(b=>{this.buf.set(u,b);this.pend.delete(u);return b;}).catch(e=>{this.pend.delete(u);throw e;});
    this.pend.set(u,p);p.catch(()=>{});return p;}
  preload(l){for(const n of [].concat(l)){const f=this.find(n);if(f)this.load(f.url).catch(()=>{});else if(/\.\w{3,4}$/.test(n))this.load(n).catch(()=>{});}}
  free(u){const f=this.find(u);this.buf.delete(f?f.url:u);}
  has(n){return !!this.names[String(n).toLowerCase()];}
  find(n){
    if(!n)return null;n=String(n);if(this.files[n])return this.files[n];if(/\.(mp3|ogg|wav|m4a)$/i.test(n)){const k=n.replace(/^\.?\//,'');return this.files[k]||null;}
    const k=n.toLowerCase();let l=this.names[k]||this.names[k.replace(/_/g,'-')]||this.names[k.replace(/-/g,'_')]||this.names['voice/'+n];if(!l)return null;
    if(l.length===1)return l[0];let i;do i=Math.random()*l.length|0;while(i===this.lastTake[k]);this.lastTake[k]=i;return l[i];}
  _fx(kind,inp,out){ // colours a sound
    const c=this.ctx,F=(t,f,q,g)=>{const n=c.createBiquadFilter();n.type=t;n.frequency.value=f;if(q)n.Q.value=q;if(g)n.gain.value=g;return n;};const shape=fn=>{const n=c.createWaveShaper(),a=new Float32Array(1024);for(let i=0;i<1024;i++)a[i]=fn(i/511.5-1);n.curve=a;return n;};const chain=(...l)=>{let p=inp;for(const n of l){p.connect(n);p=n;}p.connect(out);};const stops=[];
    if(kind==='laptop')chain(F('highpass',340,.7),F('peaking',1500,1,7),shape(x=>Math.tanh(x*2.2)*.62),F('lowpass',3900,.8));
    else if(kind==='low')chain(F('lowpass',650,.6));
    else if(kind==='os')chain(F('highpass',180),shape(x=>Math.round(x*11)/11),F('lowpass',5200,.7));
    else if(kind==='metal'){const o=c.createOscillator();o.frequency.value=47;const r=c.createGain();r.gain.value=0;const d=c.createGain();d.gain.value=.5;o.connect(d);d.connect(r.gain);const dry=c.createGain();dry.gain.value=.72;const dl=c.createDelay(.05),fb=c.createGain(),wet=c.createGain();dl.delayTime.value=.0087;fb.gain.value=.56;wet.gain.value=.42;
      inp.connect(dry);inp.connect(r);dry.connect(out);const low=F('lowshelf',240,0,7);r.connect(low);low.connect(out);inp.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(out);o.start();stops.push(o);}
    else inp.connect(out);
    return stops;}
  play(name,o={}){
    const h=new Handle();h._a=this;h.name=name;h.pos=o.pos||null;h.onEnd=o.onEnd;h.level=o.vol??1;h.r=o.rate??1;
    if(!this.ctx||this.mute&&!o.loop){h._end();return h;}
    let sk=null;for(let i=0;i<3&&!this.has(name);i++){const al=ALIAS[name];if(!al)break;if(typeof al==='string'){if(al.startsWith('synth:')){sk=al.slice(6);break;}if(al===name)break;name=al;}else{if(al[0]===name)break;name=al[0];h.r*=al[1]??1;h.level*=al[2]??1;if(al[3])o={...o,filter:o.filter||al[3]};}}
    const c=this.ctx,t0=c.currentTime,bus=o.bus||'sfx';
    if(bus==='sfx'&&!o.loop){const L=this.last[name]||={t:-1,n:0};if(t0-L.t<.05){if(++L.n>4){h._end();return h;}h.level*=.72;o={...o,delay:(o.delay||0)+Math.random()*.05};}else{L.t=t0;L.n=0;}if(this.live.size>56&&(o.vol??1)<.5||this.live.size>84){h._end();return h;}}
    const f=this.find(name);let url=f?f.url:/\.(mp3|ogg|wav|m4a)$/i.test(name)?name:null,b=url?this.buf.get(url):null;
    if(!url){if(!this.missing.has(name))this.missing.add(name);b=synth(c,name,sk);}
    const go=b=>{if(h.stopped){h._end();return;}
      const s=c.createBufferSource();s.buffer=b;s.loop=!!o.loop;h.src=s;const g=c.createGain();h.g=g;h._base=f?f.g:1;const vary=o.vary??(bus==='sfx'&&!o.loop?.05:0);h.r*=1+(Math.random()*2-1)*vary;
      s.playbackRate.value=clamp(h.r*(bus==='ui'||bus==='music'?1:this._ts),.05,4);const t=c.currentTime+(o.delay||0),v=h.level*h._base;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+Math.max(.002,o.fade||.002));
      const pan=c.createStereoPanner?c.createStereoPanner():c.createGain();h.pan=pan;const sg=c.createGain();h.sg=sg;h.stops=this._fx(o.filter,s,g);g.connect(sg);sg.connect(pan);pan.connect(this.bus[bus]||this.bus.sfx);
      if(bus!=='music'&&bus!=='ui'){const rs=c.createGain();h.rs=rs;rs.gain.value=o.wet??(bus==='amb'?0:bus==='call'?.22:bus==='voice'?.16:.3);g.connect(rs);rs.connect(this.send);h.wet=rs.gain.value;}
      h.busName=bus;this._place(h,true);const on=o.offset!==undefined?o.offset:(f&&bus!=='music'&&!o.loop&&o.trim!==false?f.on:0);
      h.dur=(o.dur||((f&&f.off?f.off:b.duration)-on))/h.r;h.playing=true;h.t0=t;s.onended=()=>{this.live.delete(h);for(const x of h.stops)try{x.stop();}catch(e){}try{pan.disconnect();h.rs?.disconnect();}catch(e){}h._end();};
      s.start(t,Math.max(0,on));if(!o.loop&&(o.dur||f&&f.off&&f.off<b.duration-.05))s.stop(t+h.dur+.06);this.live.add(h);
      if(o.duck)this.duck(o.duck,h.dur,o.duckRel);if(bus==='sfx'&&h.level>=.9&&!o.loop&&/slam|boom|huge|explo|crash|stomp|impact|smash/.test(name))this.duck(.38,.16,.3);};
    if(b)go(b);else this.load(url).then(b=>{const late=c.currentTime-t0;if(!o.loop&&bus==='sfx'&&late>.35){h._end();return;}go(b);}).catch(()=>h._end());
    return h;}
  loop(name,o={}){return this.play(name,{...o,loop:true,fade:o.fade??.12});}
  voice(url,o={}){return this.playVoice(url,o);}
  playVoice(url,o={}){return this.play(url,{bus:'voice',duck:.55,...o});}
  // everything else makes room: amount 0..1 for sec seconds
  duck(a,sec=1.2,rel=.35){if(!this.ctx)return;this._duck.push({a,t:this.ctx.currentTime+sec,rel});}
  hang(on=true,len=.065){const p=this.hangNode?.parameters;if(!p)return;p.get('len').value=len;p.get('hold').value=on?1:0;if(typeof on==='number'&&on>0&&on!==1)setTimeout(()=>this.hang(false),on*1000);}
  setVolume(k,v){this.vols[k]=v;const c=this.ctx;if(!c)return;const t=c.currentTime;if(k==='master')this.master.gain.setTargetAtTime(this.mute?0:.9*v,t,.03);else for(const b of k==='sfx'?['sfx','amb','ui']:k==='voice'?['voice','call']:[k])if(this.bus[b])this.bus[b].gain.setTargetAtTime(BUS[b]*v,t,.03);const S=this.G?.save;if(S){S.vol={...(S.vol||{}),[k]:v};this.G.saveNow?.();}}
  fadeBus(k,v,t=.5){const b=this.bus[k];if(b)b.gain.setTargetAtTime(BUS[k]*v*(this.vols[k==='amb'||k==='ui'?'sfx':k==='call'?'voice':k]??1),this.ctx.currentTime,t/3);}
  level(k='voice'){const a=this.meters?.[k];if(!a)return 0;a.getFloatTimeDomainData(a._d);let s=0;for(let i=0;i<512;i+=2)s+=a._d[i]*a._d[i];return Math.min(1,Math.sqrt(s/256)*5);}
  _place(h,now){const P=typeof h.pos==='function'?h.pos():h.pos;if(!P||!h.sg)return;const L=this.lis,dx=P.x-L.x,dy=(P.y??1)-L.y,dz=P.z-L.z,d=Math.hypot(dx,dy,dz)||.01;let p=(dx*L.rx+dz*L.rz)/d;p=clamp(p*Math.min(1,d/5)*.85,-.9,.9);const a=1/(1+Math.max(0,d-7)/13);const t=this.ctx.currentTime;
    const w=h.wet*(.7+Math.min(1.2,d/16));if(now){if(h.pan.pan)h.pan.pan.value=p;h.sg.gain.value=a;h._p=p;h._at=a;h._w=-1;}
    else{if(!(Math.abs(p-h._p)<=.012)){h._p=p;h.pan.pan?.setTargetAtTime(p,t,.035);}if(!(Math.abs(a-h._at)<=.008)){h._at=a;h.sg.gain.setTargetAtTime(a,t,.035);}}
    if(h.rs&&!(Math.abs(w-h._w)<=.01)){h._w=w;h.rs.gain.setTargetAtTime(w,t,.05);}}
  update(cam,ts,dt){
    const c=this.ctx;if(!c)return;if(c.state==='suspended'&&(this._try=(this._try||0)-dt)<=0){this._try=.7;if(globalThis.navigator?.userActivation?.hasBeenActive)c.resume().catch(()=>{});}
    if(cam){const e=cam.matrixWorld.elements,L=this.lis;L.x=e[12];L.y=e[13];L.z=e[14];const n=Math.hypot(e[0],e[2])||1;L.rx=e[0]/n;L.rz=e[2]/n;}
    const now=c.currentTime;if(now-(this._pl||0)>.045||now<(this._pl||0)){this._pl=now;for(const h of this.live)if(h.pos)this._place(h);} // 20 times a second is plenty for where a sound comes from; the nodes glide in between
    // while somebody talks the blows step back a little: the jokes have to be understood
    const talk=this.level('voice')>.035||this.level('call')>.035;if(talk)this._tk=now;const sd=now-(this._tk??-9)<.35?.66:1;if(sd!==this._sd){this._sd=sd;this.sduck.gain.setTargetAtTime(sd,now,sd<1?.05:.16);}
    // slow motion bends the whole world: pitch falls, the highs close. A hitstop of a few frames does not
    if(ts<.02){this._st=(this._st||0)+dt;if(this._st<.3)ts=this._lts??1;}else{this._st=0;this._lts=ts;}
    this._slow+=(clamp(ts,.12,1)-this._slow)*Math.min(1,dt*(ts<this._slow?9:14));const k=this._slow>.93?1:.42+.58*this._slow;
    if(Math.abs(k-this._ts)>.012||k===1&&this._ts!==1){this._ts=k;for(const h of this.live)if(h.src&&h.busName==='sfx'&&!h.stopped)h.src.playbackRate.setTargetAtTime(clamp(h.r*k,.05,4),now,.03);this.time.frequency.setTargetAtTime(k===1?20000:500+Math.pow(this._slow,1.6)*9000,now,.04);}
    let d=0,rel=.35;for(let i=this._duck.length-1;i>=0;i--){const q=this._duck[i];if(q.t<now){this._duck.splice(i,1);rel=q.rel;}else if(q.a>d)d=q.a;}if(d!==this._d0){this.mduck.gain.setTargetAtTime(1-d,now,d>(this._d0||0)?.03:rel/2);this._d0=d;}
  }
}
