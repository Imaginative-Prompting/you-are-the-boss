/**
 * src/core/plugin-loader.js
 * Fault-tolerant Native ESM dynamic plugin loader & registry isolator.
 * Checks src/manifest.json (in browser) before importing so missing WIP files NEVER cause 404s!
 * Pure ES module (Node 24 + Browser safe; zero top-level Three.js or DOM imports).
 */

export const P1_ATTACK_MANIFEST = [
  { id: 'p1_oven_pull', slot: 'SLAM_TAP', file: '../attacks/p1/attack-01-oven-pull.js' },
  { id: 'p1_chair_cleave', slot: 'STRIKE_HOLD', file: '../attacks/p1/attack-02-chair-cleave.js' },
  { id: 'p1_wafer_discus', slot: 'KEYNOTE_TAP', file: '../attacks/p1/attack-03-wafer-discus.js' },
  { id: 'p1_hockey_stick', slot: 'SLAM_HOLD', file: '../attacks/p1/attack-04-hockey-stick.js' },
  { id: 'p1_buy_more_barrage', slot: 'OVERCLOCK_TAP', file: '../attacks/p1/attack-05-buy-more-barrage.js' },
  { id: 'p1_pink_slip_grab', slot: 'EXEC_TAP', file: '../attacks/p1/attack-06-pink-slip-grab.js' },
  { id: 'p1_caster_drift', slot: 'EXEC_HOLD', file: '../attacks/p1/attack-07-caster-drift.js' },
  { id: 'p1_coolant_spill', slot: 'DEPLOY_TAP', file: '../attacks/p1/attack-08-coolant-spill.js' },
  { id: 'p1_flat_org_combo', slot: 'STRIKE_TAP', file: '../attacks/p1/attack-09-flat-org-combo.js' },
  { id: 'p1_laser_sweep', slot: 'KEYNOTE_HOLD', file: '../attacks/p1/attack-10-laser-sweep.js' },
  { id: 'p1_rack_drop', slot: 'DEPLOY_HOLD', file: '../attacks/p1/attack-11-rack-drop.js' },
  { id: 'p1_table_quake', slot: 'OVERCLOCK_HOLD', file: '../attacks/p1/attack-12-table-quake.js' },
];

export const P2_ATTACK_MANIFEST = [
  { id: 'p2_frame_gen_combo', slot: 'STRIKE_TAP', file: '../attacks/p2/attack-01-frame-gen-combo.js' },
  { id: 'p2_prism_cataclysm', slot: 'KEYNOTE_HOLD', file: '../attacks/p2/attack-02-prism-cataclysm.js' },
  { id: 'p2_fan_maelstrom', slot: 'STRIKE_HOLD', file: '../attacks/p2/attack-03-fan-maelstrom.js' },
  { id: 'p2_wafer_judgment', slot: 'SLAM_TAP', file: '../attacks/p2/attack-04-wafer-judgment.js' },
  { id: 'p2_matrix_meteor', slot: 'OVERCLOCK_TAP', file: '../attacks/p2/attack-05-matrix-meteor.js' },
  { id: 'p2_reorg_grab', slot: 'EXEC_TAP', file: '../attacks/p2/attack-06-reorg-grab.js' },
  { id: 'p2_monolith_prison', slot: 'DEPLOY_TAP', file: '../attacks/p2/attack-07-monolith-prison.js' },
  { id: 'p2_prism_halos', slot: 'KEYNOTE_TAP', file: '../attacks/p2/attack-08-prism-halos.js' },
  { id: 'p2_thermal_floor', slot: 'SLAM_HOLD', file: '../attacks/p2/attack-09-thermal-floor.js' },
  { id: 'p2_bandwidth_blink', slot: 'EXEC_HOLD', file: '../attacks/p2/attack-10-bandwidth-blink.js' },
  { id: 'p2_stock_skybeam', slot: 'DEPLOY_HOLD', file: '../attacks/p2/attack-11-stock-skybeam.js' },
  { id: 'p2_sovereign_supernova', slot: 'OVERCLOCK_HOLD', file: '../attacks/p2/attack-12-sovereign-supernova.js' },
];

export const EMPLOYEE_MANIFEST = [
  { index: 1, id: 'emp_01_devon', file: '../employees/roster/emp-01-devon.js' },
  { index: 2, id: 'emp_02_chloe', file: '../employees/roster/emp-02-chloe.js' },
  { index: 3, id: 'emp_03_marcus', file: '../employees/roster/emp-03-marcus.js' },
  { index: 4, id: 'emp_04_priya', file: '../employees/roster/emp-04-priya.js' },
  { index: 5, id: 'emp_05_toby', file: '../employees/roster/emp-05-toby.js' },
  { index: 6, id: 'emp_06_elena', file: '../employees/roster/emp-06-elena.js' },
  { index: 7, id: 'emp_07_darius', file: '../employees/roster/emp-07-darius.js' },
  { index: 8, id: 'emp_08_sora', file: '../employees/roster/emp-08-sora.js' },
  { index: 9, id: 'emp_09_gideon', file: '../employees/roster/emp-09-gideon.js' },
  { index: 10, id: 'emp_10_maren', file: '../employees/roster/emp-10-maren.js' },
  { index: 11, id: 'emp_11_auditor', secret: true, file: '../employees/roster/emp-11-auditor.js' },
  { index: 12, id: 'emp_12_hank', secret: true, file: '../employees/roster/emp-12-hank.js' },
  { index: 13, id: 'emp_13_kyle', secret: true, file: '../employees/roster/emp-13-kyle.js' },
];

export const ARENA_ZONE_MANIFEST = [
  { id: 'zone_01_exec_desk', file: '../arena/zones/zone-01-exec-desk.js' },
  { id: 'zone_02_kitchen_oven', file: '../arena/zones/zone-02-kitchen-oven.js' },
  { id: 'zone_03_elevator_atrium', file: '../arena/zones/zone-03-elevator-atrium.js' },
  { id: 'zone_04_boardroom_stage', file: '../arena/zones/zone-04-boardroom-stage.js' },
  { id: 'zone_05_ceiling_gantry', file: '../arena/zones/zone-05-ceiling-gantry.js' },
  { id: 'zone_06_skyline_vista', file: '../arena/zones/zone-06-skyline-vista.js' },
  { id: 'zone_07_destruction_state', file: '../arena/zones/zone-07-destruction-state.js' },
];

/** Normalize hyphen/underscore canonical IDs defensively (per @100 catch). */
export function normalizeCanonicalId(id) {
  return String(id || '').trim().toLowerCase().replace(/-/g, '_');
}

/** @type {Set<string> | null} */
let _manifestFileSet = null;

/**
 * Load src/manifest.json in the browser so we ONLY import modules that exist on disk (0 404s!).
 * In Node.js, returns null (Node checks files directly / imports cleanly).
 */
export async function loadAvailableFileSet(forceRefresh = false) {
  if (_manifestFileSet && !forceRefresh) return _manifestFileSet;
  if (typeof fetch !== 'function' || typeof window === 'undefined') return null;
  try {
    const url = new URL('../manifest.json', import.meta.url);
    const resp = await fetch(url);
    if (!resp.ok) return null;
    const data = await resp.json();
    if (Array.isArray(data?.files)) {
      _manifestFileSet = new Set(data.files);
      return _manifestFileSet;
    }
  } catch {
    // Manifest optional; fall through cleanly
  }
  return null;
}

/** Convert '../attacks/p1/foo.js' -> 'attacks/p1/foo.js' relative to src/ */
function toSrcRel(relPath) {
  return relPath.replace(/^\.\.\//, '').replace(/^\.\//, 'core/');
}

/**
 * Safely import an ES module relative to src/core/plugin-loader.js.
 * Returns { ok, mod, error, missing } without throwing or triggering 404s when manifest is present.
 */
export async function safeImport(relPath, label = relPath, availableFiles = _manifestFileSet) {
  if (availableFiles && !availableFiles.has(toSrcRel(relPath))) {
    return { ok: false, mod: null, error: null, missing: true };
  }
  try {
    const mod = await import(relPath);
    globalThis.__bootTick?.(); // moves the loading bar
    return { ok: true, mod, error: null, missing: false };
  } catch (err) {
    const msg = err?.message || String(err);
    const missing =
      msg.includes('Failed to fetch') ||
      msg.includes('ERR_MODULE_NOT_FOUND') ||
      msg.includes('Cannot find module') ||
      msg.includes('404');
    return { ok: false, mod: null, error: `[${label}] ${msg}`, missing };
  }
}

function extractExport(mod, preferredKeys = []) {
  if (!mod) return null;
  if (mod.default && (typeof mod.default === 'object' || typeof mod.default === 'function')) {
    return mod.default;
  }
  for (const key of preferredKeys) {
    if (mod[key]) return mod[key];
  }
  for (const key of Object.keys(mod)) {
    const v = mod[key];
    if (v && (typeof v === 'object' || typeof v === 'function')) return v;
  }
  return null;
}

export async function loadManifestGroup(manifest, preferredKeys = [], availableFiles = _manifestFileSet) {
  const loaded = [];
  const byId = new Map();
  const missing = [];
  const errors = [];

  const results = await Promise.all(
    manifest.map(async (entry) => ({
      entry,
      res: await safeImport(entry.file, entry.id, availableFiles),
    }))
  );

  for (const { entry, res } of results) {
    if (!res.ok) {
      if (res.missing) {
        missing.push(entry.id);
      } else if (res.error) {
        errors.push(res.error);
      }
      continue;
    }
    const def = extractExport(res.mod, preferredKeys);
    if (!def) {
      errors.push(`[${entry.id}] Module loaded but exported no valid definition`);
      continue;
    }
    const id = normalizeCanonicalId(def.id || entry.id);
    loaded.push({ entry, id, def, mod: res.mod });
    byId.set(id, def);
  }

  return { loaded, byId, missing, errors };
}

export function safeCall(fn, args, errorBucket, label) {
  if (typeof fn !== 'function') return undefined;
  try {
    return fn(...args);
  } catch (err) {
    const msg = `[${label}] ${err?.message || String(err)}`;
    if (errorBucket && !errorBucket.includes(msg)) {
      errorBucket.push(msg);
      if (errorBucket.length > 50) errorBucket.shift();
      console.error(msg, err);
    }
    return undefined;
  }
}

export async function loadAllSimPlugins() {
  const avail = await loadAvailableFileSet();
  const [p1Reg, p2Reg, p1Direct, p2Direct, empDirect] = await Promise.all([
    safeImport('../attacks/p1/registry.js', 'p1_registry', avail),
    safeImport('../attacks/p2/registry.js', 'p2_registry', avail),
    loadManifestGroup(P1_ATTACK_MANIFEST, ['attack', 'default', 'ATTACK', 'definition'], avail),
    loadManifestGroup(P2_ATTACK_MANIFEST, ['attack', 'default', 'ATTACK', 'definition'], avail),
    loadManifestGroup(EMPLOYEE_MANIFEST, ['employeeDef', 'employee', 'default', 'EMPLOYEE', 'definition'], avail),
  ]);

  const errors = [...p1Direct.errors, ...p2Direct.errors, ...empDirect.errors];
  if (!p1Reg.ok && !p1Reg.missing && p1Reg.error) errors.push(p1Reg.error);
  if (!p2Reg.ok && !p2Reg.missing && p2Reg.error) errors.push(p2Reg.error);

  return {
    p1Registry: p1Reg.ok ? p1Reg.mod : null,
    p2Registry: p2Reg.ok ? p2Reg.mod : null,
    p1Attacks: p1Direct.loaded,
    p2Attacks: p2Direct.loaded,
    employees: empDirect.loaded,
    missing: { p1: p1Direct.missing, p2: p2Direct.missing, employees: empDirect.missing },
    errors,
  };
}

export async function loadBrowserSubsystems() {
  const avail = await loadAvailableFileSet();
  const specs = [
    ['gameEngine', '../sim/game-engine.js'],
    ['contracts', '../contracts/index.js'],
    ['physics', '../core/physics.js'],
    ['renderer', '../core/renderer.js'],
    ['rendererAlt', '../render/renderer.js'],
    ['camera', '../core/camera.js'],
    ['input', '../core/input.js'],
    ['vfx', '../render/vfx.js'],
    ['progression', '../core/progression.js'],
    ['runtimeGuard', '../core/runtime-guard.js'],
    ['photoMode', '../core/photo-mode.js'],
    ['instantReplay', '../render/instant-replay.js'],
    ['inputTrainer', '../core/input-trainer.js'],
    ['secretInputs', '../core/secret-inputs.js'],
    ['bossController', '../boss/boss-controller.js'],
    ['bossModelP1', '../boss/model-p1.js'],
    ['chairModel', '../boss/chair-model.js'],
    ['bossModelP2', '../boss/model-p2.js'],
    ['bossAnim', '../boss/boss-anim.js'],
    ['bossHud', '../boss/boss-hud.js'],
    ['aiBrain', '../employees/ai-brain.js'],
    ['worklinkLearning', '../employees/worklink-learning.js'],
    ['employeeRoster', '../employees/roster/index.js'],
    ['employeeRig', '../employees/visual-rig.js'],
    ['kyleSpectacle', '../employees/kyle-spectacle-vfx.js'],
    ['composureEngine', '../employees/composure-engine.js'],
    ['severanceCard', '../ui/severance-card.js'],
    ['arenaLayout', '../arena/arena-layout.js'],
    ['arenaManager', '../arena/arena-manager.js'],
    ['arenaMaterials', '../arena/materials.js'],
    ['jumbotronWall', '../render/jumbotron-wall.js'],
    ['planarReflection', '../render/planar-reflection.js'],
    ['debrisRenderer', '../render/debris-renderer.js'],
    ['employeeDeployablesVfx', '../render/employee-deployables-vfx.js'],
    ['severanceRelics', '../systems/severance-relics.js'],
    ['severanceRelicsVfx', '../render/severance-relics-vfx.js'],
    ['worklinkUiHub', '../ui/worklink-ui-hub.js'],
    ['meetingShell', '../ui/meeting-shell.js'],
    ['meetingTiles', '../ui/meeting-tiles.js'],
    ['meetingChat', '../ui/meeting-chat.js'],
    ['dialogue', '../data/dialogue.js'],
    ['menus', '../ui/menus.js'],
    ['overlays', '../ui/overlays.js'],
    ['inworldGraphics', '../ui/inworld-graphics.js'],
    ['cinematicsIndex', '../cinematics/index.js'],
    ['cinematics', '../cinematics/sequencer.js'],
    ['audio', '../audio/audio-manager.js'],
    ['extrasHub', '../systems/extras-hub.js'],
    ['complianceDirector', '../systems/compliance-audit-director.js'],
    ['complianceOverlay', '../ui/compliance-overlay.js'],
  ];

  const modules = {};
  const errors = [];
  const missing = [];

  const results = await Promise.all(
    specs.map(async ([key, path]) => ({ key, res: await safeImport(path, key, avail) }))
  );

  for (const { key, res } of results) {
    if (res.ok) {
      modules[key] = res.mod;
    } else if (res.missing) {
      missing.push(key);
    } else if (res.error) {
      errors.push(res.error);
    }
  }

  return { modules, missing, errors };
}
