/**
 * Prism Penthouse Arena & Destructible Prop Contract.
 * PURE JS — ZERO Three.js, ZERO DOM imports!
 *
 * Pure simulation tracks prop collider circles/boxes, HP, destruction state, and interactive hazards
 * (like smashing the Kitchen GPU Oven for a thermal burst!).
 * Rendering zones (src/arena/zones/zone-XX-*.js) register their visual builders + prop descriptors.
 */

/**
 * @typedef {Object} DestructiblePropSpec
 * @property {string} id - unique e.g. 'desk_monitor_left', 'oven_core'
 * @property {string} zoneId - e.g. 'zone-01-exec-desk'
 * @property {string} kind - 'monitor' | 'chair' | 'desk' | 'glass_case' | 'oven' | 'server_rack' | 'table' | 'pillar' | 'poster'
 * @property {number} x
 * @property {number} y
 * @property {number} z
 * @property {number} radius - collision radius (meters)
 * @property {number} [height]
 * @property {number} maxHp
 * @property {boolean} [blocksMovement] - false for small clutter, true for solid furniture until smashed
 * @property {string} [interactiveEffect] - 'gpu_oven_thermal_burst' | 'coolant_leak' | 'jacket_scatter' | 'glass_shatter' | null
 */

/**
 * @typedef {Object} ArenaZoneDescriptor
 * @property {string} id - e.g. 'zone-01-exec-desk'
 * @property {string} name
 * @property {DestructiblePropSpec[]} props - pure sim prop definitions
 * @property {(ctx: {scene: any, materials: any, bus: any}) => {
 *   group: any,
 *   update?: (dt: number, simState: any) => void,
 *   onPropDamaged?: (ev: any) => void,
 *   onPropDestroyed?: (ev: any) => void,
 *   onPhase2?: (active: boolean) => void,
 *   onEmployeeDefeated?: (count: number, total: number) => void,
 *   reset?: () => void
 * }} [buildVisuals]
 */

/**
 * Default baseline destructible props for headless simulation even when Three.js arena zones aren't loaded.
 * @returns {DestructiblePropSpec[]}
 */
export function createDefaultArenaProps() {
  return [
    { id: 'exec_desk_center', zoneId: 'zone-01-exec-desk', kind: 'desk', x: 0, y: 0, z: -13.5, radius: 2.2, height: 1.1, maxHp: 220, blocksMovement: true, interactiveEffect: null },
    { id: 'jacket_vault', zoneId: 'zone-01-exec-desk', kind: 'glass_case', x: -5.5, y: 0, z: -14.2, radius: 1.4, height: 2.6, maxHp: 140, blocksMovement: true, interactiveEffect: 'jacket_scatter' },
    { id: 'kitchen_gpu_oven', zoneId: 'zone-02-kitchen-oven', kind: 'oven', x: 14.0, y: 0, z: 0, radius: 1.6, height: 1.6, maxHp: 180, blocksMovement: true, interactiveEffect: 'gpu_oven_thermal_burst' },
    { id: 'kitchen_island', zoneId: 'zone-02-kitchen-oven', kind: 'desk', x: 12.2, y: 0, z: 3.5, radius: 1.5, height: 1.1, maxHp: 150, blocksMovement: true, interactiveEffect: null },
    { id: 'boardroom_table', zoneId: 'zone-04-boardroom-stage', kind: 'table', x: 0, y: 0, z: 13.8, radius: 2.6, height: 1.0, maxHp: 240, blocksMovement: true, interactiveEffect: null },
    { id: 'teleprompter_rig', zoneId: 'zone-04-boardroom-stage', kind: 'monitor', x: 3.5, y: 0, z: 12.0, radius: 0.8, height: 1.7, maxHp: 80, blocksMovement: false, interactiveEffect: 'glass_shatter' },
    { id: 'award_pedestal_1', zoneId: 'zone-03-elevator-atrium', kind: 'pillar', x: -13.2, y: 0, z: -4.2, radius: 0.9, height: 2.0, maxHp: 110, blocksMovement: true, interactiveEffect: 'glass_shatter' },
    { id: 'award_pedestal_2', zoneId: 'zone-03-elevator-atrium', kind: 'pillar', x: -13.2, y: 0, z: 4.2, radius: 0.9, height: 2.0, maxHp: 110, blocksMovement: true, interactiveEffect: 'glass_shatter' },
  ];
}

/** Fault-tolerant registry for arena zones. */
export function createArenaRegistry() {
  /** @type {Map<string, ArenaZoneDescriptor>} */
  const zones = new Map();
  /** @type {Array<{source: string, error: unknown}>} */
  const loadErrors = [];

  return {
    loadErrors,

    register(zone, source = 'inline') {
      try {
        if (!zone || !zone.id) throw new Error('ArenaZone missing id');
        zones.set(zone.id, {
          id: String(zone.id),
          name: String(zone.name || zone.id),
          props: Array.isArray(zone.props) ? zone.props : [],
          buildVisuals: typeof zone.buildVisuals === 'function' ? zone.buildVisuals : null,
        });
        return zones.get(zone.id);
      } catch (err) {
        loadErrors.push({ source, error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[ArenaRegistry] Skipped invalid zone (${source}):`, err);
        }
        return null;
      }
    },

    async registerModule(modulePath) {
      try {
        const mod = await import(modulePath);
        const zone = mod.default || mod.zone || mod.ZONE;
        return this.register(zone, modulePath);
      } catch (err) {
        loadErrors.push({ source: modulePath, error: err });
        if (typeof console !== 'undefined' && console.warn) {
          console.warn(`[ArenaRegistry] Failed to load "${modulePath}":`, err);
        }
        return null;
      }
    },

    list() {
      return Array.from(zones.values());
    },

    collectAllProps() {
      const out = [];
      for (const z of zones.values()) {
        for (const p of z.props) out.push({ ...p, zoneId: p.zoneId || z.id });
      }
      return out.length > 0 ? out : createDefaultArenaProps();
    },
  };
}
