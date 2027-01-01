import * as THREE from 'three';
import fitGlass from './glass.js';
import contractor from './contractor.js';

// The curtain wall has sixteen structural bays, three insulating panes per bay.
// Each rib is one folded extrusion. Its crown grows into the ceiling vault.
const BAY = Math.PI / 8;
const R = 19;
const LIP = 11.15;
const BRASS = 0xdba85c, INK = 0x14192a, LAMP = 0xfff0cf;
const pal = new Map();
function color(value) {
  if (!pal.has(value)) pal.set(value, new THREE.Color(value));
  return pal.get(value);
}

function batch() {
  const points=[], colors=[], uvs=[];
  function quad(a,b,c,d,hex,uv) {
    const col=color(hex);
    const face=[a,b,c,d], order=[0,1,2,0,2,3];
    for(const i of order) {
      points.push(...face[i]);
      colors.push(col.r,col.g,col.b);
      if (uv) uvs.push(...uv[i]);
    }
  }
  function geometry() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    if (uvs.length) g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    g.computeVertexNormals();
    return g;
  }
  return {quad,geometry};
}

function radial(a,r,y,x=0) {
  const s=Math.sin(a), c=Math.cos(a);
  return [s*r+c*x, y, c*r-s*x];
}

function buildWall() {
  const metal=batch(), light=batch(), glass=batch();
  const surface=hex=>hex===LAMP ? light : metal;
  // The two bays beside the lift frame the setting sun in the long shot.
  const seam=(bay,side)=>(bay+side*((bay===7 || bay===9) ? .225 : 1/6))*BAY;
  const edge=i=>{
    const bay=Math.floor(i/3), j=i%3;
    return j===0?(bay-.5)*BAY:seam(bay,j===1?-1:1);
  };
  // Profile coordinates are tangential distance, inward depth, surface finish
  // of the NEXT interval. Mirror the section around its fluted centerline.
  function rib(angle, profile, levels) {
    const full=profile.slice(1).reverse().map(([x,d],i)=>[-x,d,profile[profile.length-i-2][2]]).concat(profile.slice(1));
    const rows=levels.map(([y,w,h,slide=0])=>full.map(([x,d])=>radial(angle,R-d*h,y,x*w+slide)));
    for(let i=0;i<rows.length-1;i++) {
      const lo=rows[i],hi=rows[i+1];
      for(let j=0;j<full.length-1;j++) {
        const col=full[j][2];
        surface(col).quad(lo[j], hi[j], hi[j+1], lo[j+1], col);
      }
    }
  }
  const primary=[
    [0,.50,0x201d29],[.085,.50,0x603b29],[.098,.472,0xb77c41],
    [.142,.472,0xf3cd87],[.172,.442,0x845635],[.172,.335,0x191b2b],
    [.226,.335,0x29263a],[.256,.30,INK],[.256,-.12]
  ];
  const glazingBar=[
    [0,.096,0x9d643a],[.026,.096,0x70432f],[.042,.070,INK],[.042,-.07]
  ];
  for(let i=0;i<16;i++) {
    const angle=(i+.5)*BAY;
    // Flare either side of the lift and the executive desk for a clear portal.
    const offset=i%8===0 ? .95 : i%8===7 ? -.95 : 0;
    const levels=[
      [-.03,1.55,1.6,offset],[.37,1.55,1.6,offset],
      [.77,1.29,1.30,offset],[1.4,1.07,1.08,offset],
      [2.7,1,1,offset],[6,1,1,offset],
      [7,1,1,offset*.94],[8,1,1,offset*.68],[9.45,1,1.06,offset*.16],
      [10.3,1.02,1.10],[LIP,1.13,1.18],[12.22,1.33,1.50],
      [13,1.62,2.01],[13.62,1.9,2.78],[14.04,2.07,3.6]
    ];
    rib(angle,primary,levels);
    // Three lines of inlaid opal taper towards the vault.
    for(const x of [-.051,0,.051]) {
      const first=x===0?5:7, end=x===0?14:12;
      const w=x===0?.021:.009;
      const point=(j,side)=>{
        const [y,b,d,slide=0]=levels[j];
        return radial(angle,R-.504*d,y,slide+(x+side*w)*b);
      };
      for(let j=first;j<end;j++)
        light.quad(point(j,-1),point(j+1,-1),point(j+1,1),point(j,1),LAMP);
    }
    // A fan of openwork gilded ribs ties each pier to the ceiling cornice.
    for(const side of [-1,1]) for(let k=0;k<3;k++) {
      const y0=10.28+k*.98;
      const point=(t,w,d)=>{
        const x=side*(.145+t*.29+t*t*(2.38-k*.81)+w*(1+t*.52));
        return radial(angle,R-.24-d-x*x*.027,y0+(13.87-y0)*t,x);
      };
      for(let j=0;j<5;j++) {
        const a=j/5,b=(j+1)/5;
        const curve=(x1,d1,x2,d2,hex)=>{
          const l=point(a,x1,d1),L=point(b,x1,d1),r=point(a,x2,d2),R=point(b,x2,d2);
          if(side>0) metal.quad(l,L,R,r,hex);
          else metal.quad(r,R,L,l,hex);
        };
        curve(0,0,.053,.045,0xb4773c);
        curve(.053,.045,.08,.045,0xf6ce83);
        curve(.08,.045,.145,.01,0x453133);
      }
    }
    for(const side of [-1,1]) {
      const bottom=i%8===0 ? LIP : -.03;
      rib(seam(i,side), glazingBar, [[bottom,1,1],[14.05,1,1]]);
    }
  }

  function ring(a,b,section) {
    for(let i=0;i<section.length-1;i++) {
      const [y1,d1,hex]=section[i],[y2,d2]=section[i+1];
      surface(hex).quad(radial(a,R-d1,y1),radial(a,R-d2,y2),radial(b,R-d2,y2),radial(b,R-d1,y1),hex);
    }
  }
  const base=[[-.05,.22,INK],[.13,.22,BRASS],[.155,.20,0x885539],[.19,.20,INK],[.19,.13,INK],[.30,.13,BRASS],[.30,-.08]];
  // The service terrace belongs below the playable floor and continues
  // under the camera when it tracks the chair through the curtain wall.
  const terrace=[[-.052,-.18,INK],[-.052,-.51,0xa16a38],[-.087,-.58,0x191d30],
    [-.86,-1.20,0x4e3b35],[-.873,-1.27,0x14172a],[-.886,-1.37,0x8e603c],
    [-.94,-1.42,0x282537],[-1.85,-2.65,0x0a1022],[-2.44,-3.02,0x151829],
    [-3.86,-5.28]];
  const ribbon=[[LIP-.112,-.1,INK],[LIP-.112,.128,BRASS],[LIP-.075,.128,INK],
    [LIP-.045,.146,0x322735],[LIP+.045,.146,BRASS],[LIP+.059,.146,INK],
    [LIP+.085,.146,0xf7cd8c],[LIP+.11,.128,BRASS],[LIP+.11,-.10]];
  for(let i=0;i<48;i++) {
    const a=edge(i), b=edge(i+1);
    ring(a,b,base);
    ring(a,b,terrace);
    ring(a,b,ribbon);
    glass.quad(radial(a,R,-.05),radial(a,R,14.02),radial(b,R,14.02),radial(b,R,-.05),
      0xffffff,[[0,0],[0,1],[1,1],[1,0]]);
  }
  return {metal,light,glass};
}

// Cut away a short section when a tracking shot moves outside the wall.
const cullNear=`
  float cameraR=length(cameraPosition.xz);
  if (vWall.y>-.051 && cameraR>16. && distance(cameraPosition.xz*(19./cameraR),vWall.xz)<6.5+1.25*max(0.,cameraR-19.)) discard;
`;
function nearCut(shader) {
  shader.vertexShader='varying vec3 vWall;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nvWall = position;');
  shader.fragmentShader='varying vec3 vWall;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\n'+cullNear);
}

export default function build(ctx) {
  const root=new THREE.Group();
  root.name='HALCYON • Curtain glass & fluted piers';
  const wall=buildWall();
  const brass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.73});
  const inlay=new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(1.85,1.55,1.27)});
  brass.onBeforeCompile=shader=>{
    nearCut(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      // Ground shadows, skylight falloff, and a softly reflected strip light.
      float foot=smoothstep(.06,1.48,vWall.y);
      float high=smoothstep(10.9,13.78,vWall.y);
      float strip=abs(vWall.y-2.72+.035*vWall.x);
      float light=1./(1.+strip*strip*1.45);
      if(vWall.y<-.051) {
        float seam=abs(sin(24.*atan(vWall.x,vWall.z)));
        light=.03;
        outgoingLight*=.58+.42*smoothstep(.0,.08,seam);
      }
      outgoingLight*=.52+.50*foot-.36*high+light*.42;
      outgoingLight+=diffuseColor.rgb*vec3(.72,.44,.22)*light;
      #include <opaque_fragment>
    `);
  };
  inlay.onBeforeCompile=nearCut;
  const mount=(name,part,material,order=0)=>{
    const mesh=new THREE.Mesh(part.geometry(),material);
    mesh.name=name;
    mesh.renderOrder=order;
    root.add(mesh);
    return mesh;
  };
  mount('Piers',wall.metal,brass);
  mount('Opal inlay',wall.light,inlay);
  const glass=fitGlass(ctx,root,wall.glass.geometry(),cullNear);
  const service=contractor(ctx,root);
  ctx.scene.add(root);
  return {
    update(state,dt) {
      const phase=glass.update(state,dt);
      service.update(state,dt);
      inlay.color.setRGB(1.85+phase*4,1.55+phase*1.6,1.27+phase*.45);
    },
    dispose() {
      service.dispose();
      glass.dispose();
      root.removeFromParent();
      root.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
    }
  };
}
