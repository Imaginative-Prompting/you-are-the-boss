import { defenseCost } from '../ai/dodge.js'

// A recognized move lets a veteran evade with a cheaper, shorter step.
// Keep the hit explanation, HUD warning and audit on the same threshold.
export function evadeCost({ ai }) {
  return defenseCost(ai)
}

// Called on a confirmed employee hit before damage or hitstun alters their action.
// Only describe a visible commitment. An ordinary hit needs no extra caption.
export function punish(state) {
  const { enemy: e, boss, read } = state
  switch (e.action) {
    case 'heal':   return 'HEAL DENIED'
    // Before the first protected frame, the roll has yet to leave the
    // ground. Reserve the recovery caption and achievement for a catch.
    case 'roll':   return e.actionTime < .03 ? '' : 'ROLL CAUGHT'
    case 'stun':
    case 'dead':   return ''
  }
  if (e.parry) return 'GUARD BROKEN'
  // The call records its prediction at first contact. Credit a switch
  // once, leaving later pulses free to explain their own catches.
  if (read?.reversed && boss?.hitIndex === 1) return 'BAITED'
  // Contact can coincide with the very first frame of a swing or dash.
  // The player hasn't seen the windup yet, so show the damage by itself.
  if ((e.action === 'attack' || e.action === 'dash') && e.actionTime < .06) return ''
  if (e.action === 'dash') return 'INTERCEPTED'
  if (e.action === 'attack')
    return e.actionTime < e.windup ? 'COUNTER HIT' : 'OVERCOMMITTED'
  if (e.stamina < evadeCost(state)) return 'EXHAUSTED'
  return ''
}
