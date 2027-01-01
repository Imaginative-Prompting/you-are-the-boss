// Headless game for node: import {createSim} from './src/core/sim.js'  (run node with  --import ./notes/hooks.mjs)
import { createGame } from './game.js';
export async function createSim(o={}){const G=await createGame({headless:true,seed:o.seed??1,save:o.save,query:{...(o.god?{god:1}:{})},manifest:o.manifest});
  if(o.run)G.save.runs=o.run; const listeners=[];
  try{const m=await import('./memory.js');if(m.createWatcher&&!G.memory){const w=m.createWatcher(G);G.memory=w.shared||w;}}catch(e){}
  if(o.bot){const m=await import('./bot.js');G.bot=m.makeBot(o.bot,G,o.botOpts||{});}
  G.runSteps=n=>{for(let i=0;i<n;i++)G.step(1/60);};
  G.runUntil=(pred,maxSec=600)=>{let i=0;const m=maxSec*60;while(i++<m&&!pred(G))G.step(1/60);return i/60;};
  const restart=(p={})=>G.start({index:(p.employee??o.employee??1)-1,skipIntro:true,phase:p.phase??o.phase??1,list:p.list||o.list});
  restart();
  return {G,step:()=>G.step(1/60),restart};}
