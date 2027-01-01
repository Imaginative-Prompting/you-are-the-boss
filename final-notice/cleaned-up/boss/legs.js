// Sterling Voss. Bias-cut plum evening trousers and hand-welted executive loafers.
import * as THREE from 'three';

const TAU = 2 * Math.PI;
const { sin, cos, abs } = Math;
const mix = (a,b,t) => a + (b-a)*t;
const power = (a,n) => Math.sign(a) * abs(a)**n;
const sat = a => Math.min(1,Math.max(0,a));
const tint = hex => new THREE.Color(hex);
const satin = tint(0x271429), braid = tint(0xe0ab61), ink = tint(0x130f19);

// Each strip has a closed circumference and a hand-authored sequence of
// cross sections. Seam vertices are shared for continuous specular highlights.
class Cloth {
  vertices = [];
  indices = [];
  colors = [];
  uv = [];
  bones = [];
  weights = [];
  mask = [];

  constructor(wool) { this.wool=wool; }

  surface(rings, n, sample) {
    const start = this.vertices.length / 3;
    for (let row=0;row<rings.length;row++) {
      for (let j=0;j<n;j++) {
        const [x,y,z,c,l=1,b0,b1,w] = sample(rings[row],TAU*j/n,j,row);
        this.vertices.push(x,y,z);
        this.colors.push(c.r*l,c.g*l,c.b*l);
        this.uv.push(j/n,row/(rings.length-1));
        if (b0 != null) {
          // Store signed lighting weights for a wardrobe change. Leave
          // metal and lining colors untouched.
          this.mask.push(c===this.wool?l:c===satin?-l:0);
          this.bones.push(b0,b1,0,0);
          this.weights.push(1-w,w,0,0);
        }
        if (!row) continue;
        const a = start + (row-1)*n+j, b = start + (row-1)*n+(j+1)%n;
        this.indices.push(a,b,a+n, b,b+n,a+n);
      }
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setIndex(this.indices);
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.vertices,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    if (this.bones.length) {
      g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(this.bones,4));
      g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(this.weights,4));
    }
    g.computeVertexNormals();
    return g;
  }
}

function vertexMaterial(base) {
  const mat = base.clone();
  mat.color.set(0xffffff);
  mat.vertexColors = true;
  return mat;
}

function hip(fabric, plum) {
  // Waist, belt and seat. The waistband underlaps the jacket vent.
  fabric.surface([
    // height, width, depth, finish
    [.742,.123,.115,satin], [.727,.177,.136,plum],
    [.710,.189,.141,plum], [.708,.191,.144,ink],
    [.705,.194,.147,ink], [.674,.198,.156,ink],
    [.671,.195,.154,ink], [.666,.198,.152,satin],
    [.649,.207,.154,plum], [.600,.214,.163,plum],
    [.548,.206,.148,plum], [.514,.183,.131,satin],
    [.495,.155,.114,satin], [.492,0,0,satin],
  ],36,([y,w,d,c],a) => [
    w*power(sin(a),.87),y,-d*power(cos(a),.87),
    c, 1-.3*sat((.652-y)/.09),0,0,0
  ]);
}

// Upper and lower silhouette profiles meet around the kneecap. The last
// number is the blend from the thigh into the shin. Above the knee, a
// negative value denotes the blend into the pelvis.
const cuts = [
  // x   front y,z    back y,z    side radius  blend
  [.114,.622, .118, .574, .113, .061,-1],
  [.115,.673, .071, .514, .073, .093,-1],
  [.115,.699,-.021, .490,-.011, .103,-.87],
  [.116,.703,-.079, .489,-.074, .109,-.65],
  [.118,.699,-.132, .488,-.121, .113,-.35],
  [.119,.703,-.159, .491,-.143, .115,-.18],
  [.120,.693,-.171, .487,-.161, .113,-.10],
  [.122,.696,-.183, .492,-.178, .117,-.05],
  [.125,.689,-.211, .490,-.203, .112,0],
  [.129,.686,-.232, .489,-.230, .110,0],
  [.137,.682,-.285, .490,-.283, .104,0],
  [.144,.675,-.328, .493,-.314, .096,0],
  [.152,.669,-.383, .491,-.342, .091,.015],
  [.161,.663,-.425, .492,-.358, .089,.055],
  [.166,.653,-.473, .484,-.369, .088,.19],
  [.168,.638,-.501, .477,-.380, .087,.32],
  [.170,.612,-.524, .462,-.384, .086,.49],
  [.170,.581,-.535, .449,-.381, .083,.65],
  [.171,.557,-.535, .441,-.382, .081,.77],
  [.171,.535,-.531, .434,-.377, .082,.89],
  [.171,.511,-.534, .420,-.374, .080,.97],
  [.172,.493,-.531, .411,-.369, .081,1],
  [.173,.460,-.532, .397,-.373, .080,1],
  [.175,.418,-.535, .366,-.384, .078,1],
  [.176,.364,-.540, .326,-.403, .074,1],
  [.178,.300,-.544, .274,-.418, .069,1],
  [.180,.255,-.549, .236,-.426, .065,1],
  [.180,.236,-.555, .222,-.426, .067,1],
  [.180,.225,-.551, .216,-.430, .066,1],
  [.180,.219,-.556, .211,-.426, .067,1],
  [.180,.191,-.559, .184,-.430, .067,1],
  [.180,.188,-.556, .181,-.432, .066,1],
  [.180,.189,-.550, .183,-.437, .060,1],
  [.180,.203,-.549, .200,-.440, .055,1],
  [.180,.205,-.495, .205,-.495, .000,1],
];

function trouser(fabric,plum,side) {
  const thigh = side>0 ? 1 : 4, knee = thigh+1;
  fabric.surface(cuts,40, ([x,fy,fz,by,bz,r,bend],a,j,row) => {
    // Extra samples in the side seam for the braid and double satin band.
    const stitch = abs(j-(side>0?10:30));
    const diff = a-(side>0?Math.PI*.5:Math.PI*1.5);
    if (stitch<=3) a -= diff * [0,.81,.7,.56][stitch];
    const d = cos(a), lateral = sin(a), outward = lateral*side;
    const top = sat((fy-.595)/.07), sideFold = 1-d*d;
    const hem = row>=29, lining = row>=32;
    let color = stitch<=1 ? braid : stitch<=3 ? satin : plum;
    if (lining) color = ink;
    // A pressed knife edge down the centre, shallow diagonal break lines
    // above the knee and a pinched fan of cloth behind the hinge.
    let radius = 1 + .053*Math.max(0,d)**110;
    radius += .015*cos(5*a-.26*row)*sideFold;
    const gathers = Math.exp(-(((row-6)/2.7)**2)) + Math.exp(-(((row-20)/2.8)**2));
    const pinch = gathers*sin(1.66*row + outward*2.7 - d*2.6);
    if (!hem) radius += pinch*.036*(1-Math.max(0,d))*(1-.57*Math.max(0,outward));
    const wave = sin(3*a*side+.25*row)*.0025*sideFold;
    const t = .5 + d*radius*.5;
    const y = mix(by,fy,t) + wave*(1-top);
    const z = mix(bz,fz,t) + wave*top;
    const width = r*radius*(1-.034*Math.max(0,-outward));
    const contact = top*sat((-outward-.13)*1.08) + sat((.543-y)*16)*top;
    const shade = (hem?.76:1) * (1-.31*contact-.21*sat((z+.24)*4.6)+.10*pinch);
    return [x*side+lateral*width,y,z,color,shade,thigh,bend<0?0:knee,abs(bend)];
  });
}

const stitches = 40;
const courses = Array.from({length:18},(_,i)=>.207-i*.007);

function hose(fabric,side) {
  const knee=side>0?2:5;
  const start = fabric.vertices.length/3;
  fabric.surface(courses,stitches,(y,a) => {
    const radius = .039+.0014*cos(31*(y-.112))-.009*sat((.129-y)/.03);
    return [side*(.182-(y-.112)*.025)+radius*sin(a),y,
      -.5+(y-.112)*.125-.045*cos(a),ink,1,knee,knee+1,sat((.158-y)/.068)];
  });
  return start;
}

// Tuxedo braid, sock ground, silk, thread, leather tint and weave. Each
// career reward gets its own pattern and a complementary shoe finish.
const looks = {
  [0x562549]: [0x271429,0x29132c,0x702d54,0xe2a355,[1,1,1],'argyle'],
  [0x183b68]: [0x111a32,0x0b1733,0x195283,0xa0cfef,[.48,.78,1.05],'pinstripe'],
  [0x115443]: [0x062029,0x06251e,0x24715c,0xe2b464,[.65,1.12,.68],'scallop'],
  [0x822538]: [0x391323,0x371225,0x8f293b,0xffbf76,[1.46,.72,.62],'herringbone'],
  [0x202338]: [0x0f0f19,0x11121f,0x414659,0xb9bfcf,[.49,.82,.93],'houndstooth'],
  [0xead7b3]: [0x312338,0x241627,0x4f213c,0xffcd81,[.64,.61,.62],'gala']
};

function knit(attr,starts,scheme) {
  const ground=tint(scheme[1]), silk=tint(scheme[2]), thread=tint(scheme[3]);
  const color=new THREE.Color();
  for (let i=0; i<courses.length; i++) {
    const shade=.37+.56*sat((.198-courses[i])*37);
    for (let j=0; j<stitches; j++) {
      const u=TAU*(i+j)/10, v=TAU*(i-j)/10;
      let field, seam;
      switch(scheme[5]) {
        case 'pinstripe':
          field=.5+.5*cos(TAU*j/5);
          seam=j%10===0?.64:j%10===2?.3:0;
          break;
        case 'scallop': {
          const fan=cos(TAU*i/6-1.35*cos(TAU*j/10));
          field=.5+.5*fan;
          seam=.75*sat((fan-.72)*4);
          break;
        }
        case 'herringbone': {
          const zig=(i+abs(j%10-5))%6;
          field=zig<2?1:0;
          seam=zig===3?.65:0;
          break;
        }
        case 'houndstooth':
          field=(((i>>1)+(j>>1))%2===0) !== ((i+j)%4===0)?1:0;
          seam=(i+j)%8===1?.24:0;
          break;
        case 'gala':
          field=.46+.34*cos(TAU*j/4);
          seam=i===5||i===7||i===9?.73:0;
          break;
        default: {
          const a=cos(u), b=cos(v);
          field=sat(.5+.85*(a+b));
          seam=.78*Math.pow(Math.max(0,a,b),7);
        }
      }
      color.copy(ground).lerp(silk,field).lerp(thread,seam).multiplyScalar(shade);
      const k=i*stitches+j;
      attr.setXYZ(starts[0]+k,color.r,color.g,color.b);
      attr.setXYZ(starts[1]+k,color.r,color.g,color.b);
    }
  }
}

function wardrobe(attr,mask,starts,cordovan) {
  let last;
  return (hex=0x562549) => {
    if (hex===last) return;
    last=hex;
    const scheme=looks[hex] || looks[0x562549];
    const wool=tint(hex), stripe=tint(scheme[0]);
    for (let i=0; i<mask.length; ++i) {
      if (!mask[i]) continue;
      const c=mask[i]<0?stripe:wool, l=abs(mask[i]);
      attr.setXYZ(i,c.r*l,c.g*l,c.b*l);
    }
    knit(attr,starts,scheme);
    cordovan.color.setRGB(...scheme[4]);
    attr.needsUpdate=true;
  };
}

const sole = tint(0x150f1b), midsole = tint(0x5d3227);
const vamp = tint(0x2b1521), heel = tint(0x130e1a), strap = tint(0x451e2c);
const white = tint(0xffffff);

// Each station follows the last from heel to toe. Warm cordovan over
// lacquered stacked soles. Flatten the instep, turn the toe gently inward.
const last = [
  // z,   half-width, sole underside, welt, upper
  [ .075, .000, .042,.061,.121],
  [ .072, .018, .042,.061,.133],
  [ .064, .036, .042,.061,.139],
  [ .051, .047, .042,.061,.144],
  [ .032, .052, .042,.061,.141],
  [ .001, .052, .042,.061,.130],
  [-.033, .049, .042,.061,.126],
  [-.044, .048, .042,.061,.133],
  [-.054, .048, .042,.061,.146],
  [-.072, .049, .041,.060,.149],
  [-.088, .051, .037,.056,.139],
  [-.101, .055, .031,.051,.130],
  [-.116, .059, .023,.045,.118],
  [-.129, .062, .018,.040,.107],
  [-.145, .064, .016,.038,.099],
  [-.166, .065, .016,.038,.094],
  [-.184, .063, .016,.038,.090],
  [-.199, .059, .017,.039,.087],
  [-.213, .052, .019,.041,.084],
  [-.224, .044, .022,.044,.080],
  [-.233, .030, .025,.047,.074],
  [-.238, .017, .027,.049,.068],
  [-.240, .000, .028,.050,.061],
];
const center = (z,side) => -side*.011*sat((-z-.135)/.091);
function loafer(side) {
  const leather = new Cloth();
  const metal = new Cloth();

  // The upper and the saddle band have a different section at every station.
  const surface = ([z,w,b,h,top],a,edge=0) => {
    const c = cos(a);
    const x = center(z,side)+power(sin(a),c>0?.79:.34)*(w*.905+edge);
    const y = mix(h-.005,top+edge,
      c>=0 ? .23+.77*c**.86 : .23*Math.max(0,1+3.1*c));
    return [x,y,z];
  };
  leather.surface(last,28,(station,a,j,i) => {
    const c = i<7 ? heel : vamp;
    const yShade = .69+.34*cos(a);
    return [...surface(station,a),c,yShade];
  });
  leather.surface(last.slice(9,14),28,(station,a,j,i) => [
    ...surface(station,a,i===0||i===4?.002:.004),
    i===0||i===4 ? heel : strap,
    .84+.14*cos(a)
  ]);

  // Stop the upper from clipping the sock with a padded elliptical collar.
  leather.surface([
    [.051,.067,-.018,heel], [.052,.067,-.006,vamp],
    [.050,.066,0,strap], [.046,.062,.002,strap],
    [.042,.057,-.001,heel], [.041,.053,-.013,ink]
  ],28,([w,d,lift,c],a) => {
    const z = .002-d*cos(a);
    return [-w*sin(a),.133+.014*cos(2*a)+lift,z,c];
  });

  // Loafers have a dark outer wall, fine stacked leather and a champagne welt.
  const layers = [
    [0,.92,sole], [.08,1,sole], [.36,1,sole], [.43,1,midsole],
    [.56,1,midsole], [.67,1,heel], [.74,1,heel], [.98,.985,heel],
    [1,.934,sole]
  ];
  function soleSurface(dst, layers) {
    dst.surface(last, layers.length*2,([z,w,b,h],a,j) => {
      const s = j<layers.length ? 1:-1;
      const [t,width,c] = layers[s>0 ? layers.length-j-1:j-layers.length];
      return [center(z,side)+s*w*width,mix(b,h,t),z,c];
    });
  }
  soleSurface(leather,layers);
  // Brass inlays follow the outer two curves, staying inside at the web.
  for (const sideEdge of [-1,1]) {
    metal.surface(last,4,([z,w,b,h],a) => [
      center(z,side)+w*sideEdge*1.001+.0011*sin(a),mix(b,h,.78)+.0016*cos(a),z,white
    ]);
  }

  // Leather stack under the heel, tapered and chamfered at the floor.
  leather.surface([
    [.043,.050,.057,midsole], [.040,.050,.057,heel],
    [.037,.050,.057,midsole], [.033,.049,.056,heel],
    [.028,.049,.056,midsole], [.024,.048,.056,heel],
    [.022,.048,.056,sole], [.016,.047,.056,sole],
    [.015,.045,.054,sole], [.015,0,0,sole]
  ],22,([y,w,d,c],a) => [w*power(sin(a),.65),y,.015-d*power(cos(a),.59),c]);

  // Corporate insignia doubles as a faceted gold clasp on the saddle.
  const clasp = (x,h,depth) => {
    const z = -.101+h;
    const i = last.findIndex(station=>station[0]<z);
    const a = last[i-1], b = last[i];
    const t = (z-a[0])/(b[0]-a[0]);
    const u = (x / (.905*mix(a[1],b[1],t)+.004));
    const high = .23 + .77*(1-abs(u)**(2/.79))**.43;
    const y = mix(mix(a[3],b[3],t)-.005,mix(a[4],b[4],t)+.004,high);
    return [x,y+.0013+depth,z];
  };
  emblem(metal,clasp,.041);
  apron(leather,surface);
  tread(metal,leather,side);
  return [leather.geometry(),metal.geometry()];
}

// Stamped gold diamond and three stepped feather bars. The local frame
// maps the same mark to the curve of the shoe and the face of the belt.
function emblem(dst,frame,r) {
  function relief(cx,cy,w,h,angle,pointed) {
    const a = cos(angle), b = sin(angle);
    dst.surface([[.12,0],[.12,.78],[.074,1],[-.07,1]],pointed?4:8,([depth,scale],theta) => {
      const u = -w*scale*power(sin(theta),pointed?1:.38);
      const v = h*scale*power(cos(theta),pointed?1:.38);
      return [...frame((cx+u*a-v*b)*r,(cy+u*b+v*a)*r,depth*r),white];
    });
  }
  relief(0,0,.255,.40,0,true);
  for (const s of [-1,1]) for (let i=0;i<3;i++) {
    const len = .40-i*.064;
    relief((.22+len)*s,.117-i*.163,len,.064,.26*s,false);
  }
}

// Rolled apron seam. Follow the actual last over the toe, with the turn
// forming a single continuous raised edge across both quarters.
function apron(leather,surface) {
  const path = [];
  const side = [[12,.88],[13,.89],[14,.91],[15,.89],[16,.84],[17,.78],[18,.66],[19,.46]];
  for (const [i,a] of side) path.push(surface(last[i],-a));
  path.push(surface(last[19],-.23),surface(last[19],0),surface(last[19],.23));
  for (const [i,a] of side.reverse()) path.push(surface(last[i],a));
  const positions=path.map(p=>new THREE.Vector3(...p));
  const frames=positions.map((point,i)=>{
    const t=new THREE.Vector3().subVectors(positions[Math.min(i+1,path.length-1)],positions[Math.max(0,i-1)]).normalize();
    const binormal = t.clone().cross(new THREE.Vector3(0,1,0)).normalize();
    return [point,binormal,binormal.clone().cross(t)];
  });
  const edge = tint(0x562936);
  leather.surface(frames,8,([origin,axis,normal],a,j) => {
    const p=origin.clone().addScaledVector(axis,.0025*sin(a)).addScaledVector(normal,.0021*cos(a));
    return [p.x,p.y,p.z,j===0?edge:j===1||j===7?vamp:heel];
  });
}

// Underfoot joke for a low angle during Spin-Off. Same metal draw as the
// welt. Coordinates run left-to-right as seen from the receiving end.
function tread(metal,leather,side) {
  function bar(dst,y,x,z,endX,endZ,w,color) {
    const dx=endX-x, dz=endZ-z, s=.5*w/Math.hypot(dx,dz);
    const a=dst.vertices.length/3;
    dst.vertices.push(x+dz*s,y,z-dx*s, endX+dz*s,y,endZ-dx*s,
      endX-dz*s,y,endZ+dx*s, x-dz*s,y,z+dx*s);
    for (let i=0;i<4;i++) {
      dst.colors.push(color.r,color.g,color.b);
      dst.uv.push(0,0);
    }
    dst.indices.push(a,a+1,a+2,a,a+2,a+3);
  }
  const stroke=[
    [0,0,0,5],[0,0,2.8,0],[0,2.2,2.3,2.2],           // F
    [4,0,6.5,0],[5.25,0,5.25,5],[4,5,6.5,5],         // I
    [8,0,8,5],[8,0,10.4,0],[10.4,0,11,.7],[11,.7,11,1.8],
    [11,1.8,10.4,2.4],[10.4,2.4,8,2.4],[9,2.4,11,5], // R
    [12.6,0,12.6,5],[12.6,0,15.3,0],[12.6,2.4,15,2.4],[12.6,5,15.3,5],
    [17,0,17,5],[17,0,19,0],[19,0,20,1],[20,1,20,4],[20,4,19,5],[19,5,17,5],
  ];
  const x0=center(-.165,side), unit=.00475;
  for (const [x,z,u,v] of stroke) {
    const len = Math.hypot(u-x,v-z), sx=(u-x)*.26/len, sz=(v-z)*.26/len;
    bar(metal,.0153,x0+(10-x+sx)*unit,-.165+(z-2.5-sz)*unit,
      x0+(10-u-sx)*unit,-.165+(v-2.5+sz)*unit,.0032,white);
  }
  for (let i=0;i<5;i++) for (const s of [1,-1]) {
    const z = .051 - .014*i;
    bar(leather,.0143,0,z,.036*s,z-.013,.005,midsole);
  }
}

export function build(rig,m) {
  const fabric = new Cloth(m.plum.color);
  const socks = [];
  hip(fabric,m.plum.color);
  for (const side of [-1,1]) {
    trouser(fabric,m.plum.color,side);
    socks.push(hose(fabric,side));
  }
  const geometry = fabric.geometry().translate(0,-.60,0);
  const garment = new THREE.SkinnedMesh(geometry,vertexMaterial(m.plum));
  garment.name = 'Bias cut';
  rig.hips.add(garment);
  rig.hips.updateWorldMatrix(true,true);
  garment.bind(new THREE.Skeleton([
    rig.hips,rig.lThigh,rig.lKnee,rig.lAnkle,
    rig.rThigh,rig.rKnee,rig.rAnkle
  ]));
  // Covers the full kick envelope in hip space. Avoid a CPU skinning
  // pass to infer bounds from the first visible frame.
  garment.boundingSphere = new THREE.Sphere(new THREE.Vector3(0,-.17,-.27),1.04);

  const gold = new Cloth();
  emblem(gold,(x,y,d)=>[x,y,-d],.061);
  const buckle = new THREE.Mesh(gold.geometry(),m.lightGold);
  buckle.position.set(0,.09,-.158);
  rig.hips.add(buckle);

  const cordovan = vertexMaterial(m.leather);
  cordovan.roughness=.255;
  const recolor=wardrobe(geometry.attributes.color,new Float32Array(fabric.mask),socks,cordovan);
  recolor();
  rig.dyers.push(recolor);
  for (const [ankle,side] of [[rig.lAnkle,1],[rig.rAnkle,-1]]) {
    const [shoe,detail] = loafer(side);
    const upper = new THREE.Mesh(shoe,cordovan);
    const inlay = new THREE.Mesh(detail,m.lightGold);
    upper.position.y = inlay.position.y = -.112;
    ankle.add(upper,inlay);
  }
}
