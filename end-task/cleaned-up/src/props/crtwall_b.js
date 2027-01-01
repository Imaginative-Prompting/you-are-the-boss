import { crtWall } from '../room/crtwall.js';
export default { id: 'crtwall_b', name: 'Wall of monitors', solid: { x: -7.4, z: 12.95, r: 1.15 }, breaks: { kind: 'electronics', price: 6200, label: 'Monitor wall (12 screens, 0 watched)', hp: 1 }, build: G => crtWall(G, 'crtwall_b', -7.4, 12.95, Math.PI, 5) };
