// The Elysian • HALCYON's executive seat. Coordinates in local metres.
// Base and swivel are separate assemblies so the seat can spin on its own shaft.
import * as T from 'three';
import { sealGeometry } from './seal.js';

const TAU = Math.PI * 2;
const gold=0xebb965, champagne=0xffdf97, bronze=0xa46936, patina=0x6b4123;
const ink=0x121425, hide=0x242237, piping=0x423049, rubber=0x11101a, steel=0x858297;
const cache = new Map();
function tint(hex) {
  if (!cache.has(hex)) cache.set(hex,new T.Color(hex));
  return cache.get(hex);
}

// One indexed buffer per surface finish. Bake material shades at fabrication.
class Batch {
  p=[]; c=[]; i=[]; patches=[];
  point(x,y,z,hex,strength=1) {
    this.p.push(x,y,z);
    const c = tint(hex);
    this.c.push(c.r*strength,c.g*strength,c.b*strength);
  }
  strips(rows,cols,make,wrap=true,reverse=false) {
    const start=this.p.length/3;
    for(let r=0;r<rows;r++) for(let j=0;j<cols;j++) {
      make(r,j);
      if(!r||(!wrap&&j===cols-1)) continue;
      const a=start+(r-1)*cols+j,b=a+cols,c=b+(j===cols-1?1-cols:1),d=c-cols;
      if(reverse) this.i.push(a,c,b,a,d,c);
      else this.i.push(a,b,c,a,c,d);
    }
  }
  // A rounded horizontal contour lofted through a sequence of stations.
  upholstery(rows,per=5) {
    const n=per+1;
    this.strips(rows.length,4*n,(r,j)=>{
      const [y,x,z,w,d,fillet,color]=rows[r];
      const a=Math.floor(j/n)*Math.PI*.5+(j%n)/per*Math.PI*.5;
      this.point(x+(j>=n&&j<3*n?-1:1)*(w-fillet)+Math.cos(a)*fillet,y,
        z+(j>=2*n?-1:1)*(d-fillet)+Math.sin(a)*fillet,color);
    });
  }
  // Turn a continuous profile on a vertical lathe.
  turn(rows,n=20) {
    this.strips(rows.length,n,(i,j)=>{
      const [height,radius,color]=rows[i],a=j*TAU/n;
      this.point(radius*Math.cos(a),height,radius*Math.sin(a),color);
    });
  }
  // Chamfered beams along a 3D path. 'right' remains perpendicular to the path.
  sweep(path,right,reverse=false) {
    const x=new T.Vector3(...(right||[1,0,0])).normalize();
    const panelNormal=new T.Vector3(0,-.109,1);
    const y=new T.Vector3(),t=new T.Vector3();
    const section=[[1,.49],[.76,1],[-.76,1],[-1,.49],[-1,-.49],[-.76,-1],[.76,-1],[1,-.49]];
    this.strips(path.length,8,(i,j)=>{
      const [px,py,pz,w,h,color]=path[i];
      if(!j) {
        const s=path[Math.max(i-1,0)],e=path[Math.min(i+1,path.length-1)];
        t.set(e[0]-s[0],e[1]-s[1],e[2]-s[2]).normalize();
        if(!right) x.crossVectors(t,panelNormal).normalize();
        y.crossVectors(x,t).normalize();
      }
      const u=w*section[j][0],v=h*section[j][1];
      this.point(px+x.x*u+y.x*v,py+x.y*u+y.y*v,pz+x.z*u+y.z*v,color,j===0||j===3?1.21:j===4||j===7?.8:1);
    },true,reverse);
  }
  finish(parent,material,name,instances=0) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    // A quilt's highlights should not follow the mesh triangulation.
    const pos=g.getAttribute('position'),norm=g.getAttribute('normal');
    const u=new T.Vector3(),v=new T.Vector3(),tmp=new T.Vector3();
    for(const {start,rows,cols} of this.patches) {
      for(let r=1;r<rows-1;r++) for(let j=1;j<cols-1;j++){
        const i=start+r*cols+j;
        u.fromBufferAttribute(pos,i+1).sub(tmp.fromBufferAttribute(pos,i-1));
        v.fromBufferAttribute(pos,i+cols).sub(tmp.fromBufferAttribute(pos,i-cols));
        tmp.crossVectors(u,v).normalize();
        norm.setXYZ(i,tmp.x,tmp.y,tmp.z);
      }
    }
    const mesh=instances?new T.InstancedMesh(g,material,instances):new T.Mesh(g,material);
    mesh.name=name;
    mesh.userData.dynamic=true;
    parent.add(mesh);
    return mesh;
  }
}

// Five low, raked spokes in two finishes and a stepped pneumatic column.
function pedestal(metal,black) {
  black.turn([
    [.114,.002,ink],[.114,.085,rubber],[.124,.095,ink],[.171,.091,ink],
    [.18,.077,hide],[.19,.073,ink],[.196,.058,ink],[.24,.055,ink],
    [.246,.049,hide],[.25,.04,ink],[.25,0,ink]
  ]);
  metal.turn([
    [.123,.094,bronze],[.127,.1,gold],[.138,.102,champagne],[.151,.1,gold],
    [.158,.086,patina],[.171,.082,patina],[.176,.089,gold],[.186,.085,champagne],
    [.19,.074,gold],[.197,.066,bronze],[.211,.065,gold],[.215,.057,champagne],
    [.222,.052,bronze],[.235,.053,patina],[.244,.055,gold],[.25,.051,champagne],
    [.254,.037,steel],[.265,.036,steel],[.373,.036,steel],[.387,.028,bronze],
    [.391,0,patina]
  ]);
  for(let i=0;i<5;i++) {
    const a=i*TAU/5, x=Math.sin(a), z=Math.cos(a), side=[z,0,-x];
    const spoke=r=>r.map(([d,y,...data])=>[x*d,y,z*d,...data]);
    metal.sweep(spoke([
      [.06,.155,.065,.025,patina],[.111,.152,.049,.025,bronze],
      [.151,.15,.038,.022,champagne],[.282,.14,.024,.015,gold],
      [.338,.13,.025,.015,gold],[.368,.122,.024,.017,champagne],
      [.389,.116,.012,.01,bronze],[.392,.116,.001,.001,patina]
    ]),side);
    black.sweep(spoke([
      [.084,.175,.032,.005,ink],[.129,.17,.023,.01,hide],[.284,.153,.012,.006,ink],
      [.344,.143,.012,.005,ink],[.364,.14,.004,.001,rubber]
    ]),side);
    const rows=[[.082,.017,patina],[.103,.017,bronze],[.106,.025,gold],[.12,.025,champagne],[.126,.022,bronze]];
    metal.strips(rows.length,10,(r,j)=>{
      const t=j*TAU/10,[y,d,col]=rows[r];
      metal.point(.36*x+d*Math.cos(t),y,.36*z+d*Math.sin(t),col);
    });
  }
}

function cushion(metal,black) {
  // Upper sleeve overlaps the piston even at the top of the winding motion.
  metal.turn([
    [-.239,.042,patina],[-.235,.05,gold],[-.225,.052,champagne],
    [-.219,.05,bronze],[-.209,.056,bronze],[-.201,.07,gold],
    [-.195,.086,champagne],[-.18,.093,gold],[-.175,.093,bronze]
  ]);
  black.turn([
    [-.18,.085,ink],[-.175,.11,hide],[-.16,.112,ink],[-.156,.108,ink]
  ]);
  // Palm-height black tilt lever, with a chamfered thumb paddle.
  metal.sweep([
    [-.106,-.177,0,.012,.011,bronze],[-.146,-.155,0,.012,.012,gold],
    [-.223,-.16,.001,.009,.011,champagne],[-.257,-.174,-.009,.008,.009,gold],
    [-.27,-.173,-.018,.009,.008,bronze]
  ],[0,0,1]);
  black.upholstery([
    [-.191,-.278,-.047,.014,.038,.011,ink],[-.18,-.279,-.05,.021,.054,.015,hide],
    [-.171,-.279,-.05,.022,.054,.015,ink],[-.165,-.279,-.05,.016,.045,.011,hide],
    [-.164,-.279,-.05,0,0,0,ink]
  ],3);
  black.upholstery([
    [-.169,0,0,.082,.082,.06,rubber],[-.161,0,0,.178,.192,.06,ink],
    [-.137,0,0,.245,.238,.07,hide],[-.115,0,0,.294,.26,.072,ink],
    [-.097,0,0,.305,.278,.068,rubber],[-.087,0,0,.311,.28,.066,ink]
  ]);
  metal.upholstery([
    [-.124,0,0,.268,.247,.064,patina],[-.114,0,0,.299,.271,.07,bronze],
    [-.108,0,0,.313,.284,.076,gold],[-.096,0,0,.321,.293,.078,champagne],
    [-.091,0,0,.323,.294,.078,gold],[-.084,0,0,.308,.283,.068,patina]
  ]);
  black.upholstery([
    [-.096,0,0,.298,.27,.068,rubber],[-.085,0,0,.325,.299,.062,ink],
    [-.073,0,0,.332,.306,.06,hide],[-.058,0,0,.332,.31,.062,ink],
    [-.055,0,0,.329,.307,.062,rubber],[-.051,0,0,.334,.31,.063,piping],
    [-.048,0,0,.331,.309,.064,ink],[-.031,0,0,.33,.303,.064,hide],
    [-.013,0,0,.317,.291,.07,hide],[-.003,0,0,.294,.27,.082,hide],
    [0,0,0,.243,.212,.09,hide],[-.004,0,0,.11,.102,.08,ink],[-.005,0,0,.001,.001,0,ink]
  ]);
  for(const s of [-1,1]) {
    const x=.335*s;
    metal.sweep([
      [.266*s,-.113,-.105,.028,.019,bronze],[.303*s,-.092,-.115,.026,.017,gold],
      [.32*s,-.054,-.125,.023,.013,champagne],[x,-.013,-.139,.02,.013,gold],
      [x,.112,-.158,.019,.011,bronze],[x,.143,-.173,.022,.014,gold],
      [x,.166,-.197,.025,.017,champagne],[x,.177,-.213,.029,.018,bronze]
    ],[1,0,0]);
    metal.sweep([
      [.304*s,-.085,.128,.022,.025,bronze],[x,.004,.125,.022,.021,gold],
      [x,.127,.091,.017,.014,champagne],[x,.148,.07,.021,.015,gold],
      [x,.162,.036,.029,.015,bronze],[x,.167,-.013,.031,.012,patina]
    ],[1,0,0]);
    metal.upholstery([
      [.165,x,-.043,.029,.157,.025,patina],[.175,x,-.047,.043,.186,.031,bronze],
      [.18,x,-.047,.046,.198,.036,gold],[.189,x,-.047,.046,.202,.038,champagne],
      [.195,x,-.047,.038,.188,.03,bronze]
    ],3);
    black.upholstery([
      [.186,x,-.048,.041,.19,.032,rubber],[.194,x,-.048,.048,.2,.039,hide],
      [.201,x,-.048,.05,.203,.037,ink],[.204,x,-.048,.051,.204,.037,piping],
      [.207,x,-.048,.05,.203,.037,ink],[.219,x,-.048,.047,.197,.033,hide],
      [.229,x,-.048,.034,.183,.03,hide],[.231,x,-.048,.001,.001,0,hide]
    ],4);
  }
}

// Lower, tapered shoulder line leaves room for a readable silhouette.
function taper(part,start=0) {
  for(let j=start;j<part.p.length;j+=3) {
    const y=Math.max(0,part.p[j+1]);
    part.p[j]*=.98-.10*T.MathUtils.smoothstep(y,0,.49);
    part.p[j+1]-=.119*y;
    part.p[j+2]-=.109*.119*y;
  }
}
// Tufted back and continuous inlaid metal arch.
function royalBack(metal,black) {
  const firstMetal=metal.p.length,firstHide=black.p.length;
  const spine=y=>.27+y*.109;
  const leather=[
    [-.060,.189,.04,rubber],[-.029,.235,.077,ink],[.013,.262,.079,hide],
    [.071,.268,.082,hide],[.162,.252,.085,ink],[.323,.239,.077,hide],
    [.473,.26,.072,hide],[.58,.28,.069,hide],[.639,.275,.068,ink],
    [.688,.256,.069,piping],[.721,.233,.068,hide],[.749,.211,.063,hide],
    [.76,.187,.053,hide],[.765,.166,.035,ink],[.766,0,0,ink]
  ];
  black.upholstery(leather.map(([y,w,d,col])=>[y,0,spine(y)-.021,w,d,Math.min(d*.86,.055),col]));
  // Real relief at the stitch intersections catches moving reflected light.
  // Keep both long edges well below the surrounding bullion.
  const seams=black.i.length;
  black.patches.push({start:black.p.length/3,rows:49,cols:37});
  black.strips(49,37,(r,j)=>{
    const a=j/36,b=r/48,y=.046+.681*b;
    const edge=Math.min(a,1-a,b,1-b);
    const x=(a*2-1)*(.213+.018*Math.sin((b-.4)*7)+.018*(1-b));
    const u=(a-.5)*Math.PI*3,v=(b-.5)*Math.PI*4;
    const bevel=Math.abs(Math.sin(u-v)*Math.sin(u+v));
    const relief=.016*Math.pow(bevel,.64);
    const shade=.61+.46*Math.sqrt(bevel);
    const z=spine(y)+.069+relief-.014*(2*a-1)**2-.024*Math.max(0,1-edge*25);
    black.point(x,y,z,hide,shade);
  },false,true);
  // Orient each diagonal along the seam to smooth the shadow on both slopes.
  for(let i=seams;i<black.i.length;i+=6) {
    const a=black.i[i],b=black.i[i+2],c=black.i[i+1],d=black.i[i+4];
    const p=black.p;
    if(p[3*a+2]+p[3*c+2]>p[3*b+2]+p[3*d+2]) {
      black.i[i+1]=d; black.i[i+3]=b;
    }
  }
  // Gilt tacks sunk in the pinched diamond intersections.
  for(let i=-3;i<=3;i++) for(let j=-2;j<=2;j++) {
    if((i+j)%2!==0||(Math.abs(i)<=1&&Math.abs(j)<2)||(i===-2&&!j)) continue;
    const a=j/6+.5,b=i/8+.5,y=.046+.681*b;
    const x=(a*2-1)*(.213+.018*Math.sin((b-.4)*7)+.018*(1-b));
    const z=spine(y)+.069-.014*(2*a-1)**2;
    metal.strips(3,8,(k,l)=>{
      const ang=l*TAU/8,r=[.006,.006,.0002][k];
      metal.point(x+r*Math.cos(ang),y+r*Math.sin(ang),z+[-.002,.0035,.005][k],k===2?champagne:bronze);
    },true,true);
  }
  // One continuous gold arcade. A shallow lacquer inset follows its crown.
  const arc=[
    [.199,-.07,-.055,.032,.022,patina],[.232,-.037,.009,.028,.022,bronze],
    [.252,.001,.025,.026,.025,gold],[.259,.062,.028,.023,.026,champagne],
    [.254,.114,.028,.023,.027,gold],[.248,.177,.028,.022,.027,gold],
    [.24,.24,.027,.023,.027,bronze],[.239,.29,.027,.023,.027,gold],
    [.244,.366,.028,.024,.028,gold],[.255,.425,.032,.023,.028,champagne],
    [.268,.474,.032,.023,.028,gold],[.287,.547,.028,.023,.026,gold],
    [.292,.58,.026,.023,.026,gold],[.293,.61,.022,.023,.026,gold],
    [.291,.637,.021,.023,.027,champagne],[.284,.663,.02,.024,.028,gold],
    [.27,.689,.02,.024,.029,gold],[.25,.711,.022,.024,.03,champagne],
    [.226,.731,.026,.023,.029,gold],[.203,.744,.027,.023,.027,gold],
    [.174,.754,.03,.022,.026,gold],[.141,.76,.03,.021,.026,gold],
    [.108,.763,.03,.021,.026,champagne],[.063,.765,.03,.021,.026,gold],
    [0,.765,.03,.021,.026,gold]
  ];
  const rail=arc.concat(arc.slice(0,-1).reverse().map(([x,...d])=>[-x,...d]))
    .map(([x,y,z,...d])=>[x,y,spine(y)+z,...d]);
  metal.sweep(rail);
  black.sweep(rail.slice(1,-1).map(([x,y,z,w,d])=>[x,y-.002,z+d*.98,w*.45,.004,ink]));
  for(const s of [-1,1]) {
    const bar=a=>a.map(([x,y,z,...dim])=>[s*x,y,spine(y)+z,...dim]);
    // Narrow bead around the fan.
    metal.sweep(bar([
      [.038,.012,.068,.003,.004,patina],[.18,.052,.065,.004,.005,gold],
      [.221,.099,.066,.005,.006,gold],[.214,.218,.068,.005,.006,champagne],
      [.208,.291,.07,.005,.006,bronze],[.214,.39,.07,.005,.006,champagne],
      [.243,.528,.071,.005,.006,gold],[.249,.624,.069,.006,.007,champagne],
      [.215,.685,.068,.005,.006,gold],[.152,.727,.065,.005,.005,bronze],
      [.064,.742,.054,.003,.003,patina]
    ]));
    // Three bevel-edged feathers, keyed to the organization's crest.
    for(let k=0;k<3;k++) {
      const off=k*.031,h=.008*k;
      const dark=k===2?bronze:gold;
      metal.sweep(bar([
        [.014+off*.9,-.018+h,.026,.013,.018,patina],
        [.031+off*1.24,.027+h,.067,.011,.013,bronze],
        [.06+off*1.27,.058+h,.087,.011,.009,dark],
        [.103+off*1.23,.116+h,.092,.011,.008,champagne],
        [.131+off*1.02,.17+h,.089,.009,.008,dark],
        [.152+off*.78,.236+h,.086,.006,.006,bronze],
        [.16+off*.65,.294+h,.078,.0004,.001,gold]
      ]));
    }
  }
  // Heel and lumbar support. Tied into the seat pan so it reads from below, too.
  metal.sweep([
    [0,-.125,.137,.057,.026,patina],[0,-.119,.239,.079,.025,gold],
    [0,-.083,.291,.092,.021,bronze],[0,-.017,.33,.096,.029,champagne],
    [0,.034,.35,.082,.021,bronze],[0,.086,.367,.059,.014,gold],
    [0,.126,.374,.023,.008,champagne],[0,.162,.376,.001,.001,bronze]
  ],[1,0,0]);
  black.sweep([
    [0,-.126,.228,.05,.016,rubber],[0,-.085,.308,.066,.021,ink],
    [0,-.012,.357,.067,.013,ink],[0,.031,.369,.058,.012,hide],
    [0,.078,.378,.041,.009,ink],[0,.118,.384,.001,.001,rubber]
  ],[1,0,0]);
  taper(metal,firstMetal);
  taper(black,firstHide);
}

// The five casters share two draws. A wheel follows the direction of travel,
// so rolling sideways turns the wheels beneath the independently swiveling seat.
function casters(rig,brass,leather) {
  const rim=new Batch(),tyre=new Batch();
  function revolved(part,rows,segments=14) {
    part.strips(rows.length,segments,(r,j)=>{
      const [x,radius,color]=rows[r], t=TAU*j/segments;
      part.point(x,radius*Math.cos(t),radius*Math.sin(t),color);
    },true,true);
  }
  for(const sign of [-1,1]) {
    const side=stations=>{
      const result=stations.map(([x,d,col])=>[x*sign,d,col]);
      return sign<0?result.reverse():result;
    };
    revolved(tyre,side([
      [.004,.011,rubber],[.004,.04,ink],[.008,.048,hide],[.023,.048,ink],
      [.028,.043,rubber],[.028,.023,rubber],[.029,0,rubber]
    ]));
    revolved(rim,side([
      [.027,.038,bronze],[.03,.037,champagne],[.031,.031,gold],
      [.029,.028,patina],[.03,.013,bronze],[.034,.011,champagne],
      [.035,0,gold]
    ]));
    for(let i=0;i<3;i++) {
      const ang=TAU*i/3,y=Math.cos(ang),z=Math.sin(ang);
      rim.sweep([
        [sign*.031,y*.01,z*.01,.001,.002,bronze],
        [sign*.032,y*.014,z*.014,.002,.003,gold],
        [sign*.031,y*.029,z*.029,.001,.001,champagne]
      ],[1,0,0]);
    }
  }
  const rims=rim.finish(rig.base,brass,'Sunburst hubs',5);
  const tyres=tyre.finish(rig.base,leather,'Twin trucks',5);
  const pose=new T.Object3D();
  const motion=Array.from({length:5},(_,i)=>{
    const a=TAU*i/5;
    return {x:.36*Math.sin(a),z:.36*Math.cos(a),angle:a+.89,roll:a};
  });
  rig.casters=motion.map((_,i)=>{
    const contact=new T.Object3D();
    contact.name='Caster contact '+i;
    rig.base.add(contact);
    return contact;
  });
  let lastYaw,lastX,lastZ;
  function roll(dt=0) {
    // Sample actual displacement, including lunges, knockback, hit stop, pivots
    // and wall collisions. Never turn a cut to the next duel into a wheelspin.
    const yaw=rig.root.rotation.y+rig.base.rotation.y;
    const {x,z}=rig.root.position;
    const dx=x-(lastX??x),dz=z-(lastZ??z),delta=yaw-(lastYaw??yaw);
    lastYaw=yaw; lastX=x; lastZ=z;
    const rate=dt>0&&dt<.25&&dx*dx+dz*dz<3 ? 1/dt : 0;
    const omega=rate*Math.atan2(Math.sin(delta),Math.cos(delta));
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const forwardX=rate*(c*dx-s*dz)/1.6,forwardZ=rate*(s*dx+c*dz)/1.6;
    for(let i=0;i<5;i++){
      const a=motion[i];
      const dx=forwardX+a.z*omega,dz=forwardZ-a.x*omega;
      const speed=Math.hypot(dx,dz);
      if(speed>.01) {
        const d=Math.atan2(-dx,-dz)-a.angle;
        a.angle+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*(11+speed*8)));
        a.roll+=dt*(dx*Math.sin(a.angle)+dz*Math.cos(a.angle))/.048;
      }
      pose.position.set(a.x+.007*Math.sin(a.angle),.048,a.z+.007*Math.cos(a.angle));
      rig.casters[i].position.set(pose.position.x,0,pose.position.z);
      rig.casters[i].rotation.y=a.angle;
      pose.rotation.set(a.roll,a.angle,0,'YXZ');
      pose.updateMatrix();
      rims.setMatrixAt(i,pose.matrix);
      tyres.setMatrixAt(i,pose.matrix);
    }
    rims.instanceMatrix.needsUpdate=tyres.instanceMatrix.needsUpdate=true;
  }
  roll();
  return roll;
}

// The shoulder bolsters are the two folded wings of the second form. Eight
// recessed jewels in the back keep a quiet record of the people who have left.
function bolsters(rig,metal,black) {
  const contour=[
    // height above the cushion, center, depth, half-width and half-depth
    [.104,.196,.267,.006,.008],
    [.164,.213,.26,.025,.036],
    [.219,.229,.262,.039,.049],
    [.292,.246,.269,.049,.056],
    [.358,.266,.279,.054,.062],
    [.416,.28,.287,.055,.066],
    [.474,.294,.298,.055,.068],
    [.532,.305,.307,.052,.068],
    [.562,.315,.309,.048,.064],
    [.597,.326,.31,.041,.057],
    [.625,.337,.312,.032,.049],
    [.65,.349,.313,.022,.039],
    [.666,.359,.312,.013,.025],
    [.68,.366,.314,.0001,.0001]
  ];
  const tally=new Batch();
  for(const s of [-1,1]) {
    metal.upholstery(contour.map(([y,x,z,w,d],i)=>[
      y,s*x,z,w,d,Math.min(d,w)*.78,i===13?champagne:i<3?bronze:gold
    ]),3);
    // The three score lines in the heavy side gilt echo Voss's epaulets.
    for(let k=-1;k<=1;k++) {
      const edge=contour.slice(3,12).map(([y,x,z,w,d],j)=>{
        const taper=j===0||j===8?.1:1;
        return [s*(x+w+.0003),y,z+.014*k,.0021*taper,.0016*taper,patina];
      });
      metal.sweep(edge,[0,0,1]);
    }
    // Inlaid leather extends past both sides of the gilt rim.
    black.upholstery(contour.slice(1,-1).map(([y,x,z,w,d],i)=>[
      y,s*(x-.003),z,.83*w,d+.006,w*.59,i<3?ink:hide
    ]),4);
    for(const face of [-1,1]) {
      const at=contour.slice(2,-1).map(([y,x,z,w,d],i)=>[
        s*(x+w*.57),y,z+face*d,.0032,.0041,i%4?gold:champagne
      ]);
      metal.sweep(at);
    }
  }
  for(let i=0;i<8;i++) {
    const s=i%2?1:-1;
    const [y,u,v,,d]=contour[4+(i>>1)];
    const x=s*(u+.005),z=v+d+.0052;
    function jewel(part,stations) {
      const corners=[[0,.019],[.011,0],[0,-.019],[-.011,0]];
      part.strips(stations.length,4,(r,j)=>{
        const [scale,h,col]=stations[r], [a,b]=corners[j];
        part.point(x+(a+s*b*.23)*scale,y+b*scale,z+h+b*.14,col);
      });
    }
    jewel(metal,[[1,-.002,bronze],[1,.003,gold],[.8,.004,champagne],[.68,.003,bronze]]);
    jewel(black,[[.76,.003,ink],[.001,.005,rubber]]);
    jewel(tally,[[.72,.0036,gold],[.001,.007,0xffefd6]]);
  }
  const material=new T.MeshBasicMaterial({vertexColors:true});
  material.color.multiplyScalar(2.9);
  const jewels=tally.finish(rig.seat,material,'Vacant positions');
  jewels.userData.noShadow=true;
  const per=jewels.geometry.index.count/8;
  return state=>{
    const count=T.MathUtils.clamp(state.cleared||0,0,8);
    jewels.visible=count>0;
    jewels.geometry.setDrawRange(0,per*count);
  };
}

// Brief diffraction flare at aim lock. It faces out of the plate, so it vanishes
// when we see the front of the chair, and never covers the enemy.
function glint(rig) {
  const rays=new Batch();
  rays.strips(3,24,(r,j)=>{
    const ang=j*TAU/24;
    const tip=j%12===0?.194:j%6===0?.094:j%3===0?.05:.016;
    const len=r===0?0:r===1?.011:tip;
    rays.point(Math.cos(ang)*len,Math.sin(ang)*len,0,r===0?0xffffff:r===1?champagne:0x000000);
  });
  const light=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,
    blending:T.AdditiveBlending,toneMapped:false, fog:false});
  const star=rays.finish(rig.seat,light,'Signature glint');
  star.position.set(0,.402,.434);
  star.rotation.x=.109;
  star.userData.noShadow=true;
  star.visible=false;
  return strength=>{
    star.visible=strength>.001;
    if(star.visible) {
      light.opacity=strength;
      star.scale.setScalar(.43+strength*.91);
      star.rotation.z=(strength-.5)*.12;
    }
  };
}

// The gilded seal doubles as an in-world tell. Chasing chevrons indicate the
// windup, the whole emblem flashes at aim lock, and the light dies in recovery.
function seal(rig,m) {
  const plate=m.lightGold.clone();
  plate.emissive.setHex(0xff942e);
  plate.vertexColors=true;
  plate.roughness=.2;
  plate.color.setHex(0xffffff);
  const mark=new T.Mesh(sealGeometry(.31,.031),plate);
  mark.position.set(0,.366,.39);
  mark.rotation.x=.109;
  mark.name='Executive seal';
  rig.seat.add(mark);
  const shine=glint(rig);
  const bars=[];
  for(let i=0;i<3;i++) {
    const part=new Batch(),w=.042+i*.017;
    const y=.178+i*.031;
    part.sweep([
      [-w,y+.027,.382,.001,.001,bronze],
      [-w*.88,y+.021,.388,.006,.004,champagne],
      [0,y,.388,.007,.006,gold],
      [w*.88,y+.021,.388,.006,.004,champagne],
      [w,y+.027,.382,.001,.001,bronze]
    ]);
    taper(part);
    const light=plate.clone();
    part.finish(rig.seat,light,'Charge '+(i+1));
    bars.push(light);
  }
  return ({time,boss:b,state,shift})=>{
    const t=b.actionTime||0,hits=state.mode==='fight'&&b.action==='attack'?b.move?.hits:null;
    let flash=0,charge=0,fade=0;
    if(hits?.length) {
      let previous=0;
      // Each pulse announces a different lock. Some volleys commit together.
      for(let i=0;i<hits.length;i++) {
        const h=hits[i],lock=h.at-(h.lock??.17);
        if(t<lock) {
          charge=T.MathUtils.clamp((t-previous)/Math.max(.06,lock-previous),0,1);
          fade=1;
          break;
        }
        flash=Math.max(flash,1-(t-lock)/.15);
        charge=1;
        fade=Math.max(0,1-(t-lock)/.43);
        previous=h.at;
      }
    }
    shine(flash);
    const shiftGlow=state.mode==='transform'?shift*8:0;
    plate.emissiveIntensity=.05+.03*Math.sin(time*2.1)+flash*3.4+charge*fade*.51+shiftGlow;
    const hit=b.flash||0;
    plate.emissive.setRGB(1,.32+.43*flash-.25*hit,.05+.38*flash);
    for(let i=0;i<3;i++) {
      const p=Math.min(1,Math.max(0,charge*3-i));
      bars[i].emissiveIntensity=.07+p*fade*2.3+flash*5+shiftGlow;
    }
  };
}

export function build(rig,m) {
  const brass=new T.MeshStandardMaterial({vertexColors:true,metalness:.76,roughness:.275});
  const leather=new T.MeshStandardMaterial({vertexColors:true,metalness:.09,roughness:.394});
  const frame=new Batch(),base=new Batch(),trim=new Batch(),pad=new Batch();
  pedestal(frame,base);
  frame.finish(rig.base,brass,'Turned pedestal');
  base.finish(rig.base,leather,'Pneumatic stack');
  cushion(trim,pad);
  royalBack(trim,pad);
  const markVacancies=bolsters(rig,trim,pad);
  trim.finish(rig.seat,brass,'Gilded rail');
  pad.finish(rig.seat,leather,'Aubergine hide');
  const roll=casters(rig,brass,leather);
  const illuminate=seal(rig,m);
  return s=>{
    if(!rig.human.visible) return;
    roll(s.dt);
    markVacancies(s.state);
    illuminate(s);
  };
}
