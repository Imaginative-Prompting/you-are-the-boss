// Builds and compiles everything the grab needs while the game loads, so that the first hug doesn't hitch (s31).
import { warm } from '../attacks/p1/embrace.js';
export default { id: 'embrace_warm', order: 90, init(G) { try { warm(G); } catch (e) { console.warn('[embrace_warm]', e.message); } } };
