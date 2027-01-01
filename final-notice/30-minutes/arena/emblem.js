// HALCYON • six feathers surrounding the elevator spear. Coordinates in SVG space.
import { Shape, ExtrudeGeometry } from 'three';

const feathers = [
  [[0,0],[39,9],[33,20],[10,14]],
  [[10,18],[34,24],[38,36],[20,30]],
  [[20,35],[40,41],[45,55],[30,48]]
];
const contours = [
  [[50,0],[62,20],[50,60],[38,20]],
  ...feathers,
  ...feathers.map(p=>p.map(([x,y])=>[100-x,y]).reverse())
];

export const emblemPath = contours.map(p=>'M'+p.map(v=>v.join(' ')).join('L')+'Z').join('');

// Fill the mark at CENTER (x, y). Height = 0.6 * width.
export function drawEmblem(ctx, x, y, width) {
  const s = width/100;
  ctx.beginPath();
  for (const p of contours) {
    ctx.moveTo(x+(p[0][0]-50)*s,y+(p[0][1]-30)*s);
    for(let i=1;i<p.length;i++) ctx.lineTo(x+(p[i][0]-50)*s,y+(p[i][1]-30)*s);
    ctx.closePath();
  }
  ctx.fill();
}

// Origin at center, face toward +Z. Depth includes bevels.
export function emblemGeometry(width=1, depth=0.02) {
  const s = width/100;
  const shapes = contours.map(p=>{
    const shape = new Shape();
    shape.moveTo((p[0][0]-50)*s,(30-p[0][1])*s);
    for(let i=1;i<p.length;i++) shape.lineTo((p[i][0]-50)*s,(30-p[i][1])*s);
    shape.closePath();
    return shape;
  });
  const bevel = Math.min(depth*.28,width*.006);
  const body = Math.max(0,depth-2*bevel);
  return new ExtrudeGeometry(shapes,{
    depth:body,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1
  }).translate(0,0,-body/2);
}

// Read only. SVG coordinates simplify fitting individual faceted inlays.
export { contours as emblemContours };
