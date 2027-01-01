// A staff pass is a catch confirmation for Recall and the Cloud's live tethers.
// Both use the same portrait the employee chose for the video meeting.
import { drawEmblem } from '../arena/emblem.js';
import { drawAvatar, portraitsReady } from '../meeting/portraits.js';
import { makeRoster } from '../roster.js';

const staff = makeRoster();
const ink = '#121525', paper = '#fff0cc';
function canvas(w,h) {
  const c=document.createElement('canvas');
  c.width=w;
  c.height=h;
  return c;
}

function print(ctx,id) {
  const {color,name,job,years}=staff[id];
  const foil=ctx.createLinearGradient(0,0,192,256);
  foil.addColorStop(0,'#ba7325');
  foil.addColorStop(.18,'#ffe99c');
  foil.addColorStop(.26,'#be741f');
  foil.addColorStop(.51,'#fff2ad');
  foil.addColorStop(.81,'#c98732');
  foil.addColorStop(1,'#fff4bd');
  function rect(x,y,w,h,fill) {
    ctx.fillStyle=fill;
    ctx.fillRect(x,y,w,h);
  }
  function type(str,y,size,fill) {
    ctx.fillStyle=fill;
    ctx.font='bold '+size+'px sans-serif';
    ctx.textAlign='center';
    ctx.fillText(str,96,y,166);
  }
  function stripe(y) {
    for(let n=0;n<47;n++) {
      const width=(name.charCodeAt(n%name.length)+n*n+id)%3;
      if(width!==0 || n%3!==0) rect(26+3*n,y,width+1,16,ink);
    }
  }
  // Pressed edge, die-cut hanging slot, wing, magnetic stripe.
  for(let face=0;face<2;face++) {
    ctx.save();
    ctx.translate(face*192,0);
    rect(0,0,192,256,foil);
    rect(6,6,180,244,ink);
    rect(66,10,60,9,foil);
    rect(69,12,54,5,'#090810');
    if(face===0) {
      rect(6,31,180,216,paper);
      rect(6,29,180,110,color);
      const portrait=canvas(180,110);
      drawAvatar(portrait.getContext('2d'),id);
      ctx.drawImage(portrait,6,29);
      rect(6,138,180,8,ink);
      rect(6,139,180,3,foil);
      type(name.toUpperCase(),172,25,ink);
      type(job.toUpperCase(),191,16,'#554128');
      stripe(201);
      rect(6,225,180,22,ink);
      ctx.fillStyle=foil;
      drawEmblem(ctx,34,236,27);
      type('H A L C Y O N',241,13,paper);
    } else {
      rect(6,30,180,215,paper);
      rect(6,41,180,36,ink);
      rect(6,77,180,7,color);
      ctx.fillStyle=ink;
      drawEmblem(ctx,96,128,89);
      type('ACCESS REVOKED',184,17,ink);
      type('SERVICE  '+years+' YRS',202,13,ink);
      stripe(216);
    }
    ctx.restore();
  }
}

// Single rounded extrusion with separately mapped faces. The rim uses a
// sliver of the foil border, so it adds depth without another draw.
function plastic(T) {
  const xyz=[],uv=[],faces=[],ring=[];
  for(let c=0;c<4;c++) {
    for(let j=0;j<=4;j++) {
      const a=(c+j/4)*Math.PI*.5;
      ring.push([(c===0||c===3?.203:-.203)+Math.cos(a)*.022,
        (c<2?.278:-.278)+Math.sin(a)*.022]);
    }
  }
  const n=ring.length;
  for(let face=0;face<2;face++) {
    const dir=1-2*face;
    const start=face*n;
    for(const [x,y] of ring) {
      xyz.push(x,y,dir*.009);
      uv.push(.25+face*.5+x*dir/.9,.5+y/.6);
    }
    for(let j=2;j<n;j++) {
      if(face===0) faces.push(start,start+j-1,start+j);
      else faces.push(start,start+j,start+j-1);
    }
  }
  for(let j=0;j<n;j++) {
    const i=n*2+j*2,k=n*2+((j+1)%n)*2;
    const [x,y]=ring[j];
    xyz.push(x,y,.009,x,y,-.009);
    uv.push(.004,.5+y/.6,.011,.5+y/.6);
    faces.push(i,i+1,k,k,i+1,k+1);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  return geo;
}

export function makeBadge(T,parent) {
  const page=typeof document!=='undefined' ? canvas(384,256) : null;
  const texture=page ? new T.CanvasTexture(page) : null;
  if(texture) texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({
    map:texture,transparent:true,depthWrite:false,fog:false,
  });
  material.color.setScalar(1.42);
  const mesh=new T.Mesh(plastic(T),material);
  mesh.name='Employee access • revoked';
  mesh.renderOrder=16;
  mesh.visible=false;
  parent.add(mesh);
  let current=-1;
  function refresh() {
    if(!page || current<0) return;
    print(page.getContext('2d'),current);
    texture.needsUpdate=true;
  }
  portraitsReady.then(refresh);
  function issue(index) {
    const id=staff[index] ? index : 0;
    if(current!==id) {
      current=id;
      refresh();
    }
    mesh.visible=true;
    return mesh;
  }
  return {mesh,issue};
}
