// The meeting: giant wall screen in the office + the small floating call window while nobody sees the wall + G.meeting (s74)
import * as THREE from 'three';
import { createState } from '../meeting/state.js';
import { layout, drawWindow, avatar, makeCrack } from '../meeting/ui.js';
import { fontReady } from '../meeting/font.js';

const W = 1200, H = 546, SC = 1.7, HEAD = 70, WM = 17.6, HM = 8, CY = 4.6, Z = -13.75, PW = HM * 412 / 1080;
let M, wall, ctx, cv, tex, L, seenV = -1, nextDraw = 0, tiles = null, chat = null, tileMesh = null, stageMesh = null, uiMesh, panelMesh, sec = -1, mods = {}, glow, mini = null, win = null;
const soft = async (p) => { try { return await import(p); } catch (e) { console.warn('[meeting] ' + p + ': ' + e.message); return null; } };
const toWall = (b, z) => { const s = WM / W; return { x: (b.x + b.w / 2) * s - WM / 2, y: HM / 2 - (b.y + b.h / 2) * s, w: b.w * s, h: b.h * s, z }; };

function relayout() {
  const n = M.people.length; L = layout(W, H, n, { mode: M.view === 'gallery' ? 'grid' : 'side', head: HEAD });
  stageMesh.visible = !!L.stage; if (L.stage) { const s = toWall(L.stage, .02); stageMesh.position.set(s.x, s.y, s.z); stageMesh.scale.set(s.w, s.h, 1); }
  // all webcams = one mesh, one draw call
  const g = tileMesh.geometry, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), idx = new Uint16Array(n * 6);
  for (let i = 0; i < n; i++) {
    const b = toWall(L.tiles[i], 0), x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2; pos.set([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0], i * 12);
    const u = tiles?.uv?.(M.people[i].id); let u0 = 0, v0 = 0, u1 = .001, v1 = .001; if (u) { u0 = u.u0 ?? u.x; v0 = u.v0 ?? u.y; u1 = u.u1 ?? u.x + u.w; v1 = u.v1 ?? u.y + u.h; const a = (b.w / b.h) / (16 / 9); if (a < 1) { const m = (u0 + u1) / 2, h = (u1 - u0) / 2 * a; u0 = m - h; u1 = m + h; } else { const m = (v0 + v1) / 2, h = (v1 - v0) / 2 / a; v0 = m - h; v1 = m + h; } }
    uv.set([u0, v0, u1, v0, u1, v1, u0, v1], i * 8); idx.set([0, 1, 2, 0, 2, 3].map(k => k + i * 4), i * 6);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
}
function build(G) {
  cv = document.createElement('canvas'); cv.width = Math.round(W * SC); cv.height = Math.round(H * SC); ctx = cv.getContext('2d'); ctx.setTransform(SC, 0, 0, SC, 0, 0);
  tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  wall = new THREE.Group(); wall.name = 'meetingWall'; wall.position.set(-PW / 2, CY, Z);
  const basic = o => new THREE.MeshBasicMaterial({ toneMapped: false, fog: false, ...o });
  const plane = new THREE.PlaneGeometry(1, 1);
  // housing: thin black glass slab with a bevelled steel lip
  const T = WM + PW + .05, slab = new THREE.Mesh(new THREE.BoxGeometry(T + .5, HM + .5, .22), new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: .22, metalness: .7 })); slab.position.set(PW / 2, 0, -.16); wall.add(slab);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(T + .62, HM + .62, .1), new THREE.MeshStandardMaterial({ color: 0x8a8f98, roughness: .3, metalness: 1 })); lip.position.set(PW / 2, 0, -.24); wall.add(lip);
  stageMesh = new THREE.Mesh(plane, basic({ color: 0x223044 })); stageMesh.name = 'meetingStage'; wall.add(stageMesh);
  tileMesh = new THREE.Mesh(new THREE.BufferGeometry(), basic({ color: 0x333333 })); tileMesh.position.z = .02; wall.add(tileMesh);
  uiMesh = new THREE.Mesh(plane, basic({ map: tex, transparent: true, depthWrite: false })); uiMesh.scale.set(WM, HM, 1); uiMesh.position.z = .05; uiMesh.renderOrder = 2; wall.add(uiMesh);
  panelMesh = new THREE.Mesh(plane, basic({ color: 0x1f1f1f })); panelMesh.scale.set(PW, HM, 1); panelMesh.position.set(WM / 2 + PW / 2 + .02, 0, .04); wall.add(panelMesh);
  G.scene.add(wall); relayout();
}
const label = G => M.presenter !== 'boss' && M.person(M.presenter) ? M.person(M.presenter).name + ' (Organizer)' : G.livecam?.label || (G.boss?.phase === 2 ? 'Office · Cam 3' : 'CEO office · Cam 1');
function redraw(G) {
  const n = M.people.length; if (!L || L.tiles.length !== n) relayout();
  M.phase2 = G.boss?.phase === 2; drawWindow(ctx, L, M, { stageLabel: label(G), noVideo: !tileMesh.material.map }); tex.needsUpdate = true;
}
const v = new THREE.Vector3(), fr = new THREE.Frustum(), mat = new THREE.Matrix4(), box = new THREE.Box3();
export default {
  id: 'meeting', order: 40,
  async init(G) {
    M = G.meeting = createState(G); M.light = { color: new THREE.Color(.55, .62, .9), intensity: 1 };
    build(G); M.wall = wall; M.relayout = relayout; M.view = 'speaker'; M.setView = v => { if (v === 'side') v = 'speaker'; if (M.view !== v) { M.view = v; relayout(); seenV = -1; nextDraw = 0; } };
    // world position + size of one person's tile (or 'stage') on the wall: for close-ups
    M.tileRect = id => { const i = id === 'stage' ? -1 : M.people.findIndex(p => p.id === id), b = i < 0 ? L.stage : L.tiles[i]; if (!b) return null; const r = toWall(b, 0); return { pos: new THREE.Vector3(r.x - PW / 2, r.y + CY, Z + .05), w: r.w, h: r.h, normal: new THREE.Vector3(0, 0, 1) }; };
    M.tileWorld = id => { const r = M.tileRect(id); return r && { x: r.pos.x, y: r.pos.y, z: r.pos.z, w: r.w, h: r.h }; };
    M.drawFace = (c, def, x, y, w, h) => { const ph = tiles?.photo?.(def.id); if (ph) c.drawImage(ph, x, y, w, h); else avatar(c, M.person(def.id) || { color: '#4f6bed', initials: '?' }, x + w / 2, y + h / 2, w * .4); };
    M.photo = id => tiles?.photo?.(id) || null; M.all = (kind) => tiles?.react?.('all', kind);
    M.slot = name => ({ mesh: panelMesh, w: 412, h: 1080, name });
    const [t, c, e, w, mi] = await Promise.all([soft('../meeting/tiles.js'), soft('../meeting/chat.js'), soft('../meeting/endscreens.js'), null, soft('../meeting/mini.js')]);
    const run = (n, f) => { try { return f(); } catch (err) { console.error('[meeting] ' + n, err); return null; } };
    run('tiles', () => { if (t?.tiles) { tiles = t.tiles; tiles.init?.(G, M); } else if (t?.createTiles) tiles = t.createTiles(G, M); });
    run('chat', () => { if (c?.createChat) chat = c.createChat(G, M); });
    run('window', () => { if (w?.createWindow) win = M.window = w.createWindow(G, M, { tiles, chat: () => chat }); });
    run('end', () => { if (e?.createEnd) mods.end = e.createEnd(G, M); });
    run('mini', () => { if (mi?.createMini) mini = M.mini = mi.createMini(G, M, { tiles }); });
    M.tiles = tiles; M.chatPanel = chat; M.on('people', d => { if (d?.reset) { seenV = -1; relayout(); } });
    // the title counts the attempts, and with one person left a group call is a 1:1
    const title = () => { const r = M.people.filter(p => p.id !== 'boss' && p.status !== 'left'); M.title = r.length === 1 && M.people.length > 2 ? '1:1 (Will / ' + r[0].name.replace(/^(?!The )(\S+).*$/, '$1') + ')' : (e?.meetingTitle?.(G.save?.runs || 1) || 'Quick Update'); };
    G.bus.on('run', () => { M.cracks = []; title(); }); M.on('people', title); title();
    // big blows near the wall crack the screen, and it stays cracked for the whole run
    M.cracks = []; M.glitch = 0; M.hitWall = (x, y = 1.6 + Math.random() * 3.4, r = 95) => { const px = (x + PW / 2 + WM / 2) / WM * W, py = (CY + HM / 2 - y) / HM * H; if (px < 20 || px > W - 20) return; if (M.cracks.length > 5) M.cracks.shift(); M.cracks.push(makeCrack(px, py, r)); M.glitch = .5; nextDraw = 0; M.version++; G.sfx?.('glass-crack', { pos: new THREE.Vector3(x, y, Z), vol: .8 }); };
    let lastCrack = -9; G.bus.on('impact', d => { if (!(d.dmg >= 20) || G.rt - lastCrack < 3) return; if (d.z - (d.r || 1) < -12 && d.z > -14.5 && Math.abs(d.x) < 10) { lastCrack = G.rt; M.hitWall(d.x, undefined, 70 + Math.min(60, d.dmg)); } });
    // who's next: in the lift as soon as the one in front of you is half done
    G.bus.on('hit', d => { const em = d.emp; if (!em || G.practice || em.hp > (em.maxHp || em.def?.hp || 100) * .5) return; const nx = G.run?.list?.[(G.run.index || 0) + 1]; const p = nx && M.person(nx.id); if (p && p.status === 'in') M.lobby(nx.id); });
    // the oldest joke of every call: he starts muted
    G.bus.on('intro', d => { const b = M.person('boss'); if (!b) return; if (d.beat === 'mute') b.muted = true; else if (d.beat === 'hear' || d.beat === 'good') b.muted = false; M.version++; nextDraw = 0; });
    G.bus.on('bossStatus', d => { const b = M.person('boss'); if (b) { b.presence = d.status === 'away' ? 'away' : ''; M.version++; nextDraw = 0; } });
    G.bus.on('sceneEnd', d => { if (d.id === 'intro') { const b = M.person('boss'); if (b) b.muted = false; M.setView('speaker'); } });
    fontReady.then(() => { M.version++; });
  },
  update(G, dt, raw) {
    if (!M) return; M.tick();
    if (tiles?.update) tiles.update(G, dt, raw); if (chat?.update) chat.update(raw, G); mods.end?.update?.(G, dt, raw);
    if (tiles?.texture && tileMesh.material.map !== tiles.texture) { tileMesh.material.map = tiles.texture; tileMesh.material.color.set(0xffffff); tileMesh.material.needsUpdate = true; relayout(); M.version++; }
    const lt = G.livecam?.texture || G.gfx?.live?.texture; if (G.livecam?.material && stageMesh.material !== G.livecam.material) { stageMesh.material = G.livecam.material; G.livecam.screens?.push(stageMesh); } else if (!G.livecam?.material && lt && stageMesh.material.map !== lt) { stageMesh.material.map = lt; stageMesh.material.color.set(0xffffff); stageMesh.material.needsUpdate = true; }
    const LP = G.learn?.panel; if (LP?.canvas && !LP.texture) { LP.texture = new THREE.CanvasTexture(LP.canvas); LP.texture.colorSpace = THREE.SRGBColorSpace; LP.texture.anisotropy = 8; } if (M.panel === 'notes' && LP) { if (LP.dirty || M._pn !== 1) { LP.update?.(G, raw); LP.texture.needsUpdate = true; LP.dirty = false; } M._pn = 1; } else M._pn = 0;
    const ct = (M.panel === 'notes' && LP?.texture) || (chat || G.chat)?.texture; if (ct && panelMesh.material.map !== ct) { panelMesh.material.map = ct; panelMesh.material.color.set(0xffffff); panelMesh.material.needsUpdate = true; }
    // the drawn part: only when something changed, never more than 5 times a second, once a second for the clock
    const s = Math.floor(G.rt); if (s !== sec) { sec = s; M.version++; }
    if (M._lab !== label(G)) { M._lab = label(G); M.version++; }
    if (M.version !== seenV && G.rt >= nextDraw && (M.wallVisible !== false || G.rt > nextDraw + (M.wallSeen > 0 || G.state !== 'fight' ? 1 : 6))) { seenV = M.version; nextDraw = G.rt + .2; redraw(G); }
    win?.update?.(G, dt, raw);
  },
  late(G, dt, raw) {
    if (!M) return; // can anybody see the wall? (the small window comes in when not)
    mat.multiplyMatrices(G.camera.projectionMatrix, G.camera.matrixWorldInverse); fr.setFromProjectionMatrix(mat); v.set(0, CY, Z); let n = 0; for (const x of [-7, -3.5, 0, 3.5, 7]) { v.set(x, CY, Z); if (fr.containsPoint(v)) n++; } M.wallVisible = n >= 3; M.wallSeen = n / 5; wall.visible = !M.wallHidden;
    if (M.glitch > 0) { M.glitch -= raw; const k = Math.max(0, M.glitch) * 2; uiMesh.position.x = (Math.random() - .5) * .22 * k; tileMesh.position.x = (Math.random() - .5) * .3 * k; if (M.glitch <= 0) { uiMesh.position.x = 0; tileMesh.position.x = 0; } }
    mini?.update?.(G, dt, raw);
  },
};
