// plugs the meeting chat (panel, typing, polls, clips), the flying reactions and the live captions into the game (s77)
import { createChat } from '../meeting/chat.js';
let parts = [];
export default {
  id: 'chat', order: 38,
  async init(G) {
    createChat(G, G.meeting || null);
    for (const [f, n] of [['reactions3d.js', 'createReactions3D'], ['captions.js', 'createCaptions'], ['chatbrain.js', 'createChatBrain']]) {
      try { const m = await import('../meeting/' + f); const p = m[n](G); if (p) parts.push(p); } catch (e) { console.warn('[chat] ' + f, e.message); }
    }
  },
  update(G, dt, raw) { if (G.meeting && !G.chat.M) { G.chat.M = G.meeting; G.chat.hook(G.meeting); } if (!G.meeting?.chatPanel) G.chat.update(raw ?? dt); for (const p of parts) p.update?.(raw ?? dt, dt); },
};
