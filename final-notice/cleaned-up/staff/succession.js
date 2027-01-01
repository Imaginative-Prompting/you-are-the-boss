import {prepare as inheritGlasses} from './promotion.js';
import * as T from 'three';
import {drawEmblem} from '../arena/emblem.js';

const unroll = new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);

// A fresh executive copy. The sender changes, the stationery doesn't.
function print(p) {
  const sheet=document.createElement('canvas');
  sheet.width=512;
  sheet.height=672;
  const g=sheet.getContext('2d');
  const ink='#291b2b',red='#aa1823',gold='#ac763a';
  const stock=g.createLinearGradient(0,0,472,672);
  stock.addColorStop(0,'#fff9e4');
  stock.addColorStop(.50,'#fbefd7');
  stock.addColorStop(1,'#e7d2b2');
  g.fillStyle=stock;
  g.fillRect(0,0,512,672);
  g.strokeStyle=gold;
  g.lineWidth=3;
  g.strokeRect(14,14,484,644);
  g.lineWidth=1;
  g.strokeRect(21,21,470,630);
  g.fillStyle=gold;
  drawEmblem(g,256,71,119);
  g.fillRect(46,200,420,3);
  g.fillRect(46,206,420,1);
  g.fillRect(46,460,420,1);
  g.fillRect(46,466,420,3);
  g.fillRect(46,589,420,2);
  g.fillStyle=ink;
  g.textAlign='center';
  g.font='900 64px Arial, sans-serif';
  g.fillText('ALL STAFF',256,172,412);
  g.save();
  g.translate(256,336);
  g.rotate(-.077+.011*(p.id%4));
  g.strokeStyle=g.fillStyle=red;
  g.lineWidth=10;
  g.strokeRect(-211,-80,422,160);
  g.lineWidth=3;
  g.strokeRect(-202,-71,404,142);
  g.font='900 134px Arial, sans-serif';
  g.fillText('FIRED',0,47,375);
  g.restore();
  g.font='bold italic 46px Georgia, serif';
  g.fillText(p.name,256,528,413);
  g.font='bold 23px Arial, sans-serif';
  g.fillText('CHIEF EXECUTIVE OFFICER',256,564);
  g.fillStyle=gold;
  g.font='bold 18px monospace';
  g.fillText('HR   000'+(p.id+1)+'   /   EXECUTIVE COPY   /   02',256,627,431);
  // A cover corner folded back from the upper free edge.
  g.fillStyle='#b69a67';
  g.beginPath();
  g.moveTo(451,0); g.lineTo(512,62); g.lineTo(453,61); g.fill();
  g.fillStyle='#f1dfb8';
  g.beginPath();
  g.moveTo(451,0); g.lineTo(512,58); g.lineTo(451,56); g.fill();
  const map=new T.CanvasTexture(sheet);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function appointment(r,p) {
  const map=print(p);
  const material=new T.MeshStandardMaterial({
    color:0xd8d1ca, roughness:.84, side:T.DoubleSide, map,
    emissive:0x595959,emissiveMap:map
  });
  material.userData.noRim=true;
  const sheet=new T.Mesh(new T.PlaneGeometry(.255,.334,16,18),material);
  sheet.name='Executive copy 02';
  sheet.userData.dynamic=true;
  sheet.position.set(0,-.092,0);
  r.handR.add(sheet);
  return sheet;
}

// Print the first copy early, so that no shader is new when they sit down.
export function prepare(r,p) {
  if (typeof document==='undefined') return;
  r.memo ??= appointment(r,p);
  r.memo.visible=false;
  inheritGlasses(r,p);
}

// A slight twist about the thumb. The free corner flexes when the signature
// comes into view. Allocate only if this employee actually makes the cut.
export function animate(r,p,f) {
  if (f.action!=='seated') {
    if (r.memo) r.memo.visible=false;
    return;
  }
  if (typeof document==='undefined') return;
  const page=r.memo ??= appointment(r,p);
  page.visible=true;
  const {sin,cos,PI}=Math, t=f.t;
  const flash=T.MathUtils.smoothstep(t,.35,.73)*(1-T.MathUtils.smoothstep(t,1.5,1.9));
  const curl=sin(t*3.7+p.id*.52);
  page.rotation.set(.11+.018*curl+.052*flash,PI-.18+.04*cos(3.15*t)+.11*flash,
    -.064+.034*curl-.04*flash,'YXZ');
  page.quaternion.premultiply(unroll);
  const {position,uv}=page.geometry.attributes;
  for (let i=0;i<position.count;i++) {
    const u=uv.getX(i),v=uv.getY(i);
    const x=u-.06, y=v-.46;
    const bend=.031*x*x+.024*y*y-.006*Math.sin(PI*(2*y+.20));
    const flutter=.005*sin(3.08*t+3*y+6*x)+.003*flash*sin(t*17+4*x+6*y);
    const fold=Math.max(0,(u-.88)*.255+(v-1)*.334);
    position.setXYZ(i,x*.255-fold,y*.334-fold,bend+flutter*(x*x+y*y)-.4*fold);
  }
  position.needsUpdate=true;
  page.geometry.computeVertexNormals();
}
