// keeps the last phase-2 attack you really used on the clipboard, for PASTE (s49)
import { hook } from '../attacks/p2/paste.js';
export default { id: 'clipboard', order: 6, init(G) { hook(G); } };
