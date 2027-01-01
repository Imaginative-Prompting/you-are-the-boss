// These short labels are shared by the control guide, combat HUD and remap panel.
// Validate persisted preferences before exposing them to either input or UI.
const preference = 'clean.halcyon.final-notice.bindings.v1';
const defaultKeys = ['J','K','Q','E'];
const defaultPad = ['RB','RT','X','Y'];
const standard = ['A','B','X','Y','LB','RB','LT','RT'];

export const keys = [...defaultKeys];
export const pad = [...defaultPad];
export const attacks = Object.create(null);
export const padAttacks = [];

function valid(controller, label) {
  return typeof label === 'string' && (controller
    ? standard.indexOf(label) >= 2
    : /^[A-Z0-9]$/.test(label) && !'WASDMP'.includes(label));
}
function restore(controller, saved) {
  if (!Array.isArray(saved) || saved.length !== 4 || new Set(saved).size !== 4) return;
  if (!saved.every(label => valid(controller, label))) return;
  (controller ? pad : keys).splice(0, 4, ...saved);
}
function refresh() {
  for (const code in attacks) delete attacks[code];
  attacks.Mouse0 = 0;
  attacks.Mouse2 = 1;
  for (let i = 0; i < 4; i++) {
    const prefix = /[0-9]/.test(keys[i]) ? 'Digit' : 'Key';
    attacks[prefix + keys[i]] = i;
    padAttacks[i] = standard.indexOf(pad[i]);
  }
}
function save() {
  refresh();
  try { localStorage.setItem(preference, JSON.stringify({keys,pad})); } catch {}
}

try {
  const saved = JSON.parse(localStorage.getItem(preference));
  restore(false, saved?.keys);
  restore(true, saved?.pad);
} catch {}
refresh();

// A duplicate means swap, so rebinding never leaves another action inaccessible.
export function rebind(controller, index, code) {
  const label = controller ? standard[code] : /^(?:Key[A-Z]|Digit[0-9])$/.test(code) ? code.at(-1) : '';
  if (!valid(controller, label) || !Number.isInteger(index) || index < 0 || index > 3) return false;
  const labels = controller ? pad : keys;
  const duplicate = labels.indexOf(label);
  if (duplicate >= 0) labels[duplicate] = labels[index];
  labels[index] = label;
  save();
  return true;
}
export function restoreBindings(controller) {
  restore(controller, controller ? defaultPad : defaultKeys);
  save();
}
