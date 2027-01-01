// Kevin's own little world (s54): hat, umbrella, tray, balloons; the balloons he leaves under the ceiling; what he remembers of you.
import { mem, kevinVisuals } from '../employees/01_intern.js';
export default {
  id:'kevin', order:63,
  init(G){
    const sky=G.kevinSky=[];                                    // balloons without an intern
    const letGo=e=>{ const V=e&&e.rig&&e.rig.kevin; if(V&&V.balloons&&!V.balloons.free){ V.balloons.release(); sky.push(V.balloons); V.balloons=null; if(e.k) e.k.nBal=0; } };
    G.bus.on('empDead',d=>{ const e=d.emp; if(!e||!e.def||!e.def.kevin) return; letGo(e);
      if(!G.practice){ const m=mem(G); m.beaten++; G.saveNow&&G.saveNow(); } });
    const clear=()=>{ sky.forEach(b=>b.dispose()); sky.length=0; };
    G.bus.on('run',clear); G.bus.on('state',d=>{ if(d.to==='title') clear(); });
    G.bus.on('phase',()=>{ sky.forEach(b=>{ b.popAt=[]; b.list.forEach((x,i)=>b.popAt.push(1.2+i*.55+Math.random()*.3)); b.pt=0; }); });
    G.bus.on('empEnter',()=>{ this.last=G.emp; });
  },
  update(G,dt,raw){
    const e=G.emp, d=Math.min(.05,dt||0);
    if(this.last&&this.last!==e){ const V=this.last.rig&&this.last.rig.kevin; if(V&&V.balloons){ if(V.balloons.free===false&&this.last.hp>0){ V.balloons.dispose(); V.balloons=null; } } this.last=e; }
    if(e&&e.def&&e.def.kevin&&e.rig) kevinVisuals(G,e,d||raw*.0);
    for(const b of G.kevinSky){ b.update(Math.min(.05,raw),null); if(b.popAt){ b.pt+=dt; while(b.popAt.length&&b.pt>b.popAt[0]){ b.popAt.shift(); b.pop(); } } }
  }
};
