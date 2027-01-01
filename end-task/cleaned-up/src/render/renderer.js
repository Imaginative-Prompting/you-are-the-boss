// WebGL context, shadows, warm-up, quality, the live camera of the call. The picture itself: pipeline.js. (s15)
//   G.gfx.render(rawDt) every frame · G.gfx.kick('impact'|'flash'|'glitch'|'ink'|'hurt', amount, colorOrOpts, seconds)
//   G.gfx.prewarm(obj) compile an object that shows up later, so its first use doesn't hitch · G.gfx.captureEnv(pos) reflections from the real room
//   G.gfx.live = {camera, on, fps, rect, show, onFrame, texture}: second camera on the fight, finished picture in .texture
import * as THREE from 'three';
import { createPipeline } from './pipeline.js';
import { createShadowCache } from './shadowcache.js';
import { cheapLights } from './lights.js';

export function createGfx(canvas, G) {
  const q = G?.q || G?.query || Object.fromEntries(new URLSearchParams(location.search));
  cheapLights();                                                   // before the first shader is built
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;
  renderer.debug.checkShaderErrors = !!q.debug || !!navigator.webdriver;
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  // test browsers draw slowly: never let that decide the quality of the picture
  const test = !!navigator.webdriver;
  const saved = G?.save?.settings?.quality;
  // an integrated chip starts one step lower and climbs from there, instead of stuttering through the first fight
  let chip = ''; try { const gl = renderer.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info'); chip = String(gl.getParameter(ex ? ex.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch (e) { /* masked: fine */ }
  const start = /SwiftShader|llvmpipe|Software/i.test(chip) ? 'low' : /Intel|UHD|Iris|Radeon\(TM\) (Vega|Graphics)|Mali|Adreno/i.test(chip) && !/Arc/i.test(chip) ? 'medium' : 'high';
  const name = ['low', 'medium', 'high'].includes(q.q) ? q.q : ['low', 'medium', 'high'].includes(saved) ? saved : start;
  const pipe = createPipeline(renderer, { quality: name, adaptive: (!test || !!q.adapt) && !q.q });
  const shadows = q.oldshadows ? null : createShadowCache(renderer, G);
  // empty swarms (debris that isn't flying, attacks that aren't running) are asked for a full set of settings and then draw nothing: skip them
  const rbd = renderer.renderBufferDirect; renderer.renderBufferDirect = function (c, s, g, m, o, gr) { if (o.isInstancedMesh && o.count === 0) return; return rbd.call(this, c, s, g, m, o, gr); };
  // the sharpness this computer could keep up with last time is where it starts this time
  const SK = 'clean.endtask.sharpness'; let skT = 0; const first = pipe.adaptive ? (() => { try { return +localStorage.getItem(SK) || 1; } catch (e) { return 1; } })() : 1;
  pipe.onSharpness = (d) => { clearTimeout(skT); skT = setTimeout(() => { try { localStorage.setItem(SK, String(Math.min(1, d + .04))); } catch (e) { /* private window */ } }, 4000); };

  const fit = () => {
    const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight);
    // retina laptops: never draw more than about 2.3 million pixels
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.3e6 / (w * h)));
    const k = Math.max(dpr, Math.min(1, Math.sqrt(2.3e6 / (w * h))));
    pipe.setSize(Math.round(w * k), Math.round(h * k)); pipe.cssScale = k;
    if (G?.camera?.isPerspectiveCamera) { G.camera.aspect = w / h; G.camera.updateProjectionMatrix(); }
  };
  let fitT = 0; addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fit, 90); }); // while somebody drags the window edge the canvas is only stretched
  fit(); if (first < 1) pipe.sharpness(Math.max(.6, first)); pipe.precompile();

  let built = 0;
  const live = { camera: null, on: true, fps: 24, rect: null, radius: 6, show: null, onFrame: null, texture: pipe.feedTexture, _t: 0 };
  const gfx = {
    renderer, post: pipe, pipe, live, shadows, info: pipe.stats,
    get frozen() { return pipe.frozen; }, set frozen(v) { pipe.frozen = v; },
    render(dt) {
      if (!G.scene || !G.camera) return;
      // the call's camera first (it shares this frame's shadows), then the fight itself
      pipe.feedRect = live.rect ? { x: live.rect.x * pipe.cssScale, y: live.rect.y * pipe.cssScale, w: live.rect.w * pipe.cssScale, h: live.rect.h * pipe.cssScale, r: (live.rect.r ?? live.radius) * pipe.cssScale } : null;
      pipe.feedShow = live.show; pipe.busy = ((built += dt) < 45 && ((G.warmup?.pending || 0) > 2 || !!G.warm?.left)) || (G.state !== 'fight' && !!G.boot?.warm_detail && !G.boot.warm_detail.behind);   // while things are still being built, slow pictures say nothing about this computer
      pipe.render(G.scene, G.camera, dt);
      if (live.on && live.camera && !pipe.frozen) { live._t += dt; if (live._t >= 1 / live.fps) { live._t = live._t > .2 ? 0 : live._t - 1 / live.fps; if (pipe.renderFeed(G.scene, live.camera, true)) try { live.onFrame?.(live.texture, renderer); } catch (e) { live.onFrame = null; console.error('[live.onFrame]', e); } } }
      renderer.setRenderTarget(null);
    },
    kick(kind, amt = 1, c, d) { pipe.kick(kind, amt, c, d); },
    /** 'auto' = pick by graphics chip and follow the frame rate; 'high' | 'medium' | 'low' = stay there */
    setQuality(n) {
      const auto = !['low', 'medium', 'high'].includes(n), want = auto ? start : n;
      pipe.adaptive = auto && (!test || !!q.adapt); if (pipe.quality() !== want || !auto) pipe.setQuality(want);
      for (const l of shadowLights(G.scene)) fitShadow(l, pipe.Q());
    },
    /** compile now, show later */
    // (before the room and its lamps stand, shaders would be built for a room without light, thrown away, and built again later: those only get in line)
    async prewarm(...objs) { if (!G.ready && G.warmup?.add) { for (const o of objs) try { if (o?.isObject3D) G.warmup.add(o); } catch (e) { /* it will be built when it is seen */ } return; } const rt = renderer.getRenderTarget(); for (const o of objs) try { renderer.setRenderTarget(pipe.targets().main); const p = renderer.compileAsync(o, G.camera, G.scene); renderer.setRenderTarget(rt); await p; o.traverse((m) => { const a = m.material; if (a) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'alphaMap']) (Array.isArray(a) ? a : [a]).forEach((x) => x?.[k]?.isTexture && x[k].image && renderer.initTexture(x[k])); }); } catch (e) { renderer.setRenderTarget(rt); } },
    /** compile what can be seen now and wait for it briefly; everything else follows in small slices while the title is up */
    async warm(maxMs = 1500) {
      const now = [], later = [], t0 = performance.now();
      const walk = (o, vis) => { vis = vis && o.visible; if (o.isMesh || o.isPoints || o.isLine || o.isSprite) (vis ? now : later).push(o); for (const c of o.children) walk(c, vis); };
      walk(G.scene, true);
      const main = () => pipe.targets().main, seen = new Set();
      const comp = (o) => { const k = [].concat(o.material).map((m) => m?.uuid).join() + (o.isInstancedMesh ? 'i' : o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : ''); if (seen.has(k)) return false; seen.add(k); const rt = renderer.getRenderTarget(); try { renderer.setRenderTarget(main()); renderer.compile(o, G.camera, G.scene); } catch (e) { /* its owner will see it when it is drawn */ } renderer.setRenderTarget(rt); return true; };
      for (const o of now) comp(o);
      const ready = () => !renderer.info.programs || renderer.info.programs.every((p) => p.isReady());
      while (!ready() && performance.now() - t0 < maxMs) await new Promise((r) => setTimeout(r, 30));
      let i = 0; const slice = () => { let n = 0; while (i < later.length && n < 2) if (comp(later[i++])) n++; if (i < later.length) setTimeout(slice, G.state === 'fight' ? 160 : 50); };
      setTimeout(slice, 900);
      setTimeout(() => { if (G.scene.environment === gfx._stubEnv) gfx.captureEnv(new THREE.Vector3(0, 2.4, 0)); }, 1600);
    },
    /** photograph the room from a point and use it as reflections for everything (or return it for one material) */
    captureEnv(pos, { apply = true, size = 128, intensity } = {}) {
      try {
        if (!gfx._pm) { gfx._pm = new THREE.PMREMGenerator(renderer); }
        const cube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
        const cam = new THREE.CubeCamera(0.1, 200, cube); cam.position.copy(pos); G.scene.add(cam);
        const env = G.scene.environment; const auto = renderer.shadowMap.autoUpdate;
        cam.update(renderer, G.scene); renderer.shadowMap.autoUpdate = auto; G.scene.remove(cam);
        const rt = gfx._pm.fromCubemap(cube.texture); cube.dispose();
        if (apply) { G.scene.environment = rt.texture; if (intensity != null) G.scene.environmentIntensity = intensity; }
        renderer.setRenderTarget(null);
        return rt.texture;
      } catch (e) { console.warn('[captureEnv]', e); return null; }
    },
  };
  if (G) G.post = pipe;
  // an (almost) empty reflection from the first moment on: materials are compiled once with it, not a second time when the real one arrives
  try { if (G?.scene && !G.scene.environment) { const pm = new THREE.PMREMGenerator(renderer), st = new THREE.Scene(); st.background = new THREE.Color(0x10131c); G.scene.environment = gfx._stubEnv = pm.fromScene(st, 0, 0.1, 10, { size: 128 }).texture; } } catch (e) { console.warn('[stub env]', e); }
  // small parts (screws, keys, buttons) cast no shadow and stay out of the call's camera: half the draw calls, nobody can see it
  const DETAIL = 1; const sph = new THREE.Sphere();
  gfx.trim = () => {
    try { gfx.order?.(); } catch (e) { /* no room yet */ }
    // only furniture leaves the other cameras: nobody loses an eye or a tie pin in a close-up
    const room = new Set([G.room?.root, G.room?.office?.group, G.room?.group, ...(G.props || []).map((p) => p.obj)].filter(Boolean));
    const inRoom = (o) => { while (o) { if (room.has(o)) return true; o = o.parent; } return false; };
    G.scene.traverse((o) => {
      if (!o.isMesh || o.userData.trim === true || o.isInstancedMesh || o.isSkinnedMesh) return; o.userData.trim = true;
      const g = o.geometry; if (!g?.attributes?.position) return; if (!g.boundingSphere) g.computeBoundingSphere();
      sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); if (sph.radius < 0.11 && sph.radius > 0) { o.castShadow = false; if (o.layers.mask === 1 && inRoom(o)) o.layers.set(DETAIL); }
    });
  };
  // Near things first, walls and floor after them, the city and the sky last: whatever is hidden behind something isn't painted at all.
  // (three.js goes by material, and here that meant: the whole sky, then the whole city, then the walls on top of both.)
  const SEE = (m) => m && !m.transparent && m.depthTest !== false;
  gfx.order = () => {
    const put = (root, n) => root?.traverse?.((o) => { if (!o.isMesh || o.userData.ord) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!SEE(m)) return; o.userData.ord = 1; if (o.renderOrder > 0) return; o.renderOrder = m.depthWrite ? n : 90; });
    put(G.room?.office?.group, 40); put(G.room?.skyline?.group, 60); put(G.room?.osworld?.group, 40);
  };
  // the settings page
  let lastQ = ['low', 'medium', 'high'].includes(saved) ? saved : 'auto';
  G?.bus?.on?.('settings', (o) => { if (!o) return; pipe.flashK = o.flash ?? 1; const w = o.quality || 'auto'; if (!q.q && w !== lastQ) { lastQ = w; gfx.setQuality(w); } });
  let trimT = 0; const render0 = gfx.render; gfx.render = (dt) => { G.camera?.layers.enable(DETAIL); trimT -= dt; if (trimT <= 0 && G.scene && G.camera) { trimT = 1.5; try { gfx.trim(); } catch (e) { trimT = 1e9; } } render0(dt); };
  return gfx;
}
function shadowLights(s) { const a = []; s?.traverse((o) => { if (o.isLight && o.castShadow && o.shadow) a.push(o); }); return a; }
function fitShadow(l, Q) { if (l.isDirectionalLight && l.shadow.mapSize.x !== Q.shadow) { l.shadow.mapSize.set(Q.shadow, Q.shadow); l.shadow.map?.dispose(); l.shadow.map = null; } }
