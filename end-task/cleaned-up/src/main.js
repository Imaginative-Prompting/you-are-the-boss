// Browser entry: builds the game, the renderer, the systems and runs the frame loop.
import * as THREE from 'three';
import { createGame } from './core/game.js';
const q={};for(const[k,v]of new URLSearchParams(location.search))q[k]=v===''?'1':v;
const bar=document.getElementById('bootbar'),boot=document.getElementById('boot');
let far=0;const prog=k=>{if(k>far){far=k;if(bar)bar.style.transform=`scaleX(${k.toFixed(3)})`;}};
const canvas=document.getElementById('gl');
const tick=()=>new Promise(r=>setTimeout(r,0));
let curtain=true;setTimeout(()=>{const m=document.getElementById('bootmore');if(m)m.style.opacity=1;},7000); // whoever has to wait is told why
(async()=>{
  prog(.05);
  const G=await createGame({query:q,progress:prog,seed:q.seed?+q.seed:undefined});
  const mark=(()=>{let l=performance.now();G.boot||={};G.boot.modules=Math.round(l);return n=>{const t=performance.now();G.boot[n]=Math.round(t-l);l=t;};})();
  window.G=G;G.progress=prog;G.canvas=canvas;G.ui=document.getElementById('ui');
  // ---- renderer: src/render/renderer.js (S15/S2), plain fallback
  try{const m=await import('./render/renderer.js');G.gfx=m.createGfx(canvas,G);G.renderer=G.gfx.renderer;}
  catch(e){G.err('gfx',e);const r=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.shadowMap.enabled=true;r.toneMapping=THREE.ACESFilmicToneMapping;
    const fit=()=>{r.setPixelRatio(Math.min(devicePixelRatio||1,1.5));r.setSize(innerWidth,innerHeight,false);G.camera.aspect=innerWidth/innerHeight;G.camera.updateProjectionMatrix();};fit();addEventListener('resize',fit);
    G.renderer=r;G.gfx={renderer:r,render(){r.render(G.scene,G.camera);},kick(){}};}
  mark('gfx');
  G.flash=(c,a=1,d)=>{try{G.gfx.kick?.('flash',a,c,d);}catch(e){}};
  // ---- director for the scenes (S80)
  try{const m=await import('./core/memory.js');if(m.createWatcher&&!G.memory){const w=m.createWatcher(G);G.memory=w.shared||w;}}catch(e){G.err('memory',e);}
  prog(.42);await tick();
  // ---- the room
  for(const d of G.propDefs){try{const o=await d.build(G);if(o){if(!o.parent)G.scene.add(o);const p={def:d,obj:o,x:d.solid?.x??o.position.x,z:d.solid?.z??o.position.z,r:d.solid?.r??1,solid:d.solid||null,broken:false};G.props.push(p);}}catch(e){G.err('prop '+d.id,e);}}
  G.systems.push({id:'props',order:0,update(G,dt){for(const p of G.props)if(p.def.update)p.def.update(G,dt,p);}});
  mark('props');prog(.46);await tick();
  await G.initSystems();mark('systems');
  if(!G.scene.children.some(o=>o.isLight)&&!G.room?.root){G.scene.add(new THREE.HemisphereLight(0xffffff,0x334455,1.4));const s=new THREE.DirectionalLight(0xffeedd,2);s.position.set(8,14,6);G.scene.add(s);}
  if(q.bot)try{const m=await import('./core/bot.js');G.bot=m.makeBot(q.bot,G);}catch(e){G.err('bot',e);}
  prog(.62);
  try{await Promise.race([G.gfx.warm?.()??G.renderer.compileAsync?.(G.scene,G.camera),new Promise(r=>setTimeout(r,60000))]);}catch(e){}
  mark('warm');
  prog(1);
  // ---- where to begin
  const n=q.fight?(isNaN(+q.fight)?Math.max(1,G.employees.findIndex(e=>e.id===q.fight)+1):+q.fight):0;
  if(q.hud==='0')document.documentElement.classList.add('nohud');
  if(q.atk&&G.attackById(q.atk)?.phase===2)q.p2='1';
  if(q.practice)G.startPractice({emp:n||1,phase:q.p2?2:1,atk:q.atk});
  else if(n||q.atk||q.bot||q.p2){G.start({index:Math.max(0,(n||1)-1),skipIntro:true,phase:q.p2?2:1,list:(q.bot&&!n)?undefined:G.employees.slice()});if(!q.enter&&(!q.bot||navigator.webdriver))setTimeout(()=>G.skipScene(),60);}
  else if(q.scene){G.newRun({});G.resetFight(q.p2?2:1);if(!['intro','win','fakewin'].includes(q.scene))G.spawnEmployee(q.emp?+q.emp-1:0);G.playScene(q.scene,{emp:G.emp,index:0,first:true},()=>G.setState(q.scene==='win'?'ending':q.scene==='lose'?'over':'fight'));}
  else G.toTitle();
  // the title already runs behind the loading bar; the curtain goes up when it runs smoothly and everybody in the call has a face (five seconds at most)
  let calm=0,up=0;const open=()=>{if(!curtain)return;curtain=false;boot.style.opacity=0;boot.style.pointerEvents='none';setTimeout(()=>boot.remove(),700);};for(const n of['keydown','pointerdown'])addEventListener(n,open,{once:true}); // whoever is in a hurry gets the title at once
  // ---- the loop
  let last=performance.now(),fatal=0;
  const frame=now=>{requestAnimationFrame(frame);const raw=Math.max(0,(now-last)/1000);last=now;if(curtain){up+=raw;calm=raw<.07?calm+1:0;const T=G.meeting?.tiles;if(calm>8&&(!T||T.ready!==false)||up>5)open();}
    try{G.advance(raw);
      G.director?.update?.(raw);                         // the scenes run on real time, after all systems: the scene camera has the last word
      G.gfx.render(raw);
      for(const s of G.systems)if(s.overlay)try{s.overlay(G,G.renderer);}catch(e){G.err('overlay '+s.id,e);}
    }catch(e){G.err('frame',e);if(++fatal===30){try{const r=G.renderer;G.gfx={...G.gfx,render(){r.setRenderTarget(null);r.render(G.scene,G.camera);}};}catch(_){}}}
  };
  requestAnimationFrame(frame);
  addEventListener('blur',()=>{if(G.state==='fight'&&!q.bot&&!q.fight&&!G.practice?.demo)G.pause?.(true);});
  G.ready=true;document.documentElement.dataset.ready='1';
})().catch(e=>{console.error('[boot]',e&&e.stack||e);const d=document.querySelector('#boot div');if(d)d.innerHTML='The call could not be started.<br><small>'+String(e&&e.message||e)+'</small>';});
