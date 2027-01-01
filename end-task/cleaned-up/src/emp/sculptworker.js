// carves one person on a background thread (S9), same code as on the main thread
import { sculpt } from './sculpt.js';
onmessage = e => { let r = null; const tr = new Set(); try { r = sculpt(e.data.P, e.data.look); for (const p of r.parts) for (const k in p) if (ArrayBuffer.isView(p[k])) tr.add(p[k].buffer); } catch (x) { r = { error: String(x && x.message || x) }; } postMessage(r, [...tr]); };
