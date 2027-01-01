// The severance package. Dimensions below are in metres. U follows the blade
// from the hand, V points to the edge and W is depth across the blade.
import * as T from 'three';
import {drop} from './drop.js';

const brass = 0xe3ad59, gilt = 0xffdf92, bronze = 0xa76631;
const steel = 0xcddeec, gunmetal = 0x51647a, chrome = 0xfafaff;
const ink = 0x101524, rubber = 0x262939, cream = 0xfff5df;
const live = Symbol('strike indicator');
const metals = new Set([brass,gilt,bronze,steel,gunmetal,chrome]);
const pi = Math.PI;
const both = [-1,1];

function newBatch() {
  return {pos:[],nor:[],rgb:[]};
}

// Bake colours and bevels into three static buffers per moving part.
// The luminous inlays share one animatable material per weapon.
function forge(parent, light, pivotU=0) {
  const batches = [newBatch(),newBatch(),newBatch()];
  function add(shape, tint, level=1) {
    const {pos,nor,rgb} = batches[tint===live ? 2 : metals.has(tint) ? 1 : 0];
    const {position,normal} = shape.attributes;
    const c = new T.Color(tint===live ? 0xffffff : tint).multiplyScalar(level);
    const ix = shape.index;
    for (let i=0, n=ix ? ix.count : position.count; i<n; i++) {
      const j = ix ? ix.getX(i) : i;
      pos.push(position.getZ(j),position.getY(j),pivotU-position.getX(j));
      nor.push(normal.getZ(j),normal.getY(j),-normal.getX(j));
      rgb.push(c.r,c.g,c.b);
    }
    shape.dispose();
  }
  function box(tint,u,v,w,length,height,depth,angle=0) {
    add(new T.BoxGeometry(length,height,depth).rotateZ(angle).translate(u,v,w),tint);
  }
  function bar(tint,u1,v1,u2,v2,w,height,depth) {
    box(tint,(u1+u2)/2,(v1+v2)/2,w,Math.hypot(u2-u1,v2-v1),height,depth,Math.atan2(v2-v1,u2-u1));
  }
  function cylinder(tint,u,v,w,length,r1,r2=r1,axis='u',n=12) {
    const g = new T.CylinderGeometry(r2,r1,length,n);
    if (axis==='u') g.rotateZ(-pi/2);
    if (axis==='w') g.rotateX(pi/2);
    add(g.translate(u,v,w),tint);
  }
  function extrude(tint,shape,w,d,b) {
    const depth = d-2*b;
    add(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:b>0,bevelSegments:1,
      bevelSize:b,bevelThickness:b,curveSegments:5}).translate(0,0,w-depth/2),tint);
  }
  function plate(tint,outline,w,depth,b=0) {
    const shape = new T.Shape(outline.map(([u,v])=>new T.Vector2(u,v)));
    extrude(tint,shape,w,depth,b);
  }
  function rim(tint,u,v,w,l,h,d,r) {
    const x=l/2, y=h/2;
    plate(tint,[[u-x+r,v-y],[u+x-r,v-y],[u+x,v-y+r],[u+x,v+y-r],
      [u+x-r,v+y],[u-x+r,v+y],[u-x,v+y-r],[u-x,v-y+r]],w,d,r*.44);
  }
  function jewel(tint,u,v,w,l,h,d,b=.002) {
    plate(tint,[[u-l/2,v],[u,v-h/2],[u+l/2,v],[u,v+h/2]],w,d,b);
  }
  function loop(tint,u,v,w,x,y,width,depth) {
    const outer = new T.Shape();
    outer.absellipse(u,v,x,y,0,pi*2,false,0);
    const inner = new T.Path();
    inner.absellipse(u,v,x-width,y-width,0,pi*2,true,0);
    outer.holes.push(inner);
    extrude(tint,outer,w,depth,.004);
  }
  // Triangular facets with an explicit outward side, in local UVW axes.
  // Useful where a plate tapers to an edge or catches light asymmetrically.
  function face(tint,side,points,gain=1) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    const [a,b,c]=points;
    const flip=((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*side<0;
    const indices=[];
    for (let j=1;j<points.length-1;j++)
      indices.push(0,flip?j+1:j,flip?j:j+1);
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g,tint,gain);
  }
  function crystal(u,v,w,l,h,d) {
    const side=Math.sign(w);
    const ring=[[u-l,v,w],[u,v+h,w],[u+l,v,w],[u,v-h,w]];
    const center=ring.map(([x,y])=>[u+(x-u)*.48,v+(y-v)*.42,w+side*.81*d]);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(live,side,[ring[i],ring[j],center[j]], [.5,.88,.35,.21][i]);
      face(live,side,[ring[i],center[j],center[i]], [.99,.66,.18,.33][i]);
      face(live,side,[center[i],center[j],[u,v,w+side*d]], [1.9,1.5,.78,.6][i]);
    }
  }
  function finish() {
    for (let k=0; k<3; k++) {
      const {pos,nor,rgb}=batches[k];
      if (!pos.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
      g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      const material = k===2 ? light : new T.MeshStandardMaterial({
        vertexColors:true,metalness:k ? .65 : .09,roughness:k ? .26 : .49
      });
      const model = new T.Mesh(g,material);
      model.castShadow = k!==2;
      model.receiveShadow = k!==2;
      parent.add(model);
    }
  }
  return {box,bar,cylinder,plate,rim,jewel,loop,face,crystal,finish};
}

function handle({cylinder:c},color) {
  c(ink,0,0,0,.32,.024);
  for (let i=-4;i<=4;i++) c(rubber,i*.024,0,0,.021,.027,.026,'u',8);
  for (const side of both) {
    c(brass,side*.118,0,0,.012,.029);
    c(color,side*.133,0,0,.016,.031);
    c(gilt,side*.145,0,0,.007,.035);
  }
  c(gunmetal,-.164,0,0,.031,.032,.04);
  c(brass,-.186,0,0,.02,.025,.032);
  c(live,-.2,0,0,.01,.018,.024);
}

const reach = [.99,1.35,1.64,1.07,1.14,.91,1.18,1.58];
const workshops = [clipboard,driver,stylus,keyboard,gavel,briefcase,shears,founder];
const red = new T.Color(0xff1c16);
const parry = new T.Color(.04,1.16,1.45);
const hot = new T.Color(0xffdec2);

export function build(r,p) {
  const weapon = r.weapon = new T.Group();
  weapon.name = p.weapon || 'weapon';
  weapon.userData.dynamic = true;
  r.grip.add(weapon);
  const light = new T.MeshBasicMaterial({color:p.color,vertexColors:true});
  r.armament = {light,core:new T.Color(p.color)};
  const shop = forge(weapon,light);
  handle(shop,p.accent);
  workshops[p.id](shop,p,r);
  shop.finish();
  if(p.id===3) {
    const inlays=weapon.children.find(obj=>obj.material===light);
    r.armament.keys=inlays.geometry.attributes;
    r.armament.keys.color.setUsage(T.DynamicDrawUsage);
  }
  r.tip = new T.Object3D();
  r.tip.position.set(0,[.05,.26,0,0,.13,.05,0,0][p.id],-reach[p.id]);
  weapon.add(r.tip);
}

export function animate(r,p,f) {
  const {light,core,jaws,wings,keys} = r.armament;
  const t = f.action==='attack' ? f.t-(f.enemy.windup || f.enemy.strike?.windup || f.d*.5) : -10;
  const guard = t<0 && f.action==='attack' && f.enemy.parry && f.enemy.stamina>=24;
  const charge = T.MathUtils.smoothstep(t,-.26,-.06) * (1-T.MathUtils.smoothstep(t,.02,.22));
  const peak = 1-T.MathUtils.smoothstep(Math.abs(t),.008,.066);
  light.color.copy(guard ? parry : core);
  if (!guard) light.color.lerp(red,charge);
  light.color.lerp(hot,peak).multiplyScalar(1.23+.08*Math.sin(f.time*3+p.id)+1.6*charge+3*peak);
  if (keys) {
    // A column of lit switches follows the typist's left hand on the call.
    const {position,color}=keys;
    const typing = f.state?.mode==='enter';
    const x = typing ? .685+.09*Math.sin(f.t*11) :
      charge>0 ? .257+.79*charge : .63+.42*Math.sin(f.time*4.2);
    for(let i=0;i<color.count;i++) {
      const d = position.getZ(i)+x;
      const pulse=1/(1+d*d*160);
      const gain=.33+1.92*pulse+peak;
      color.setXYZ(i,gain,gain,gain);
    }
    color.needsUpdate=true;
  }
  if (wings) {
    // The founder unfolds the same emblem when he invokes the 50% clause.
    const wake = f.state?.phase===2 ? (f.action==='react' ? T.MathUtils.smoothstep(f.u,.52,.78) : 1) : 0;
    const flare = (guard ? .34 : .17*charge) + .26*wake;
    wings[0].rotation.x = -flare;
    wings[1].rotation.x = flare;
  }
  if (jaws) {
    let angle = .084 + .018*Math.sin(f.time*2) + charge*.1 - peak*.21;
    if (f.state?.mode==='enter') {
      const t=f.state.modeTime;
      angle += .145*T.MathUtils.smoothstep(t,.51,.93)
        - .251*T.MathUtils.smoothstep(t,.975,1.044)
        + .11*T.MathUtils.smoothstep(t,1.17,1.49);
    }
    if (f.action==='dead') angle=.053;
    jaws[0].rotation.x = angle;
    jaws[1].rotation.x = -angle;
  }
  drop(r,p,f);
}

// Pip — the copy too many.
function clipboard({box,bar,plate,rim,cylinder:c},p) {
  c(ink,.17,0,0,.05,.039,.058);
  c(brass,.196,0,0,.025,.064);
  plate(steel,[[.196,-.18],[.255,-.232],[.904,-.232],[.972,-.162],
    [.972,.175],[.899,.252],[.237,.252],[.196,.211]],0,.064,.015);
  rim(p.accent,.576,0,0,.72,.426,.074,.02);
  rim(ink,.573,0,0,.677,.395,.085,.012);
  // Folded paper over stamped board. Content reads towards the clip.
  for (const s of both) {
    box(0x607282,.572,0,s*.044,.596,.363,.005);
    box(cream,.566,0,s*.048,.583,.35,.006);
    plate(0xd4e0e7,[[.274,-.136*s],[.317,-.174*s],[.317,-.136*s]],s*.053,.003);
    box(0x27485a,.764,0,s*.053,.025,.278,.005);
    box(p.color,.736,.044*s,s*.053,.009,.19,.005);
    for (let i=0;i<4;i++) {
      const u=.688-i*.064;
      box(0x526371,u,.115*s,s*.053,.043,.043,.006);
      box(cream,u,.115*s,s*.056,.032,.032,.003);
      box(0x455971,u,.017*s,s*.053,.013,.101,.004);
      box(0x8995a0,u-.019,-.022*s,s*.053,.006,.181,.004);
      if (i!==3) {
        bar(p.accent,u,.137*s,u-.015,.119*s,s*.059,.009,.004);
        bar(p.accent,u-.015,.119*s,u+.019,.092*s,s*.059,.009,.004);
      }
    }
    const reject=0xc61c40;
    box(reject,.402,-.061*s,s*.054,.025,.184,.007,.73*s);
    box(reject,.402,-.061*s,s*.055,.025,.184,.007,-.73*s);
    for(let i=0;i<16;i++)
      box(ink,.33,(.083+i*.003)*s,s*.054,i%3===2 ? .044 : .035,.002,.005);
    rim(brass,.874,0,s*.067,.11,.217,.033,.012);
    box(ink,.863,0,s*.084,.021,.149,.007);
    c(steel,.922,0,s*.08,.243,.018,.018,'v');
    for (let i=0;i<7;i++)
      c(gunmetal,.922,.015*(i-3),s*.08,.006,.02,.02,'v');
    box(gilt,.82,0,s*.074,.017,.239,.03);
    for (let i=-1;i<2;i+=2) c(steel,.846,i*.092,s*.083,.013,.008,.008,'w',8);
    box(live,.618,.226,s*.039,.535,.013,.007);
    for (let i=0;i<3;i++) box(brass,.39+i*.049,-.216,s*.04,.027,.024,.01,.31);
  }
  box(live,.99,0,0,.008,.29,.019);
}

// Dex — boardroom titanium driver.
function driver({cylinder:c,plate,bar,box,jewel},p) {
  c(ink,.282,0,0,.274,.033,.025);
  for(let i=0;i<5;i++) c(p.accent,.178+i*.04,0,0,.013,.034-i*.0014);
  c(brass,.415,0,0,.023,.029,.025);
  c(steel,.749,0,0,.646,.024,.018);
  c(gunmetal,1.019,0,0,.196,.025,.032);
  for(let i=0;i<3;i++) c(i===2 ? live : brass,.955+i*.04,0,0,.016,.029+i*.002);
  const face = [[1.088,-.038],[1.215,-.068],[1.316,-.009],[1.34,.26],[1.318,.35],
    [1.227,.383],[1.1,.341],[1.042,.263],[1.027,.106]];
  plate(gunmetal,face,0,.185,.023);
  for(const s of both) {
    plate(ink,[[1.083,.031],[1.201,-.016],[1.26,.012],[1.274,.32],[1.147,.32],[1.064,.21]],s*.094,.026,.011);
    plate(p.accent,[[1.116,.076],[1.224,.017],[1.235,.277],[1.153,.248]],s*.11,.017,.006);
    bar(brass,1.128,.014,1.242,-.017,s*.105,.016,.01);
    for(let i=0;i<3;i++) bar(i===1 ? live : gilt,1.139+i*.011,.115+i*.052,1.246,.072+i*.052,s*.125,.017,.012);
    jewel(steel,1.128,.185,s*.119,.048,.05,.013);
    for(const [u,v] of [[1.102,.084],[1.163,.287],[1.241,.299]]) {
      c(steel,u,v,s*.109,.013,.012,.012,'w',8);
      box(ink,u,v,s*.117,.014,.004,.004,-.4);
    }
    // Ribbed crown and angled strike face.
    bar(brass,1.286,.019,1.302,.281,s*.093,.012,.009);
    for(let j=0;j<5;j++) box(gunmetal,1.203,.366,s*(.014+j*.014),.052,.027,.007,.26);

  }
  plate(steel,[[1.322,.008],[1.34,.008],[1.366,.293],[1.348,.293]],0,.169,.006);
  for(let i=0;i<9;i++) box(gunmetal,1.348+i*.00293,.027+i*.032,0,.008,.005,.142,-.083);
  box(live,1.353,.304,0,.009,.016,.129,-.083);
}

// Iris — pressure-sensitive pigment spear.
function stylus({cylinder:c,box,plate,jewel},p) {
  c(rubber,.323,0,0,.37,.044,.056);
  c(brass,.169,0,0,.031,.051,.048);
  c(steel,.509,0,0,.049,.062,.07);
  c(cream,.847,0,0,.657,.074,.061,'u',16);
  c(ink,1.194,0,0,.153,.062,.069);
  for (let i=0;i<3;i++) c([0x3ecedc,p.color,0xffc856][i],1.135+i*.046,0,0,.038,.07);
  c(gilt,1.271,0,0,.041,.081,.068);
  for(let i=0;i<5;i++) c(i===0 ? live : brass,.373+i*.024,0,0,.009,.056+i*.001);
  c(steel,1.381,0,0,.198,.07,.04,'u',8);
  c(ink,1.473,0,0,.09,.049,.035);
  c(live,1.565,0,0,.151,.039,.002,'u',6);
  for (const s of both) {
    box(ink,.866,0,s*.071,.267,.049,.011);
    for(let j=0;j<3;j++) box(gilt,.932-.036*j,0,s*.087,.008,.023,.004);
    c(steel,1.043,0,s*.067,.013,.022,.022,'w');
    c(ink,1.043,0,s*.075,.008,.011,.011,'w');
    box(p.accent,.882,0,s*.079,.168,.038,.011);
    box(live,.75,0,s*.081,.014,.031,.005);
    jewel(p.accent,.619,0,s*.075,.055,.041,.009);
    plate(gilt,[[.221,.044*s],[.287,.093*s],[.412,.064*s],[.303,.066*s]],0,.054);
    jewel(live,.619,0,s*.081,.029,.024,.005);
    // Nib fins spell out a pen silhouette even at long distance.
    const wing = [[1.126,.061*s],[1.286,.143*s],[1.578,.022*s],[1.344,.043*s]];
    plate(brass,wing,0,.034,.009);
    plate(live,[[1.236,.091*s],[1.288,.12*s],[1.454,.065*s],[1.301,.088*s]],0,.051);
    plate(p.accent,[[.193,.038*s],[.279,.121*s],[.488,.066*s],[.295,.069*s]],0,.046,.005);
  }
}

// Omar — mechanical, hot-swappable.
function keyboard({box,rim,cylinder:c},p) {
  c(steel,.185,0,0,.079,.04,.074);
  rim(gunmetal,.64,0,0,.828,.337,.086,.021);
  rim(ink,.639,0,0,.808,.313,.092,.014);
  for (const s of both) {
    box(ink,.641,s*.168,0,.731,.021,.067);
    for(let j=0;j<14;j++) box(live,.31+j*.051,s*.176,0,.041,.014,.057);
    for (let row=0;row<5;row++) {
      const v=.111-row*.055;
      for (let j=0;j<14;j++) {
        const space = row===4 && j===3;
        const x=(j-6.5+(space ? 2.5 : 0))*.055;
        const color = row===0 && j===0 ? 0xff3e5d : space || j===13 ? p.color :
          row===0 || row===4 || j===0 ? gunmetal : (row===3 && j>9 ? p.accent : cream);
        box(color,.637+x,v*s,s*.054,space ? .318 : .047,.044,.026);
        if(row!==4 && j>0 && j<13) {
          const glyph=color===cream ? 0x506275 : live;
          box(glyph,.628+x,v*s,s*.068,.01,.012,.003);
        }
        if(j===13 || space) box(live,.637+x,v*s,s*.069,space ? .225:.027,.012,.007);
        if(space) j+=5;
      }
    }
  }
  // USB pommel.
  box(steel,-.219,0,0,.069,.077,.032);
  for (const s of both) box(ink,-.226,s*.018,0,.015,.013,.034);
}

// Vera — in the matter of blunt force.
function gavel({cylinder:c,jewel,box,crystal},p) {
  const oak=0x633027, stain=0x3b1d22, x=.938;
  c(oak,.484,0,0,.71,.032,.05);
  for (let i=0;i<3;i++) c(i===1 ? brass : bronze,.18+.028*i,0,0,.019,.044);
  c(gilt,.688,0,0,.066,.063,.084);
  c(bronze,.739,0,0,.051,.094,.127);
  c(stain,x,0,0,.528,.161,.161,'v',16);
  c(oak,x,0,0,.244,.174,.174,'v',16);
  for (const [u,len,r1,r2,tint] of [
    [.279,.031,.04,.038,bronze],[.311,.018,.039,.039,gilt],
    [.604,.06,.047,.061,bronze],[.631,.017,.064,.064,brass],[.65,.012,.059,.059,ink]
  ]) c(tint,u,0,0,len,r1,r2);
  for(const [r,depth,color] of [[.092,.357,brass],[.073,.374,ink],[.056,.386,p.accent]])
    c(color,x,0,0,depth,r,r,'w',16);
  for (let i=0;i<16;i++) {
    const a=pi*i/8;
    c(bronze,x+Math.cos(a)*.174,0,Math.sin(a)*.174,.196,.004,.004,'v',6);
  }
  for (const s of both) {
    for(const [y,r,len,color] of [[.107,.18,.024,brass],[.153,.17,.039,bronze],
      [.19,.171,.024,live],[.223,.177,.034,gilt],[.272,.191,.074,oak],
      [.308,.2,.029,brass],[.329,.19,.021,stain],[.343,.172,.011,steel]]) {
      c(color,x,s*y,0,len,r,r,'v',16);
    }
    jewel(gilt,x,0,s*.197,.087,.123,.012);
    crystal(x,0,s*.204,.036,.053,.013);
    c(gilt,x,s*.349,0,.008,.146,.146,'v',16);
    c(bronze,x,s*.354,0,.008,.123,.123,'v',16);
    c(gilt,x,s*.358,0,.008,.091,.091,'v',4);
    c(live,x,s*.363,0,.007,.056,.056,'v',4);
    for(const w of both) for(let i=-1;i<=1;i++)
      box(gilt,x+.045*i,s*.271,w*(.189-.006*Math.abs(i)),.009,.04,.01);
  }
}

// Cal — fully vested.
function briefcase({box,bar,cylinder:c,rim,jewel},p) {
  const leather=0x152844;
  c(gunmetal,.186,0,0,.105,.045,.064);
  for(const s of both) bar(brass,.136,0,.218,.13*s,0,.024,.048);
  rim(brass,.56,0,0,.672,.487,.161,.025);
  rim(leather,.56,0,0,.662,.475,.188,.028);
  rim(ink,.56,0,0,.687,.496,.039,.015);
  rim(bronze,.56,0,0,.691,.501,.011,.009);
  for(const s of both) {
    const w=s*.1;
    rim(p.accent,.56,0,w,.589,.401,.02,.014);
    rim(leather,.56,0,s*.112,.546,.373,.016,.015);
    for (const u of [.352,.771]) {
      box(ink,u,0,s*.126,.057,.458,.017);
      box(brass,u,-.114,s*.141,.068,.078,.019);
      box(gunmetal,u,-.114,s*.152,.044,.048,.009);
      box(live,u,-.114,s*.158,.026,.017,.008);
      box(brass,u,s*.248,0,.07,.018,.181);
      box(ink,u,s*.258,0,.044,.011,.128);
      for (let i=-1;i<=1;i++) box(gilt,u,s*.265,i*.034,.031,.008,.013);
      for(const d of both) {
        box(bronze,u+d*.022,0,s*.135,.003,.421,.004);
        c(gilt,u,d*.186,s*.139,.009,.011,.011,'w',8);
      }
    }
    for (const u of [.263,.853]) for (const v of [-.207,.207]) {
      rim(brass,u,v,w,.073,.065,.024,.012);
      c(bronze,u,v,s*.114,.01,.013,.013,'w',8);
      c(gilt,u,v,s*.121,.011,.008,.008,'w',8);
    }
    box(live,.56,s*.254,0,.215,.008,.015);
    for(let j=0;j<3;j++) box(brass,.56,s*(.161+j*.01),s*.121,.22+j*.022,.004,.006);
    for (let i=0;i<4;i++) {
      const u=.468+.059*i;
      box(i===3 ? live : gilt,u,-.084+i*.026,w*1.25,.031,.061+i*.052,.013);
    }
    bar(gilt,.435,.017,.623,.154,w*1.25,.017,.013);
    jewel(brass,.645,.168,w*1.25,.068,.044,.016);
    box(brass,.218,.146*s,0,.037,.069,.144);
  }
}

// Mae — headcount reduction. Each half pivots independently around its rivet.
function shears({cylinder:c,jewel,crystal},p,r) {
  c(gunmetal,.276,0,0,.278,.031);
  const x=.368;
  r.armament.jaws=[];
  for (const s of both) {
    const jaw = new T.Group();
    jaw.position.z=-x;
    r.armament.jaws.push(jaw);
    r.weapon.add(jaw);
    const {loop,plate,bar,box,face,finish}=forge(jaw,r.armament.light,x);
    loop(p.accent,.119,-s*.137,s*.018,.151,.083,.031,.044);
    loop(brass,.119,-s*.137,s*.04,.135,.068,.009,.019);
    bar(bronze,.189,-s*.169,.392,.015*s,s*.018,.061,.037);
    plate(steel,[[.26,-s*.072],[.37,-s*.055],[1.176,0],[1.048,s*.046],
      [.555,s*.078],[.416,s*.071]],s*.022,.036,.005);
    plate(gunmetal,[[.366,-s*.01],[1.128,s*.008],[.938,s*.043],[.466,s*.066]],s*.042,.007);
    plate(live,[[.481,-s*.026],[1.163,0],[.948,-s*.001],[.458,-s*.011]],s*.047,.005);
    face(chrome,s,[[.481,-s*.047,s*.034],[1.154,0,s*.032],
         [.939,-s*.008,s*.043],[.481,-s*.027,s*.047]]);
    for (let j=0;j<3;j++) box(brass,.511+j*.032,.036*s,s*.049,.009,.027,.008,.32*s);
    finish();
    jewel(ink,x,0,s*.096,.067,.09,.014);
    crystal(x,0,s*.104,.024,.038,.012);
  }
  c(gilt,x,0,0,.126,.084,.084,'w');
  c(ink,x,0,0,.159,.069,.069,'w');
  c(brass,x,0,0,.186,.056,.056,'w');
}

// Noel — ceremonial blade of the original partnership.
function founder({plate,cylinder:c,jewel,face,bar,crystal},p,r) {
  c(ink,.198,0,0,.102,.044);
  c(brass,-.219,0,0,.086,.046,.053);
  c(gilt,-.286,0,0,.059,.004,.049,'u',6);
  c(live,-.264,0,0,.012,.054,.054,'u',8);
  c(bronze,.182,0,0,.067,.074,.124,'u',8);
  // A four-sided grind with a brass-bordered enamel fuller. The last
  // section is a diamond point, tapering in both width and thickness.
  r.armament.wings=[];
  for(const s of both) {
    for(const side of both) {
      const rows = [[.223,.096,.044,.031],[.344,.147,.098,.045],
        [1.204,.106,.062,.033],[1.391,.068,.031,.022]];
      for (let j=0;j<rows.length;j++) {
        const [u,h,d,w]=rows[j];
        const edge=[u,h*s,0], bevel=[u,d*s,w*side], spine=[u,0,w*side*1.22];
        if(j===rows.length-1) {
          const tip=[1.58,0,0];
          face(chrome,side,[edge,bevel,tip]);
          face(steel,side,[bevel,spine,tip]);
        } else {
          const [u1,h1,d1,w1]=rows[j+1];
          const bevel1=[u1,d1*s,w1*side];
          face(j===1 ? steel : chrome,side,[edge,bevel,bevel1,[u1,h1*s,0]]);
          face(gunmetal,side,[bevel,spine,[u1,0,w1*side*1.22],bevel1]);
        }
      }
    }
    plate(brass,[[.272,0],[.372,.081],[1.347,0],[.372,-.081]],s*.045,.024,.004);
    plate(ink,[[.338,0],[.457,.061],[1.282,0],[.457,-.061]],s*.058,.012);
    jewel(live,.856,0,s*.066,.714,.03,.008);
    for(const sign of both) {
      bar(gilt,.457,sign*.059,.555,sign*.029,s*.067,.006,.007);
      for(let i=0;i<3;i++) bar(brass,.576+i*.051,sign*(.041-.004*i),
        .612+i*.051,sign*.018,s*.067,.005,.007);
    }
    // Hinge the six brass feathers around the founder's signet.
    const wing = new T.Group();
    wing.position.z=-.239;
    r.armament.wings.push(wing);
    r.weapon.add(wing);
    const feather=forge(wing,r.armament.light,.239);
    for(let j=0;j<3;j++) {
      const x=.148+j*.071, y=s*(.34-j*.056);
      feather.plate(j===1 ? gilt : brass,[[x,.05*s],[x+.018,.226*s-j*.055*s],[x+.16,y],
        [x+.076,.19*s-j*.051*s],[x+.041,.034*s]],0,.123,.009);
      for (const f of both)
        feather.plate(gunmetal,[[x+.023,.103*s],[x+.035,.221*s-j*.057*s],[x+.114,.29*s-j*.056*s],
          [x+.047,.185*s-j*.056*s]],f*.064,.012);
    }
    feather.finish();
    jewel(bronze,.239,0,s*.074,.297,.264,.065,.013);
    jewel(gilt,.239,0,s*.112,.246,.216,.031,.009);
    jewel(ink,.239,0,s*.128,.204,.176,.022,.004);
    crystal(.239,0,s*.141,.092,.078,.035);
  }
}
