import * as THREE from 'three';
import { drawEmblem } from './emblem.js';

const PI = Math.PI;
const sectors = 16;
const step = 2 * PI / sectors;
const radius = 19.4;
const slabWidth = 9.8;
const slabDepth = 19.6;

// Map sixteen masonry bays to one high-resolution engraving. Positions remain
// continuous across the joints for the marble field and cylindrical reflections.
function pavement() {
  const xyz = [], uv = [], indices = [];
  function vertex(x, z, a) {
    const c = Math.cos(a), s = Math.sin(a);
    xyz.push(c*x+s*z, 0, c*z-s*x);
    uv.push(.5+x/slabWidth, (.1+z)/slabDepth);
  }
  for (let wedge = 0; wedge < sectors; wedge++) {
    const first = xyz.length/3;
    vertex(0,0,wedge*step);
    for (let i=0; i<=16; i++) {
      const a = step * (i/16-.5);
      vertex(radius*Math.sin(a),radius*Math.cos(a),wedge*step);
      if (i) indices.push(first,first+i,first+i+1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Red is brushed gold, green the recessed cuts, blue the live lighting circuit.
// The two unused corners contain the non-repeating seal and a server bay.
function engraving() {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 2048;
  const c = sheet.getContext('2d', {alpha:false});
  c.fillStyle = 'black';
  c.fillRect(0,0,sheet.width,sheet.height);
  c.scale(sheet.width/slabWidth,sheet.height/slabDepth);
  c.translate(slabWidth/2,.1);
  const dark = '#00cf00', joint = '#00f500', gold = '#db0000',
        gilt = '#ff0040', fine = '#980000', lit = '#ff00ff';
  function stroke(w,color) {
    c.lineWidth=w;
    c.strokeStyle=color;
    c.stroke();
  }
  function arc(r,w,color,a=.204) {
    c.beginPath();
    c.arc(0,0,r,PI/2-a,PI/2+a);
    stroke(w,color);
  }
  function trace(points,w,color) {
    c.beginPath();
    c.moveTo(points[0],points[1]);
    for (let i=2; i<points.length; i+=2) c.lineTo(points[i],points[i+1]);
    if (w) stroke(w,color);
    else { c.fillStyle=color; c.fill(); }
  }
  function line(x,y,X,Y,w,color) { trace([x,y,X,Y],w,color); }
  function lozenge(x,y,w,h,color) {
    trace([x,y-h,x+w,y,x,y+h,x-w,y],0,color);
  }
  function angle(a,fn) {
    c.save(); c.rotate(a); fn(); c.restore();
  }
  // The seam spacing opens up toward the periphery.
  for (const r of [3.32,6.22,9.2,12.03,14.84,15.15,17.5,18.76]) {
    arc(r,.021,joint);
    arc(r+.019,.01,'#400000');
  }
  for (let i=-2; i<=2; i++) angle(step*i/4,()=>{
    const start = i%2 ? 9.2 : 3.32;
    line(0,start,0,18.8,.018,joint);
    line(.014,start,.014,18.8,.008,'#430000');
  });
  // Inset fan around the company seal.
  for (const [r,w,color] of [[2.63,.035,dark],[2.64,.019,fine],[2.72,.054,dark],
    [2.72,.032,gold],[2.81,.03,gilt],[2.875,.014,fine],[3.24,.028,fine],
    [3.285,.012,gold],[3.31,.012,gold]]) arc(r,w,color);
  for(let j=-6; j<=6; j++) angle(step*j/12,()=>{
    const k = 1-Math.abs(j)/6;
    line(0,2.94,0,2.98+.23*k,.017+.012*k,fine);
  });
  arc(3.02,.058,dark,.017);
  lozenge(0,3.035,.071,.167,gilt);
  lozenge(0,3.035,.032,.091,lit);
  for (const side of [-1,1]) {
    c.save(); c.scale(side,1);
    trace([0,3.25,.12,3.52, .12,4.03, 0,4.42],.017,fine);
    trace([.19,3.34,.19,3.98, .3,3.71,.3,3.33],.018,fine);
    trace([.36,3.32,.36,3.67,.47,3.45,.47,3.3],.016,fine);
    line(.051,4.7,.026,5.82,.011,'#620000');
    c.restore();
  }
  // The central fighting lanes remain quiet. A thin secondary orbit marks
  // distance and long, champagne-gold needles point back inward at the perimeter.
  arc(9.11,.014,fine);
  arc(9.16,.018,'#750000');
  lozenge(0,9.15,.32,.083,dark);
  lozenge(0,9.15,.24,.055,fine);
  lozenge(0,9.15,.066,.037,gilt);
  for(const side of [-1,1]) angle(side*step*.5,()=>{
    lozenge(0,9.13,.19,.52,dark);
    lozenge(0,9.13,.159,.46,gold);
    lozenge(0,9.13,.126,.377,joint);
    lozenge(0,9.13,.048,.19,gilt);
    trace([0,9.98,-.014,11.4,-.042,14.5, .042,14.5,.014,11.4],0,fine);
    for(const q of [-1,1]) {
      trace([q*.077,12.13,q*.077,13.84,q*.27,14.37,q*.27,14.73],.021,fine);
      trace([q*.18,12.85,q*.18,13.87,q*.36,14.35,q*.36,14.73],.016,gold);
    }
  });
  // Walkable boundary at 15 m. Three concentric lines cut into the metal,
  // compass divisions, stepped fans and matching grooves at the curtain wall.
  for(const [r,w,color] of [[14.56,.022,gold],[14.72,.026,gold],[14.78,.035,dark],
    [14.89,.032,gold],[15,.127,dark],[15,.073,lit],[15.1,.032,gold],
    [15.22,.072,gilt],[15.35,.027,gold],[15.43,.019,fine],[17.43,.024,fine],
    [18.34,.048,gold],[18.52,.13,gilt],[18.69,.025,gold]]) arc(r,w,color);
  for(let j=-16; j<=16; j++) angle(step*j/32,()=>{
    const strong = j%4===0;
    line(0,strong?14.56:14.64,0,14.72,strong?.036:.017,strong?gilt:fine);
    if (strong) {
      trace([0,15.5,-.061,15.52,0,15.75,.061,15.52],0,gilt);
      line(0,15.9,0,18.32,.023,fine);
    }
  });
  for(const side of [-1,1]) {
    c.save(); c.scale(side,1);
    trace([.6,14.57,.15,14.13,.15,13.47, .072,13.12],.035,gold);
    trace([.79,14.55,.24,14.05,.24,13.44,.13,13.02],.016,fine);
    trace([.97,14.54,.33,13.97,.33,13.41,.15,12.82],.013,fine);
    c.restore();
  }
  lozenge(0,14.55,.306,.63,joint);
  lozenge(0,14.55,.268,.575,'#c5003a');
  lozenge(0,14.55,.205,.45,joint);
  lozenge(0,14.55,.112,.302,lit);

  // Central seal, oriented to be read on approach to the staff elevators.
  c.fillStyle='#150000';
  drawEmblem(c,-3.07,1.73,2.44);
  c.strokeStyle='#c60055';
  c.lineWidth=.016;
  c.stroke();
  c.fillStyle='#8c0000';
  drawEmblem(c,-3.07,1.73,2.34);
  // Soft Delete. This last spare patch holds a tiny bin in the same brass.
  const bin = [
    '0000011100000',
    '0000100010000',
    '0111111111110',
    '1111111111111',
    '0000000000000',
    '0111111111110',
    '0110101010110',
    '0110101010110',
    '0110101010110',
    '0110101010110',
    '0110101010110',
    '0110101010110',
    '0111111111110',
    '0011111111100'
  ];
  c.fillStyle='#ff00b8';
  bin.forEach((row,y)=>{
    for (let x=0; x<row.length; x++) if (row[x]==='1')
      c.fillRect(.95+(x-6.5)*.042,.52+(y-7)*.042,.044,.044);
  });
  // The Cloud. Two storeys of black server racks, set into the elevator
  // shaft visible through the seal after the upload. Here RGB codes for
  // chased brass, gunmetal and the violet status lamps, respectively.
  c.save();
  c.translate(1.64,.21);
  c.scale(.01,.01);
  c.fillStyle='#030607';
  c.fillRect(-4,-4,264,328);
  function panel(x,y,w,h,color) {
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  let seed=984;
  const unit=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0; i<2; i++) {
    c.save();
    c.translate(0,i*160);
    panel(0,0,256,4,'#953e03');
    panel(0,6,256,1,'#f48815');
    panel(0,10,256,11,'#021124');
    panel(0,154,256,4,'#030612');
    panel(0,155,256,2,'#6f2f04');
    for(let j=0; j<4; j++) {
      const x = 15+j*58;
      panel(x,26,51,120,'#000000');
      panel(x-2,22,2,128,'#00374a');
      panel(x+1,29,2,115,'#07101b');
      for(let row=0;row<12;row++) {
        const y = 30+row*9;
        panel(x+5,y-1,41,8,'#09162e');
        panel(x+5,y-1,41,1,'#134154');
        panel(x+7,y,26,4,'#010409');
        panel(x+34,y,2,4,'#061558');
        panel(x+37,y,4,3,unit()<.72?'#0044bf':'#d23500');
        if (unit()<.5) panel(x+42,y,3,3,'#1e60ff');
        if (unit()<.23) panel(x+8,y+1,unit()*18+3,2,'#694438');
      }
    }
    panel(2,0,9,160,'#342002');
    panel(5,0,2,160,'#aa6407');
    panel(245,0,9,160,'#381d03');
    panel(249,0,2,160,'#ab5b05');
    panel(37,13,182,4,'#2755f9');
    for(let j=0; j<9; j++) panel(39+j*22,13,4,4,'#010315');
    c.restore();
  }
  c.restore();
  const tex = new THREE.CanvasTexture(sheet);
  tex.flipY = false;
  tex.anisotropy=4;
  tex.name = 'HALCYON • brass intarsia atlas';
  return tex;
}

const declarations = /* glsl */ `
  varying vec2 vSlab;
  varying vec2 vFloor;
  uniform sampler2D uStone;
  uniform sampler2D uEtch;
  uniform samplerCube uRoom;
  uniform float uLoaded;
  uniform float uAwaken;
  uniform float uDataClock;
  uniform float uPurge;
  uniform vec4 uImpulse;
  uniform vec3 uPerimeter;
`;
const slab = /* glsl */ `
  vec3 stone = mix(vec3(.2,.5,.5),texture2D(uStone,vFloor/10.4).rgb,uLoaded);
  vec3 polish = texture2D(uStone,(vFloor.yx+vec2(.42,.79))/2.31).rgb;
  vec3 engraving = texture2D(uEtch,vSlab).rgb;
  vec2 sealUV = (1.83 + clamp(vFloor*.68,-1.49,1.49))/vec2(9.8,19.6);
  vec3 emblem = texture2D(uEtch,sealUV).rgb;
  if (uPurge<2.6 && dot(vFloor,vFloor)<6.917) {
    vec2 cell = floor(vFloor*12.);
    float seed = fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
    float progress = min(uPurge,2.6-uPurge);
    float swap = smoothstep(seed*.32,seed*.32+.06,progress-.14);
    vec2 iconUV = (vec2(5.85,.62)+vFloor*.205)/vec2(9.8,19.6);
    vec3 icon = textureLod(uEtch,iconUV,.1).rgb;
    emblem = mix(emblem,icon,swap);
  }
  engraving += emblem*(1.-smoothstep(2.07,2.17,max(abs(vFloor.x),abs(vFloor.y))));
  float metal = min(engraving.r,1.) * (1.-.48*uAwaken*emblem.r);
  float joint = min(engraving.g,1.);
  float r = length(vFloor);
  float edgeAO = 1.-.67*smoothstep(17.35,19.,r);
  float veins = max(0.,stone.r+.12*polish.r);
  vec3 brass = vec3(.49,.261,.086)*(.86+.64*polish.r);
  vec3 nero = vec3(.011,.016,.030) * (.55 + 1.83*veins);
  nero += vec3(.095,.112,.124)*veins*veins*veins;
  diffuseColor.rgb = mix(nero,brass,metal);
  diffuseColor.rgb *= 1.-joint*.88;
  float wear = .63*stone.r+.37*polish.r;
`;
const reflected = /* glsl */ `
  // Intersect a reflected eye ray with the wall or ceiling. Reproject that
  // point into the central room probe, smudging by the local mineral grain.
  vec3 ray = normalize(vec3(vFloor.x-cameraPosition.x, cameraPosition.y, vFloor.y-cameraPosition.z));
  vec2 ripple = (stone.gb-.5)*.054 + (polish.gb-.5)*.031;
  ray.xz += ripple;
  ray.y = max(.001,ray.y+ripple.y*.49);
  float q = dot(ray.xz,ray.xz);
  float b = dot(vFloor,ray.xz);
  float d = (-b+sqrt(max(0.,b*b+q*(341.2-dot(vFloor,vFloor)))))/max(.0001,q);
  float t = min(max(.1,d),12.4/ray.y);
  vec3 roomDir = vec3(vFloor.x,-.28,vFloor.y)+t*ray;
  float lod = clamp(.98+ray.y*1.65+2.2*wear+2.4*joint+.75*metal,.6,4.);
  vec3 room = textureLod(uRoom,roomDir,lod).rgb;
  room *= 1./.38; // compressed in linear light by notes/floor-bake.mjs
  room *= mix(vec3(.84,.9,1.),vec3(.7,.52,.92),uAwaken);
  vec3 mirror = mix(vec3(.052+.232*pow(1.-min(1.,ray.y),4.)),brass*.68,metal);
  vec3 glint = room*mirror*(1.-.89*joint)*(1.12-.67*wear);
  vec3 lamp = vec3(1.0,.50,.115);
  float ping = max(0.,1.-abs(length(vFloor-uImpulse.xy)-uImpulse.z)*.85)*uImpulse.w;
  float light = engraving.b*(.12+uAwaken*.3) + metal*(ping*.78+.067);
  // The chair is physically constrained to 14.25 m. Light the outer trim
  // under its wheels before it hits that stop, even with the glass cut away.
  if (uPerimeter.z>0. && abs(r-15.)<.8) {
    vec2 gap = vFloor-uPerimeter.xy;
    float nearWheel = max(0.,1.-dot(gap,gap)*.079);
    float strip = 1.-smoothstep(.22,.8,abs(r-15.));
    light += uPerimeter.z * nearWheel*nearWheel*strip*(.089+metal*.81);
  }
  // Bound the sun's hot spot so combat warnings remain readable against it.
  outgoingLight = totalDiffuse + totalSpecular/(1.+11.*totalSpecular);
  outgoingLight = (outgoingLight + glint + lamp*light) * edgeAO;
  if (uAwaken>.001) {
    // A sealed glass cap on a deep cylindrical vault. Intersect a refracted
    // sightline with its wall. Keep the glass specular and emblem on top.
    if (r<2.63) {
      vec2 travel = vFloor-cameraPosition.xz;
      float span = max(.0001,length(travel));
      vec2 axis = travel/span;
      float offset = dot(vFloor,axis);
      float wall = sqrt(max(0.,offset*offset+6.9169-r*r))-offset;
      vec2 rack = vFloor + axis*wall;
      float depth = min(36.,wall*(.18+cameraPosition.y/span));
      float column = atan(rack.x,rack.y)*2.546479;
      vec2 uvBay = fract(vec2(column,depth*.515));
      vec2 rackUV = (vec2(6.54,.31)+uvBay*vec2(2.56,3.2))/vec2(9.8,19.6);
      float blur = clamp(.16*depth+.08*span,.5,4.);
      vec3 bay = textureLod(uEtch,rackUV,blur).rgb;
      float packet = fract(depth*.22+floor(4.*column)*.085+uDataClock*.4);
      float scan = max(0.,1.-abs(packet-.5)*4.);
      vec3 steel = vec3(.035,.053,.138)*bay.g;
      vec3 filigree = vec3(.19,.084,.019)*bay.r;
      vec3 signals = vec3(.094,.068,.28)*bay.b*(.74+.85*scan);
      float fogDepth = depth/(depth+5.);
      vec3 voidTint = mix(vec3(.005,.004,.016),vec3(.055,.021,.081),fogDepth);
      vec3 below = voidTint+(filigree+steel+signals)*(1.-fogDepth);
      if (uPurge<2.6) {
        float sweep = uPurge*8.-depth-2.;
        float zap = 1.-smoothstep(.31,1.3,abs(sweep));
        below += (filigree+signals)*zap*1.7;
        below *= 1.-.66*smoothstep(.52,1.35,sweep)*(1.-smoothstep(1.8,2.6,uPurge));
      }
      float glass = uAwaken*(1.-smoothstep(2.56,2.63,r));
      glass *= 1.-clamp(1.25*metal,0.,1.);
      outgoingLight=mix(outgoingLight,below+.48*glint+.3*outgoingLight,glass);
    }
    // Brief streams of reflected status light between the radial slabs.
    float stream = 1.-min(1.,abs(fract(r*.16-uDataClock*.22)-.5)*5.);
    outgoingLight += uAwaken*joint*vec3(.043,.023,.098)*(.21+.79*stream);
  }
  // REFLECTIONS
`;

export default function build({scene, on, emit, state}) {
  const loaded = {value:0};
  const mapURL = new URL('./marble.jpg',import.meta.url).href;
  let stone, probe;
  const stoneReady = new Promise(resolve=>{
    stone = new THREE.TextureLoader().load(mapURL,()=>{
      loaded.value = 1;
      resolve();
    },undefined,()=>resolve());
  });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  stone.name = 'Midnight vein • Nero';
  const inlay = engraving();
  const faces = [0,1,2,3,4,5].map(i=>new URL('./probe/'+i+'.jpg',import.meta.url).href);
  const probeReady = new Promise(resolve=>{
    probe = new THREE.CubeTextureLoader().load(faces,()=>resolve(),undefined,()=>resolve());
  });
  probe.colorSpace = THREE.SRGBColorSpace;
  probe.name = 'HALCYON • room probe';
  const uniforms = {
    uLoaded:loaded,
    uStone:{value:stone}, uEtch:{value:inlay}, uRoom:{value:probe},
    uAwaken:{value:0}, uDataClock:{value:0}, uPurge:{value:3},
    uPerimeter:{value:new THREE.Vector3()}, uImpulse:{value:new THREE.Vector4(0,0,-20,0)}
  };
  const mat = new THREE.MeshStandardMaterial({roughness:.32,metalness:.18});
  mat.name = 'HALCYON • polished obelisk';
  mat.customProgramCacheKey = ()=>'HALCYON reflected marble';
  mat.onBeforeCompile = shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader = 'varying vec2 vSlab; varying vec2 vFloor;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vSlab = uv; vFloor = position.xz;');
    shader.fragmentShader = declarations + shader.fragmentShader
      .replace('#include <map_fragment>',slab)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = .28+.28*wear+.095*metal;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = .17+.47*metal;')
      .replace('#include <lights_fragment_maps>','')
      .replace('#include <opaque_fragment>',reflected+'\n#include <opaque_fragment>');
  };
  const mesh = new THREE.Mesh(pavement(),mat);
  mesh.receiveShadow = true;
  mesh.name = 'HALCYON • boardroom mosaic';
  scene.add(mesh);
  const pulse = uniforms.uImpulse.value;
  const offStrike = on?.('strike',({x,z,phase,index})=>{
    if (index>0 || !Number.isFinite(x+z)) return;
    pulse.set(x,z,0,phase===2 ? .72 : .48);
  });
  let deleted = false;
  const offHit = on?.('hit',({target,phase,grab,x,z,move})=>{
    if (deleted || target!=='enemy' || phase!==2 || !grab || !(x*x+z*z<=2.63*2.63)) return;
    deleted = true;
    uniforms.uPurge.value = 0;
    emit?.('softDelete',{x,z,move,index:state?.index});
  });
  const offDuel = on?.('duel',()=>{
    pulse.w=0;
    deleted = false;
    uniforms.uPurge.value = 3;
    uniforms.uDataClock.value = 0;
  });
  let phase=1;
  return {
    material:mat,
    ready:Promise.all([probeReady,stoneReady]),
    update(state,dt) {
      const b = state.boss;
      const edge = uniforms.uPerimeter.value;
      edge.z = 0;
      if (state.mode==='fight' && b) {
        const r = Math.hypot(b.x,b.z);
        if (r>12.64) edge.set(15*b.x/r,15*b.z/r,THREE.MathUtils.smoothstep(r,12.64,14.25));
      }
      if (state.phase===2 && phase!==2 && b) pulse.set(b.x,b.z,0,2);
      phase = state.phase;
      if (uniforms.uPurge.value<2.6) uniforms.uPurge.value += dt;
      if (state.reduceFX ?? state.reducedMotion) pulse.w = 0;
      else if (phase===2) uniforms.uDataClock.value += dt;
      uniforms.uAwaken.value = THREE.MathUtils.damp(uniforms.uAwaken.value,phase===2?1:0,4.8,dt);
      if (pulse.w>0) {
        pulse.z += 22*dt;
        pulse.w = Math.max(0,pulse.w-.41*dt);
      }
    },
    dispose() {
      offStrike?.();
      offHit?.();
      offDuel?.();
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mat.dispose();
      probe.dispose();
      inlay.dispose();
      stone.dispose();
    }
  };
}
