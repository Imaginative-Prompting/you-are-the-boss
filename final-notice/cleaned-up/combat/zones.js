// Authoritative footprint of each boss pulse. Shared with the dodge evaluator
// and telegraphs, so a perimeter shown on the floor is the perimeter we use.
const { sin, cos, atan2, hypot, abs, PI } = Math;

export function contains(zone, x, z, padding=.22) {
  const dx = x-zone.x, dz = z-zone.z;
  if (zone.shape === 'spots') {
    const r = zone.radius+padding;
    return dx*dx+dz*dz <= r*r;
  }
  const d = hypot(dx,dz);
  if (d+padding < zone.inner) return false;
  if (zone.shape === 'line') {
    const forward = -dx*sin(zone.yaw)-dz*cos(zone.yaw);
    const side = dx*cos(zone.yaw)-dz*sin(zone.yaw);
    return forward >= -padding && forward <= zone.range+padding && abs(side) <= zone.width/2+padding;
  }
  if (d > zone.range+padding) return false;
  if (zone.shape !== 'arc' || zone.angle >= PI*2 || d<.001) return true;
  const forward = -dx*sin(zone.yaw)-dz*cos(zone.yaw);
  return forward >= d*cos(Math.min(PI, zone.angle*.5+padding/d));
}

export function createZones(state, move) {
  const zones = state.zones;
  zones.length=0;
  move.hits.forEach((hit,index)=>{
    const spots = hit.shape==='spots' && hit.spots?.length ? hit.spots : [[0,0]];
    for(const [side,forward] of spots) {
      zones.push({
        move,hit,index,at:hit.at,eta:hit.at,locked:false,shape:hit.shape,
        side,forward,x:0,z:0,yaw:0,
        range:hit.range ?? hit.radius ?? 5, inner:hit.inner ?? 0, radius:hit.radius ?? hit.range ?? 2,
        angle:hit.angle ?? PI*2, width:hit.width ?? 2
      });
    }
  });
  updateZones(state);
}

export function updateZones({zones,boss:b,enemy:e}) {
  for (const zone of zones) {
    const hit = zone.hit;
    zone.eta = zone.at-b.actionTime;
    if (zone.locked) continue;
    const spots = zone.shape==='spots';
    // Each pulse commits separately. A held attack therefore catches an early roll.
    zone.yaw = (spots ? atan2(b.x-e.x,b.z-e.z) : b.yaw) + (hit.turn || 0);
    const side = zone.side + (hit.offset || 0);
    const s = sin(zone.yaw), c = cos(zone.yaw);
    zone.x = (spots?e.x:b.x) + side*c-zone.forward*s;
    zone.z = (spots?e.z:b.z) - side*s-zone.forward*c;
    zone.locked = zone.eta <= (hit.lock ?? .17)+1e-7;
  }
}
