// Half health, every time after the first.
import { short, finalState } from '../cine/transform_core.js';
export default { id: 'transform_short', max: 12, canSkip: true, *run(G, S) { yield* short(G, S); }, skip(G) { finalState(G); } };
