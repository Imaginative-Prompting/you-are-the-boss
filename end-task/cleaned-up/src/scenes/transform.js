// Half health, the first time: the whole scene (src/cine/transform_core.js).
import { full, short, finalState } from '../cine/transform_core.js';
export default { id: 'transform', max: 40, canSkip: G => !!(G.save && G.save.seen && G.save.seen.transform), *run(G, S) { yield* full(G, S); }, skip(G) { finalState(G); } };
