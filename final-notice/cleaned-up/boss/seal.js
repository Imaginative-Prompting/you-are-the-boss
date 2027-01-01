// HALCYON relief. A cut lozenge and six feathers set into a stepped reveal.
// Width and maximum relief are in metres, front faces +Z, origin at the wall.
import * as T from 'three';
import { emblemContours } from '../arena/emblem.js';

export function sealGeometry(width=1,depth=width*.088) {
  const positions=[],colors=[];
  function tri(a,b,c,ink) {
    positions.push(...a,...b,...c);
    const tint = new T.Color(ink);
    for(let i=0;i<3;i++) colors.push(tint.r,tint.g,tint.b);
  }
  const finish=[
    // radial scale, relative height, visible face
    [.96,0,0x70462e],[1,.14,0x956032],[1,.46,0xb68249],
    [.91,.56,0xffedb4],[.86,.56,0xe7ab5b],[.82,.48,0x774820],
    [.76,.5,0x9a6331],[.72,.64,0xffdf93]
  ];
  for(const [i,p] of emblemContours.entries()) {
    const f=width*.01;
    const corner=p.map(([x,y])=>new T.Vector2((x-50)*f,(30-y)*f));
    const center=corner.reduce((v,c)=>v.add(c),new T.Vector2()).multiplyScalar(.25);
    let last;
    for(const [scale,rise,metal] of finish) {
      const rim=corner.map(c=>[
        center.x+(c.x-center.x)*scale,
        center.y+(c.y-center.y)*scale,
        depth*rise
      ]);
      if(last) {
        for(let j=0;j<4;j++){
          const k=(j+1)%4;
          tri(last[j],rim[j],rim[k],metal);
          tri(last[j],rim[k],last[k],metal);
        }
      } else {
        tri(rim[0],rim[1],rim[3],metal);
        tri(rim[1],rim[2],rim[3],metal);
      }
      last=rim;
    }
    // Offset the ridge towards the top of the long jewel, to suggest a bird
    // in flight. The upper facets catch light even nearly straight on.
    const tip=[center.x,center.y+(i===0?f*7:f*.45),depth*(i===0?1:.82)];
    for(let j=0;j<4;j++) {
      const k=(j+1)%4;
      const upper=(last[j][1]+last[k][1])*.5>center.y;
      tri(last[j],tip,last[k],upper?0xffdf93:0xefae51);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return g;
}
