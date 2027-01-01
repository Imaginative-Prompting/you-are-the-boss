// AUDIO SYSTEM (s85): starts the engine, gives the game G.audio + G.sfx, and mixes by what is going on in the fight.
import {Audio} from '../core/audio.js';
import ALIAS from '../core/audio-alias.js'; // names people use in code -> the recording that fits, bent
let A,heart=0,holdH=null,holdT=0,holding=false,holdFull=false;
const stopHold=()=>{holding=false;if(holdH){holdH.stop(.07);holdH=null;}};
const hp=b=>b&&b.maxHp?Math.max(0,b.hp/b.maxHp):1;
export function alias(o){Object.assign(ALIAS,o);}
export default {id:'audio',order:0,
  init(G){
    const q=G.q||{};A=G.audio=new Audio(G,{mute:q.mute!==undefined&&q.mute!=='0'});
    G.sfx=(n,o={})=>A.play(n,{...o,bus:o.bus||(/^(ui|call|msg|menu|photo|toast|ach)[_-]?/.test(n)?'ui':'sfx')});
    G.audio.alias=alias;
    this.opts(G);
    const on=(e,f)=>G.bus.on(e,d=>{try{f(d||{});}catch(x){console.error('[audio] '+e,x);}});
    // the room answers differently the emptier it gets: carpet and people swallow sound, an empty floor gives it back
    const room=()=>{if(G.boss?.phase===2)return A.setSpace('os',.8);const n=G.run?.list?.length||9,i=G.run?.index||0,k=i/Math.max(1,n-1);A.setSpace(k<.34?'office':k<.72?'half':'empty',1.5);};
    on('empEnter',room);on('phase',()=>A.setSpace('os',.6));on('win',()=>A.setSpace('empty',.5));on('state',d=>{if(d.to==='title')A.setSpace('empty',.5);if(d.to==='fight'||d.to==='title')A.hang(false);});
    // half health: the whole mix hangs like a crashed computer: whatever was sounding last repeats until it lets go
    on('half',d=>{const s=d.first===false?.3:.6;A.hang(true,.072);setTimeout(()=>A.hang(false),s*1000);});
    on('hit',d=>{const v=Math.min(1,(d.dmg||20)/55),p=d.emp?.pos;A.play('slam-sub',{pos:p,vol:.35+.75*v,rate:1.15-.35*v,wet:.1});if((d.dmg||0)>=30)A.duck(.45,.2,.35);});
    // under every blow that lands: the part you feel. foley.js gives it its sound; a hail of them shares the weight
    let impT=0,impN=0;on('impact',d=>{const n=A.ctx.currentTime,p={x:d.x,y:.5,z:d.z},w=Math.max(.2,Math.min(1.15,(d.dmg||20)/48));if(n-impT>.14)impN=0;impT=n;if(++impN>7)return;const q=1/Math.sqrt(impN);
      if(w>.38)A.play('slam-sub',{pos:p,vol:.62*w*q,rate:1.25-.42*w,wet:.1});if(w>.7&&impN===1)A.duck(.4,.18,.3);});
    on('sweep',d=>{const th=d.th;if(th){if(th._heard)return;th._heard=1;}A.play('whoosh-heavy',{pos:{x:d.x,y:1,z:d.z},vol:.7});}); // the event comes every frame while a wave grows: one wave, one whoosh
    on('grab',d=>{A.play('grab_clap',{pos:d.emp?.pos,vol:.9});A.duck(.5,.5,.4);});
    let den=0;on('denied',()=>{const n=A.ctx.currentTime;if(n-den>.25){den=n;A.play('os-denied',{bus:'ui',vol:.35,rate:.9});}});
    on('stagger',()=>{A.play('slam-sub',{pos:G.boss?.pos,vol:.9,rate:.8});A.duck(.6,.5,.5);});
    // a heavy blow on its way to you has a voice of its own, wherever the camera looks
    on('empMove',d=>{const m=d.move||{};if((m.dmg||0)>=19&&!m.sfxTell)A.play('glint-heavy',{pos:d.emp?.pos,vol:.32,rate:.62,wet:.4});});
    on('settings',()=>this.opts(G));
    on('secondWind',()=>{A.play('whoosh-rise',{vol:.9,rate:.8});});
    on('dodge',d=>{if(d.through)A.play('whoosh-mid',{pos:d.emp?.pos,vol:.4,rate:1.5});if(d.perfect)A.play('glint-dodge',{pos:d.emp?.pos,vol:.5,wet:.5});});
    on('bossHurt',d=>{A.duck(.3,.12,.25);if((d.dmg||0)>=24)A.play('slam-hurt',{vol:.6,rate:.8});});
    // holding a swing back: a tone that climbs with it, a hard tick when it cannot get any bigger
    on('hold',()=>{holding=true;holdT=0;holdFull=false;});on('release',stopHold);on('feint',stopHold);on('attackEnd',stopHold);
    on('pause',d=>{A.time.frequency.setTargetAtTime(d.on?520:20000,A.ctx.currentTime,.05);A.fadeBus('music',d.on?.45:1,.3);A.fadeBus('sfx',d.on?0:1,.2);A.fadeBus('voice',d.on?0:1,.2);});
  },
  opts(G){const o=G.save?.opts||{};if(!A?.ctx)return;const m=o.vol??o.master??1;for(const[k,v]of[['master',m],['music',(o.music??.7)/.7],['sfx',o.sfx??1],['voice',o.voice??1]])if(A.vols[k]!==v&&typeof v==='number'){A.vols[k]=v;const S=G.save;G.save=null;try{A.setVolume(k,v);}finally{G.save=S;}}},
  update(G,dt,raw){
    if(!A?.ctx)return;const live=G.state==='fight'&&!G.paused;
    A.update(G.camera,G.paused?1:raw>0?Math.min(1,dt/raw/(+G.q.speed||1)):1,raw);
    if((this._o=(this._o||0)-raw)<=0){this._o=.4;this.opts(G);const B=G.boss;if(B&&(live||G.state==='scene')){if(B.phase===2||hp(B)<.85)A.warm('p2');if((G.run?.index||0)>0||hp(B)<.9)A.warm('emp');}}
    const b=G.boss;
    // holding a swing back: a tone that climbs with the hold, and a hard tick when it cannot get any bigger
    if(holding){if(!live){stopHold();}else{holdT+=dt;const k=Math.min(1,holdT/1.2);if(!holdH)holdH=A.loop('hold-tone',{pos:()=>b.pos,vol:0,rate:.6,wet:.25});holdH.set({vol:.1+.42*k,rate:.6+.9*k*k});if(k>=1&&!holdFull){holdFull=true;A.play('hold-full',{pos:b.pos,vol:.7});}}}
    // close to death: your own pulse, and the room steps back
    const h=live?hp(b):1;if(h<.3){heart-=dt;if(heart<=0){heart=.62+h*1.3;A.play('heart',{vol:.55+(.3-h)*1.6,wet:0});}}
  }
};
