// The game: G, the registry, the flow of a run. No DOM in here: it also runs in node (sim.js).
import * as THREE from 'three';
const err=(where,e)=>{ const k=where+(e&&e.message); if(!err.seen.has(k)){err.seen.add(k); console.error('['+where+']',e&&e.stack||e);} };
err.seen=new Set();
export const logError=err;

export function mulberry(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

function createBus(){const m=new Map(),once={};return{
  on(n,f){if(!m.has(n))m.set(n,new Set());m.get(n).add(f);return()=>m.get(n).delete(f);},
  once(n,f){const off=this.on(n,d=>{off();f(d);});return off;},
  off(n,f){m.get(n)?.delete(f);},
  emit(n,d={}){if(n==='half'||n==='bossDead'||n==='phase'){const k=n+(d.n||''),now=this.now?.()??0;if(now-(once[k]??-9)<.5&&now>=(once[k]??-9))return;once[k]=now;} // two owners may say it, it happens once
    const s=m.get(n);if(s)for(const f of [...s])try{f(d);}catch(e){err('bus:'+n,e);}
    const a=m.get('*');if(a)for(const f of [...a])try{f(n,d);}catch(e){err('bus:*',e);}}};}

export const SAVE_KEY='clean.endtask.save.v1';
function loadSave(){const d={runs:0,best:0,wins:0,losses:0,deaths:{},beaten:{},seen:{},ach:{},opts:{vol:1,music:.7,voice:1,shake:1,quality:'auto'},mem:{},secrets:{}};
  try{const s=JSON.parse(globalThis.localStorage?.getItem(SAVE_KEY)||'{}');return Object.assign(d,s,{opts:Object.assign(d.opts,s.opts||{})});}catch(e){return d;}}

async function loadFolder(paths,base){const out=[];
  await Promise.all(paths.map(async(p,i)=>{try{const m=await import(base+p);const d=m.default;if(!d||!d.id){console.error('[load] '+p+' has no default export with an id');return;}d._file=p;out.push([i,d]);}catch(e){err('load '+p,e);}}));
  return out.sort((a,b)=>a[0]-b[0]).map(x=>x[1]);}

// opts: {headless, seed, manifest, progress(k)}
export async function createGame(opts={}){
  const base=new URL('../../',import.meta.url).href;
  const q=opts.query||{};
  const G={THREE,headless:!!opts.headless,q,t:0,rt:0,frame:0,dt:1/60,state:'boot',scene:new THREE.Scene(),camera:new THREE.PerspectiveCamera(50,16/9,.1,400),
    arena:{hx:17,hz:13,h:9},threats:[],boss:null,emp:null,bus:createBus(),hooks:{},room:{},flags:{},
    practice:null,timeScale:1,_slow:0,_slowT:0,_stop:0,_scene:null,systems:[],save:opts.headless?Object.assign(loadSave(),opts.save||{}):loadSave()};
  G.bus.now=()=>G.t;
  G.seed=(opts.seed??(Math.random()*2**31))|0; let rnd=mulberry(G.seed); G.rng=()=>rnd(); G.reseed=s=>{G.seed=s|0;rnd=mulberry(G.seed);};
  G.pick=a=>a[Math.floor(G.rng()*a.length)%a.length]; G.rand=(a,b)=>a+(b-a)*G.rng();
  G.saveNow=()=>{if(!G.headless)try{localStorage.setItem(SAVE_KEY,JSON.stringify(G.save));}catch(e){}};
  try{const m=await import('./save.js');const keep=opts.save;m.initSave?.(G);if(keep)Object.assign(G.save,keep);}catch(e){err('save.js',e);}
  const S0=G.save;S0.seen||={};S0.runs??=0;S0.wins??=0;S0.losses??=0;S0.best??=0;S0.beaten||={};S0.lostTo||={};S0.settings||={};S0.flags||={};S0.opts||=S0.settings;
  G.mods={};G.props=[];G.propDefs=[];
  G.err=err;
  // services: real ones replace these (fx.js, audio.js, …). They never throw.
  const noop=()=>null;
  G.fx={spawn:noop}; G.sfx=noop; G.shake=noop; G.flash=noop; G.music=noop;
  G.say=(who,text,o)=>{ if(text) G.bus.emit('say',{who,text,...(o||{})}); };
  G.slow=(scale,sec)=>{G._slow=scale;G._slowT=sec;}; G.hitstop=s=>{ if(!G.headless) G._stop=Math.max(G._stop,s); };
  G.setState=s=>{if(s===G.state)return;const from=G.state;G.state=s;G.bus.emit('state',{to:s,from});};

  // ---- registry
  const M=opts.manifest||(await import('../manifest.js')).default;
  const groups=G.headless?['attacks1','attacks2','employees','events']:['attacks1','attacks2','employees','events','scenes','props','systems'];
  let n=0;const res={};
  await Promise.all(groups.map(async g=>{res[g]=await loadFolder(M[g]||[],base);n++;opts.progress?.(.08+.32*n/groups.length);}));
  G.attacks={1:res.attacks1.filter(a=>typeof a.run==='function'),2:res.attacks2.filter(a=>typeof a.run==='function')};
  for(const p of[1,2])for(const a of G.attacks[p])a.phase=p;
  G.attackById=id=>G.attacks[1].find(a=>a.id===id)||G.attacks[2].find(a=>a.id===id);
  G.employees=res.employees.sort((a,b)=>(a.order??99)-(b.order??99));
  G.events=res.events; G.scenes={};for(const s of res.scenes||[])G.scenes[s.id]=s;
  G.propDefs=res.props||[]; const sysDefs=(res.systems||[]).sort((a,b)=>(a.order??50)-(b.order??50));

  G.bus.on('hit',d=>{G.lastHitAtk=typeof d.atk==='string'?G.attackById(d.atk)||d.atk:d.atk||null;});
  // ---- core parts
  const core=async(f,fn)=>{try{const m=await import('./'+f);if(typeof m[fn]!=='function')throw new Error(f+' does not export '+fn);return m[fn];}catch(e){err('core '+f,e);return null;}};
  const [mkCombat,mkBoss,mkEmp]=await Promise.all([core('combat.js','createCombat'),core('boss.js','createBoss'),core('ai.js','createEmployee')]);
  {const mk=await core('input.js','createInput');if(mk)try{G.input=mk(G);}catch(e){err('input',e);}}
  if(!G.input)G.input=virtualInput();
  if(mkCombat)try{const c=mkCombat(G);G.combat=c||G.combat;}catch(e){err('combat',e);}
  const vec=o=>{for(const k of['pos','vel']){const v=o[k];if(!v?.isVector3)o[k]=new THREE.Vector3(v?.x||0,v?.y||0,v?.z||0);}return o;};
  // ---- systems (browser): each one isolated, a broken one is unplugged after 5 errors
  G.initSystems=async()=>{let nS=0,nap=0;for(const d of sysDefs){const now=globalThis.performance?.now?.()||0;if(now-nap>30){opts.progress?.(.46+.16*nS/sysDefs.length);await new Promise(r=>setTimeout(r,0));nap=globalThis.performance?.now?.()||0;}nS++;const t0=globalThis.performance?.now?.()||0;let r;try{r=d.init?.(G);
      // a system that waits for something (files, decoding) doesn't hold up the title: it joins when it's ready. Only the room is waited for.
      if(r&&typeof r.then==='function'){const add=()=>{if(!G.systems.includes(d)){G.systems.push(d);G.systems.sort((a,b)=>(a.order??50)-(b.order??50));}};const p=r.then(add,e=>err('system '+d.id,e));
        await Promise.race([p,new Promise(ok=>setTimeout(ok,d.id==='room'?20000:350))]);}
      else G.systems.push(d);}catch(e){err('system '+d.id,e);}(G.boot||={})['sys '+d.id]=Math.round((globalThis.performance?.now?.()||0)-t0);}};
  if(mkBoss)try{const b=mkBoss(G);G.boss=b||G.boss;if(G.boss)vec(G.boss);if(G.boss&&!('obj' in G.boss))Object.defineProperty(G.boss,'obj',{get(){return this.root;},configurable:true});}catch(e){err('boss',e);}
  try{(await import('./tune.js')).install(G);}catch(e){err('tune',e);} // S4: all difficulty numbers

  try{const m=await import('./lineup.js');m.install?.(G);}catch(e){err('lineup.js',e);}
  // ---- a run. The line-up: G.variety.plan(G) (sets G.run.lineup=[ids]) > lineup.js > everybody in order
  try{const m=await import('../meeting/learn.js');G.learn=m.createLearn(G);}catch(e){err('learn',e);}
  const byId=id=>typeof id==='object'?id:G.employees.find(e=>e.id===id);
  G.lineup=()=>{let l=null;if(!G.practice){try{G.variety?.plan?.(G);l=G.run?.lineup;}catch(e){err('variety.plan',e);}
      if(!l?.length)try{l=G.hooks.lineup?.(G);}catch(e){err('lineup',e);}}
    const on=e=>{try{return !e.when||e.when(G);}catch(x){return false;}};
    l=(l||[]).map(byId).filter(Boolean);if(!l.length)l=G.employees.filter(e=>!e.guest&&!e.secret&&!e.finale&&!e.when&&e.id!=='nightguard').slice();
    if(!G.practice){const g=guard();if(g)l=l.filter(e=>e!==g);}
    if(!G.practice)for(const e of G.employees)if(e.when&&!e.guest&&!e.finale&&!l.includes(e)&&on(e))l.push(e);
    return l;};
  G.newRun=(o={})=>{G.run={index:o.index||0,list:[],lineup:null,time:0,beaten:0,t0:G.t,stats:{hits:0,misses:0,hurt:0,dodges:0,used:{}},seen:{},dead:[],startedAt:G.rt,event:null,practice:!!G.practice};
    if(!G.practice&&!G.save._counts){const n=G.save.runs;G.bus.emit('runStart',{index:G.run.index});if(G.save.runs===n)G.save.runs++;G.saveNow();}
    G.run.n=G.save.runs;G.run.list=G.lineup();if(o.list)G.run.list=o.list.map(byId).filter(Boolean);G.run.lineup=G.run.list.map(e=>e.id);
    for(const ev of G.events){try{if((!ev.when||ev.when(G))&&G.rng()<(ev.chance??1)&&!G.run.event){G.run.event=ev;ev.start?.(G);G.bus.emit('event',{id:ev.id});}}catch(e){err('event '+ev.id,e);}}
    G.bus.emit('run',{n:G.save.runs});};
  G.spawnEmployee=i=>{G.despawn();const d=G.run.list[i];if(!d)return null;G.run.index=i;
    try{G.emp=mkEmp(G,d);}catch(e){err('employee '+d.id,e);G.emp=null;}
    if(G.emp){vec(G.emp);if(!('obj' in G.emp))Object.defineProperty(G.emp,'obj',{get(){return this.root;},configurable:true});G.emp.pos.set(0,0,G.arena.hz-1.5);G.emp.yaw=Math.PI;if(G.emp.root&&!G.emp.root.parent)G.scene.add(G.emp.root);}
    return G.emp;};
  G.despawn=()=>{if(G.emp){try{G.emp.remove?.();}catch(e){err('emp.remove',e);}if(G.emp.root)G.scene.remove(G.emp.root);G.emp=null;}};
  G.resetFight=(phase=1)=>{try{G.combat?.reset?.();}catch(e){err('combat.reset',e);}G.threats.length=0;try{const st={phase,pos:{x:0,z:-4},yaw:0,valueOf(){return phase;}};G.boss?.reset?.(st);if(phase===2&&G.boss&&G.boss.phase!==2)G.boss.setPhase?.(2);}catch(e){err('boss.reset',e);}G.flags.halfDone=phase===2;};

  // ---- scenes: generators; missing or broken scenes are simply skipped
  G.playScene=(id,data={},then)=>{const def=G.scenes[id];const S={id,data,t:0,wait:0,live:false,skippable:true,skipped:false,then,def};
    G._scene=S;G.sceneNow=S;G.setState('scene');G.bus.emit('scene',{id,data});
    if(!def||typeof def.run!=='function'){S.done=true;return S;}
    if(G.director?.play){S.external=true;let ended=false;const fin=()=>{if(ended)return;ended=true;S.done=true;};
      try{const p=G.director.play(id,data);if(p&&p.then)p.then(fin,e=>{err('scene '+id,e);fin();});else fin();}catch(e){err('director '+id,e);fin();}return S;}
    try{S.gen=def.run(G,S);}catch(e){err('scene '+id,e);S.done=true;}
    return S;};
  G.skipScene=()=>{const S=G._scene;if(!S||S.done||!S.skippable)return false;if(S.external){try{G.director.skip();}catch(e){err('director.skip',e);S.done=true;}return true;}S.skipped=true;try{S.gen?.return?.();}catch(e){err('scene '+S.id,e);}try{S.def?.skip?.(G,S);}catch(e){err('scene skip '+S.id,e);}S.done=true;G.bus.emit('sceneSkip',{id:S.id});return true;};
  function stepScene(dt){const S=G._scene;if(!S)return;S.t+=dt;
    if(S.external){if(S.t>(S.def.max||120))S.done=true;}else if(!S.done){S.wait-=dt;let guard=0;while(S.wait<=0&&guard++<50){let r;try{r=S.gen.next(dt);}catch(e){err('scene '+S.id,e);S.done=true;break;}
      if(r.done){S.done=true;break;}if(typeof r.value==='number'&&r.value>0){S.wait+=r.value;}else{S.wait=0;break;}}
      if(S.t>(S.def.max||60)){S.done=true;}}
    if(S.done){G._scene=null;G.sceneNow=null;G.bus.emit('sceneEnd',{id:S.id});try{S.then?.();}catch(e){err('scene.then '+S.id,e);}}}

  // ---- the flow
  G.toTitle=()=>{G._scene=null;G.sceneNow=null;G.despawn();G.practice=null;G.resetFight(1);G.setState('title');};
  G.start=(o={})=>{ // o: {index, practice:{p2}, skipIntro, phase}
    G._scene=null;G.sceneNow=null;G.practice=o.practice||null;G.phaseStart=o.phase||(G.practice?.p2||G.practice?.phase===2?2:1);
    G.newRun(o);G.resetFight(G.phaseStart);if(G.practice)G.bus.emit('practice',{...G.practice});
    if(o.skipIntro||G.practice)return nextFight(o.index||0);
    G.playScene('intro',{first:!G.save.seen.intro,last:G.save.lastWinner},()=>{G.save.seen.intro=1;G.saveNow();nextFight(o.index||0);});};
  function nextFight(i){const phase=G.phaseStart||1;G.resetFight(phase);const e=G.spawnEmployee(i);if(!e){return win();}
    G.bus.emit('empEnter',{emp:e,index:i});
    G.playScene('enter',{emp:e,index:i},()=>{G.fightT=0;G.run.fight={t:0,hits:0,hurt:0};G.setState('fight');G.bus.emit('fight',{emp:e,index:i});});}
  G.nextFight=nextFight;
  const guard=()=>G.employees.find(e=>e.id==='nightguard'||e.finale);
  // the ladder is done: a fake win, then the one nobody invited to the call. The real win only after that.
  function win(){const g=guard();if(g&&!G.run.finale&&!G.practice){G.run.finale=true;G.bus.emit('fakeWin',{});
      G.playScene('fakewin',{next:g},()=>{G.run.list.push(g);G.run.lineup.push(g.id);nextFight(G.run.list.length-1);});return;}
    G.run.won=true;const w=G.save.wins;G.bus.emit('win',{});G.bus.emit('runEnd',{won:true,killer:null,beaten:G.run.beaten,time:G.run.time});if(G.save.wins===w)G.save.wins++;G.save.lastWinner=null;G.saveNow();
    G.playScene('win',{},()=>{G.setState('ending');});}
  function lose(){const e=G.emp,id=e?.def.id;const l=G.save.losses;G.save.lastWinner=id;G.save.lastWinnerName=e?.def.name;
    G.bus.emit('bossDead',{emp:e});G.bus.emit('runEnd',{won:false,killer:id,beaten:G.run.beaten,time:G.run.time});if(G.save.losses===l){G.save.losses++;G.save.lostTo[id]=(G.save.lostTo[id]||0)+1;}G.saveNow();
    G.playScene('lose',{emp:e},()=>{G.setState('over');});}
  function empDown(){const e=G.emp;if(!G.practice){G.run.dead.push(e.def.id);G.run.beaten++;}G.saveNow();
    G.bus.emit('empDead',{emp:e,atk:G.lastHitAtk||null,index:G.run.index,left:G.run.list.length-G.run.index-1});
    G.playScene('kill',{emp:e,index:G.run.index,atk:G.lastHitAtk||G.boss?.atk||null,last:G.run.index>=G.run.list.length-1},()=>{if(G.practice)return nextFight(G.practice.lock?G.run.index:(G.run.index+1)%G.run.list.length);nextFight(G.run.index+1);});}
  function halfway(){G.flags.halfDone=true;const first=!G.save.seen.transform;G.bus.emit('half',{first});
    try{G.combat?.reset?.();}catch(e){err('combat.reset',e);}
    const id=first||!G.scenes.transform_short?'transform':'transform_short';
    G.playScene(id,{first},()=>{if(G.boss.phase!==2)try{G.boss.setPhase?.(2);}catch(e){err('setPhase',e);}G.save.seen.transform=1;G.saveNow();G.setState('fight');G.bus.emit('phase',{n:2});});}

  // ---- one fixed step
  let repT=.6;
  G.step=dt=>{G.dt=dt;G.t+=dt;G.frame++;
    try{G.input.poll?.(dt);}catch(e){err('input.poll',e);}
    if(G.bot)try{const it=G.bot.step?G.bot.step(G,dt):G.bot.update(dt);G.intent=it||null;}catch(e){err('bot',e);}
    const live=G.state==='fight'||(G.state==='scene'&&G._scene?.live);
    if(G.state==='fight'){G.fightT=(G.fightT||0)+dt;if(G.run)G.run.time+=dt;}
    // ?atk=id or practice with one attack: the boss does it over and over
    const rep=q.atk||G.practice?.atk;if(rep&&G.state==='fight'&&G.boss&&!G.boss.atk&&(G.boss.free?.()??true)){repT-=dt;if(repT<=0){repT=.9;const a=G.attackById(rep);if(a)try{(G.boss.startAttack||G.boss.useId)?.(a);}catch(e){err('atk '+rep,e);}}}
    if(live){try{G.boss?.update(dt);}catch(e){err('boss.update',e);}
      if(G.emp)try{G.emp.update(dt);}catch(e){err('emp.update '+G.emp.def?.id,e);}
      try{G.combat?.update(dt);}catch(e){err('combat.update',e);}
      // no attack may hold the fight for ever: after 16 s it's over, whatever it is waiting for
      const cr=G.combat?.run;if(cr&&cr.t>(cr.def?.maxT||16)){err('attack '+cr.def?.id+' ran too long, cancelled',{});try{G.combat.cancel('timeout');}catch(e){err('cancel',e);}}
      if(G.learn?.update)try{G.learn.update(dt);}catch(e){err('learn.update',e);}
      const ev=G.run?.event;if(ev?.update)try{ev.update(G,dt);}catch(e){err('event '+ev.id,e);}}
    if(G.state==='scene')stepScene(dt);
    else if(G.state==='fight'&&G.boss){const b=G.boss,e=G.emp;
      if(G.hooks.outcome)try{if(G.hooks.outcome(G)){try{G.input.endStep?.();}catch(e){}return;}}catch(e){err('hooks.outcome',e);}
      if(q.god||G.practice)b.hp=Math.max(b.hp,G.practice?b.maxHp*(b.phase===1&&!G.practice.p2?.5:.35):1);
      if(b.hp<=0){lose();}
      else if(!e||e.hp<=0){
        // the last one always forces the second form out of you, however well you play
        const lastOne=e&&!G.practice&&(G.run.finale||G.run.index>=G.run.list.length-1||e.def.forces2==='always');
        if(lastOne&&!G.flags.halfDone&&b.phase===1){const rh=e.maxHp*.6;e.dead=false;if(e.revive)try{e.revive(rh);}catch(x){err('revive',x);}e.dead=false;e.hp=Math.max(e.hp,rh);e.heals=Math.max(e.heals||0,1);G.bus.emit('secondWind',{emp:e});b.hp=Math.min(b.hp,b.maxHp*.5);halfway();}
        else if(e)empDown();else nextFight(G.run.index+1);}
      else if(b.phase===1&&!G.flags.halfDone&&(b.hp<=b.maxHp*.5)&&(!G.practice||!G.practice.stay1))halfway();}
    try{G.input.endStep?.();}catch(e){}
  };
  // ---- one rendered frame (browser): time scale, hit-stop, systems
  let acc=0;const H=1/60;
  G.advance=raw=>{raw=Math.min(raw,.1);if(Math.abs(raw-H)<.004)raw=H;else if(Math.abs(raw-H*2)<.004)raw=H*2;G.rt+=raw;
    let sc=G.timeScale;if(G._slowT>0){G._slowT-=raw;sc*=G._slow;}if(G._stop>0){G._stop-=raw;sc=0;}if(G.paused)sc=0;
    let sim=raw*sc*(+q.speed||1);acc+=sim;let k=0;while(acc>=H-1e-6&&k++<(q.speed?40:5)){acc-=H;G.step(H);}if(k>=5&&!q.speed)acc=0;
    if(sc===0||G.paused)try{G.input.poll?.(0);G.input.endStep?.();}catch(e){}
    G.alpha=acc/H;G.simDt=G.paused?0:sim;
    for(const s of G.systems)if(s.update)try{s.update(G,G.simDt,raw);}catch(e){s._e=(s._e||0)+1;err('system '+s.id,e);if(s._e>300){s.update=null;console.error('unplugged '+s.id);}}
    for(const s of G.systems)if(s.late)try{s.late(G,G.simDt,raw);}catch(e){s._e=(s._e||0)+1;err('system '+s.id,e);if(s._e>300){s.late=null;}}
  };
  // names the menus and screens use
  const prac=()=>G.practice;
  G.startRun=(o={})=>{G.paused=false;G.start({index:(o.emp||1)-1,skipIntro:!!o.skipIntro,phase:o.phase,list:o.list});};
  G.startPractice=(o={})=>{G.paused=false;const ph=o.phase||1;const i=typeof o.emp==='string'?Math.max(0,G.employees.findIndex(e=>e.id===o.emp)):(o.emp||1)-1;
    G.start({index:i,practice:{p2:ph===2,phase:ph,atk:o.atk||null,immortal:o.immortal!==false,lock:true},list:G.employees.slice()});};
  G.pause=v=>{G.paused=!!v;G.bus.emit('pause',{on:G.paused});};
  G.retry=()=>{const p=prac();if(p)return G.startPractice({emp:G.run.index+1,phase:p.phase,atk:p.atk});G.paused=false;G.start({skipIntro:true});};
  G.flow={retry:G.retry,title:()=>{G.paused=false;G.toTitle();},start:G.startRun,practice:G.startPractice,skip:()=>G.skipScene()};
  return G;
}
// the same surface as src/core/input.js, driven by code (bots, headless)
export function virtualInput(){const d=new Set(),hit=new Set(),rel=new Set(),t={};let buf={};
  return{virtual:true,move:{x:0,y:0},look:{x:0,y:0},dir:'n',device:'kbm',
    press(b){if(!d.has(b)){d.add(b);hit.add(b);buf[b]=.35;t[b]=0;}},release(b){if(d.delete(b))rel.add(b);},
    down:b=>d.has(b),held:b=>d.has(b),hit:b=>hit.has(b),pressed:b=>hit.has(b),up:b=>rel.has(b),released:b=>rel.has(b),heldFor:b=>d.has(b)?t[b]||0:0,
    take(b){if(buf[b]>0){buf[b]=0;return true;}return false;},glyph:()=>'',rumble(){},
    poll(dt){for(const b of d)t[b]=(t[b]||0)+dt;for(const k in buf)buf[k]-=dt;},endStep(){hit.clear();rel.clear();}};}
