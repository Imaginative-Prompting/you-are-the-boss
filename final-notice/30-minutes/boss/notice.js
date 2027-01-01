// The reverse of Voss's speaking notes, printed on the company stationery.
import * as T from 'three';
import {drawEmblem} from '../arena/emblem.js';

function print() {
  const paper=document.createElement('canvas');
  paper.width=1024; paper.height=672;
  const g=paper.getContext('2d');
  const ink='#281d32', gold='#b78945';
  const stock=g.createLinearGradient(0,0,512,656);
  stock.addColorStop(0,'#fff6df');
  stock.addColorStop(.54,'#efe4cd');
  stock.addColorStop(1,'#eadabe');
  g.fillStyle=stock;
  g.fillRect(0,0,512,672);
  g.strokeStyle=gold;
  g.lineWidth=3;
  g.strokeRect(14,14,484,644);
  g.lineWidth=1;
  g.strokeRect(20,20,472,632);
  g.fillStyle=gold;
  drawEmblem(g,256,81,119);
  g.fillRect(43,194,426,2);
  g.fillRect(43,201,426,1);
  g.fillRect(43,600,426,1);
  g.fillRect(43,589,426,3);
  g.textAlign='center';
  g.fillStyle=ink;
  g.font='bold 35px Georgia, serif';
  g.fillText('H A L C Y O N',256,165);
  g.font='bold 20px sans-serif';
  g.fillText('O F F I C E   O F   T H E   C E O',256,238);
  g.font='bold 60px Georgia, serif';
  g.fillText('All Hands',256,327);
  g.font='bold 20px monospace';
  g.fillText('EFFECTIVE IMMEDIATELY',256,374);
  g.font='16px monospace';
  g.fillText('HR   0000   /   EXECUTIVE COPY   /   01',256,630);
  g.save();
  g.translate(234,477);
  g.rotate(-.123);
  g.lineWidth=6;
  g.strokeStyle=g.fillStyle='#a42330';
  g.strokeRect(-164,-40,328,80);
  g.lineWidth=2;
  g.strokeRect(-156,-32,312,64);
  g.font='bold 39px sans-serif';
  g.fillText('PRIVATE',0,14);
  g.restore();
  g.translate(512,0);
  printBack(g);
  const texture=new T.CanvasTexture(paper);
  texture.repeat.x=.5;
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

// Shared by the HR attachment in the meeting.
export function printBack(g, run='0000') {
  g.save();
  g.textAlign='center';
  const ink='#281d32', gold='#b78945';
  const stock=g.createLinearGradient(0,0,512,656);
  stock.addColorStop(0,'#fff6df');
  stock.addColorStop(.54,'#efe4cd');
  stock.addColorStop(1,'#eadabe');
  g.fillStyle=stock;
  g.fillRect(0,0,512,672);
  g.strokeStyle=gold;
  g.lineWidth=3;
  g.strokeRect(14,14,484,644);
  g.lineWidth=1;
  g.strokeRect(20,20,472,632);
  g.fillStyle=gold;
  drawEmblem(g,256,66,117);
  g.fillStyle=ink;
  g.font='900 43px Arial, sans-serif';
  g.fillText('ALL STAFF',256,147);
  // Echo the eight portraits along the top of the call.
  for(let i=0;i<8;i++) {
    const x=73+i*52;
    g.beginPath();
    g.arc(x,185,11.5,0,Math.PI*2);
    g.fill();
    g.beginPath();
    g.arc(x,219,19.3,Math.PI,Math.PI*2);
    g.fill();
  }
  g.font='bold 16px monospace';
  g.fillText('HR   '+String(run).padStart(4,'0')+'   /   EXECUTIVE COPY   /   01',256,619);
  g.translate(256,399);
  g.rotate(-.097);
  g.lineWidth=10;
  g.strokeStyle=g.fillStyle='#a1141d';
  g.strokeRect(-214,-139,428,278);
  g.lineWidth=2.8;
  g.strokeRect(-201,-126,402,252);
  g.font='900 142px Arial, sans-serif';
  g.fillText('FIRED',0,-2,374);
  g.font='900 115px Arial, sans-serif';
  g.fillText('×8',-16,101);
  g.restore();
}

// Pivot near the thumb. Only animate the sheet while the announcement is on.
export function buildNotice(rig) {
  if(typeof document==='undefined') return ()=>{};
  const width=.235,height=.308;
  const geo=new T.PlaneGeometry(width,height,12,18);
  const mat=new T.MeshStandardMaterial({map:print(),roughness:.83,side:T.DoubleSide});
  const page=new T.Mesh(geo,mat);
  page.name='Executive copy';
  page.userData.dynamic=true;
  page.visible=false;
  rig.human.add(page);
  const pos=geo.attributes.position;
  const uv=geo.attributes.uv;
  const {sin,cos,PI}=Math;
  return function notice(mode,t) {
    page.visible=mode==='intro' && t<7.12;
    if(!page.visible) return;
    const reverse=t>=5.27;
    mat.map.offset.x=reverse?.5:0;
    const a=Math.max(0,t-6.215);
    const float=Math.min(1,4*a);
    const wrist=Math.min(1,Math.max(0,(t-6.12)/.135));
    if(a===0){
      // The thumb holds the back, four fingers curl across the outer edge.
      page.position.set(.052,-.038,-.101);
      rig.human.worldToLocal(rig.rHand.localToWorld(page.position));
      page.position.z-=reverse?.020:.012;
    } else {
      page.position.set(-.595-1.48*a+.04*sin(8*a),1.036+.74*a-2.19*a*a,
        -.553-.32*a-.092*sin(5*a));
    }
    if(reverse) page.rotation.set(.17+.036*sin(t*11)+.08*wrist+1.12*float+.16*sin(10*a),
      PI+.12+.036*cos(6*t)-.14*wrist+5.32*a,
      .028+.044*cos(5*t)-.15*wrist-.57*sin(6.1*a),'YXZ');
    else page.rotation.set(.22+.05*sin(2.59*t)+.076*wrist+1.02*float+.22*sin(9.3*a),
      PI+.22+.058*cos(3*t)-.28*wrist+4.32*a,
      -.083+.054*cos(4*t)-.38*wrist-.48*sin(4.1*a),'YXZ');
    for(let i=0;i<pos.count;i++) {
      const u=uv.getX(i)-.923,v=uv.getY(i)-.32;
      const bow=.043*u*u+.035*v*v;
      const flutter=.007*sin(2.14*t+3.1*v+5.6*u)+.033*float*sin(18*a+6*v+1.67*u);
      pos.setXYZ(i,u*width,v*height,bow+flutter*(u*u+v*v));
    }
    pos.needsUpdate=true;
    geo.computeVertexNormals();
  };
}
