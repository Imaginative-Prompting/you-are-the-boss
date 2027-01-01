import { resetCombat, stepCombat, transformCombat } from './sim.js';
import { createInput } from './input.js';

export function init(ctx) {
  const s=ctx.state;
  const input=createInput(ctx);
  const relay=(type,data)=>ctx.emit(type,data);
  function duel() { resetCombat(s,relay); }
  function phase() { transformCombat(s,relay); }
  duel();
  const offDuel=ctx.on('duel',duel);
  const offPhase=ctx.on('phase',phase);
  function update(dt) {
    s.input=input.read(dt);
    if(s.mode==='victory' || s.mode==='defeat') {
      // The lethal frame hangs, then the attack finishes in slow motion
      // while the camera travels around the defeated combatant.
      const a=s.mode==='victory' ? s.boss : s.enemy;
      const elapsed=Math.min(s.modeTime,1.4)-Math.max(.14,s.modeTime-dt);
      if(a.action==='attack' && elapsed>0) {
        a.actionTime=Math.min(a.actionTime+.4*elapsed,a.actionDuration);
      }
      if(a.action==='attack' && (a.actionTime>=a.actionDuration || s.modeTime>=1.4)) {
        a.action='idle';
        a.actionTime=a.actionDuration=0;
        a.move=a.strike=null;
      }
      return;
    }
    if(s.mode!=='fight') return;
    const result=stepCombat(s,dt,s.input,relay);
    if(result) ctx.action(result);
  }
  function dispose() {
    offDuel?.();
    offPhase?.();
    input.dispose();
  }
  return {input,update,dispose};
}
