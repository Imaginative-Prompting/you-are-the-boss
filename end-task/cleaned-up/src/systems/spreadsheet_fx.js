// PIVOT TABLE (s25): the floor, the hole and the bars live longer than the attack that made them
import { ready, tick } from '../attacks/p1/spreadsheet.js';
export default { id: 'spreadsheet_fx', order: 60, init(G) { ready(G); }, update(G, dt) { tick(G, dt); } };
