// FINAL NOTICE · Employee wardrobe. All dimensions in metres, relative to the rig.
import * as T from 'three';
import {mat,mergeRig} from './rig.js';

const TAU=Math.PI*2;
const blend=(a,b,t)=>a+(b-a)*t;
const power=(n,p)=>Math.sign(n)*Math.pow(Math.abs(n),p);
function attach(parent,material,geo,x=0,y=0,z=0) {
  const m=new T.Mesh(geo,material);
  m.position.set(x,y,z);
  m.castShadow=true;
  parent.add(m);
  return m;
}

function mesh(parent,material,vertices,indices) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return attach(parent,material,geo);
}

// Contact shadows baked into the same vertex colors as the cloth.
function shade(o,fn) {
  const pos=o.geometry.attributes.position, colors=[];
  for(let i=0;i<pos.count;i++) {
    const value=fn(pos.getX(i),pos.getY(i),pos.getZ(i),i);
    colors.push(value,value,value);
  }
  o.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return o;
}

// Horizontal elliptical sections, bottom to top. Optional bias folds and displaced centres.
// Section: [y, width radius, depth radius, z, fold, x].
function loft(parent,material,sections,n=12,s=1) {
  const v=[], f=[];
  sections.forEach(([y,w,d=w,z=0,fold=0,x=0],j)=>{
    for(let i=0;i<n;i++){
      const a=i*TAU/n, crease=Math.cos(3*a+y*38);
      const r=fold*(.52*crease+.48*Math.sin(5*a-y*17));
      v.push(x+power(Math.sin(a),s)*(w+r),y+fold*Math.sin(a*2+y*23),
             z-power(Math.cos(a),s)*(d+r));
      if(!j) continue;
      const p=j*n+i,q=j*n+(i+1)%n;
      f.push(p-n,p,q,p-n,q,q-n);
    }
  });
  // Independent cap normals preserve the rim of turned cuffs.
  for (const end of [0,(sections.length-1)*n]){
    const start=v.length/3;
    v.push(...v.slice(end*3,(end+n)*3));
    for(let i=1;i<n-1;i++) end ? f.push(start,start+i+1,start+i) : f.push(start,start+i,start+i+1);
  }
  return mesh(parent,material,v,f);
}

function orb(parent,material,x,y,z,w,h,d,n=8){
  const o=attach(parent,material,new T.SphereGeometry(1,n,n/2+1),x,y,z);
  o.scale.set(w,h,d);
  return o;
}

function plate(parent,material,x,y,z,w,h,d,a=0) {
  const b=attach(parent,material,new T.BoxGeometry(w,h,d),x,y,z);
  b.rotation.z=a;
  return b;
}

function cuff(parent,material,y,h,w,d=w,dy=.005,n=12) {
  const inset=Math.min(.004,h*.2);
  return loft(parent,material,[
    [y,w-inset,d-inset],[y+inset,w,d],[y+h-inset,w+dy,d+dy],
    [y+h,w+dy-inset,d+dy-inset]
  ],n);
}

// Fit a sheet to the curved torso. Normals face the viewer (-Z) for either winding.
function tailor(bone,sections,shape) {
  function surface(x,y,lift=0) {
    let j=1;
    while(j<sections.length-1&&sections[j][0]<y) j++;
    const a=sections[j-1],b=sections[j],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
    const w=blend(a[1],b[1],t),d=blend(a[2],b[2],t),z=blend(a[3]||0,b[3]||0,t);
    return z-d*Math.pow(Math.max(.01,1-Math.pow(Math.abs(x)/w,2/shape)),shape/2)-lift;
  }
  function sheet(m,rows,lift=.006,slices=4,ridge=.001){
    const v=[],f=[];
    // Rows span [height, left, right, extra depth]. Interpolate between folds.
    const add=([y,x1,x2,ext=0])=>{
      for(let i=0;i<=slices;i++){
        const u=i/slices,x=blend(x1,x2,u),k=v.length/3;
        v.push(x,y,surface(x,y,lift+ext+ridge*(1-Math.abs(2*u-1))));
        if(i&&k>slices){
          const p=k-slices-1,q=p-1;
          const a=(x2-x1)*(y-v[3*p+1])>0;
          a ? f.push(q,k-1,k,q,k,p) : f.push(q,p,k,q,k,k-1);
        }
      }
    };
    add(rows[0]);
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j],n=Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(b[1]-a[1]),Math.abs(b[2]-a[2]))/.045)||1;
      for(let i=1;i<=n;i++) add([0,1,2,3].map(k=>blend(a[k]||0,b[k]||0,i/n)));
    }
    return mesh(bone,m,v,f);
  }
  const stripe=(m,x,y,u,v,width,lift=.01)=>sheet(m,[[y,x-width/2,x+width/2],[v,u-width/2,u+width/2]],lift,1,0);
  function button(m,x,y,r=.009,lift=.011) {
    const z=surface(x,y,lift);
    const disc=attach(bone,m,new T.CylinderGeometry(r*.85,r,r*.5,8),x,y,z);
    disc.rotation.x=-Math.PI/2;
    return disc;
  }
  return {sheet,stripe,button,surface};
}

export function build(r,p) {
  const {id,female}=p;
  const c=r.chest;
  const color=mat(p.color),accent=mat(p.accent),ink=mat(p.ink);
  const gold=mat('#f1bd66',.65,.3),brass=mat('#bd7f37',.65,.3),ivory=mat('#fff5e3');
  const skin=mat(p.skin),charcoal=mat('#21263b');
  const core=[color,mat('#ea5022'),ink,accent,accent,mat('#203454'),mat('#c91945'),ivory][id];
  const shirt=[color,core,ink,accent,accent,mat('#bbdcff'),core,ivory][id];
  const long=[3,4,6,7].includes(id);
  const cut=female?-.014:0;
  const ease=([0,.003,-.008,.026,.016,0,-.004,.012])[id];
  const body=[
    ...(long?[[-.144,.229,.159,.005],[-.121,.233,.16,.005],[-.046,.210+cut*.5,.149,0,.005]]
             :[[-.104,.124+cut,.083],[-.049,.169+cut,.116],[-.032,.198+cut,.135,0,.004]]),
    [-.005,.202+cut+ease,.139+ease*.5,0,.004],
    [.027,.187+cut+ease,.13+ease*.5,0,.004],
    [.083,.177+cut+ease,.124+ease*.5,.001],
    [.156,.188+cut+ease,.132+ease*.4,.002,.003],
    [.237,.213+cut+ease,.149+ease*.4,-.003],
    [.29,.225+cut+ease,.145+ease*.35,-.002],
    [.342,.249+cut+ease*.5,.126,0],
    [.382,.265+cut*.4,.112,0],
    [.409,.261+cut*.45,.096,.003],
    [.423,.225,.088,.003],
    [.431,.155,.084,.003],
    [.448,.093,.076,.003]
  ];
  const shape=.84;
  const base=shade(loft(c,core,body,20,shape),(x,y,z)=>{
    const armpit=T.MathUtils.smoothstep(Math.abs(x),.136,.218)*Math.max(0,1-Math.abs(y-.239)*7);
    const waist=T.MathUtils.smoothstep(.07-y,0,.127);
    const collar=T.MathUtils.smoothstep(y,.29,.443)*(1-T.MathUtils.smoothstep(Math.abs(x),.07,.15));
    return 1-.34*armpit-.21*waist-.4*collar;
  });
  garment(r,p,base,body,shirt,skin);
  const {sheet,stripe,button,surface}=tailor(c,body,shape);
  shade(loft(r.neck,skin,[
    [-.113,.092,.077,.009],[-.042,.082,.071],[-.009,.073,.068],
    [.018,.065,.066,-.001],[.064,.063,.067,-.004],[.11,.062,.069,-.008]
  ],16),(x,y,z)=>.86-.45*T.MathUtils.smoothstep(y,.004,.07)-.19*T.MathUtils.smoothstep(-z,.01,.07));
  for (const sign of [-1,1]) {
    const arm=sign===1?r.armR:r.armL;
    const fore=sign===1?r.foreR:r.foreL;
    const short=id<=1||id===5;
    const t=(female?-.005:.002)+(id===3||id===4?.012:0);
    if (short){
      if(id===1){
        cuff(arm,ivory,-.176,.029,.095,.099,-.002);
        cuff(arm,accent,-.148,.013,.096,.102,-.002);
      } else {
        cuff(arm,ivory,-.284,.05,.09+t,.094+t,.003);
        cuff(arm,id===0?accent:color,-.257,.009,.096+t,.102+t,0);
        cuff(arm,shirt,-.238,.025,.097+t,.1+t,-.004);
        orb(arm,gold,sign*(.094+t),-.267,0,.005,.008,.008);
      }
      if (sign===-1){
        cuff(fore,id===5?brass:ink,-.266,.037,.054,.054,.003);
        const watch=attach(fore,gold,new T.CylinderGeometry(.029,.029,.013,14),-.051,-.248,0);
        watch.rotation.z=Math.PI/2;
        const face=attach(fore,ink,new T.CylinderGeometry(.023,.023,.004,14),-.059,-.248,0);
        face.rotation.z=Math.PI/2;
        plate(fore,color,-.062,-.248,0,.002,.018,.005);
      }
    } else {
      const h=id===4?.024:0;
      const edge=[,,color,ink,ivory,,charcoal,ink][id];
      cuff(fore,edge,-.306,.065,.061+h,.062+h,.017);
      cuff(fore,id===3?color:gold,-.29,.01,.067+h,.069+h,.003);
      if (id===2||id===6||id===7) {
        for(let i=0;i<3;i++) orb(fore,gold,sign*(.064+i*.004),-.277+i*.015,0,.005,.006,.006,6);
      }
      if (id===3){
        cuff(arm,color,-.161,.027,.103,.11,-.003);
        cuff(arm,ink,-.193,.018,.101,.105,.002);
      }
      if (id===4) {
        cuff(fore,color,-.234,.019,.105,.108,-.008);
        cuff(fore,gold,-.254,.01,.103,.106,0);
      }
      if (id===7){
        cuff(fore,brass,-.246,.068,.079,.081,.005);
        cuff(fore,gold,-.215,.01,.085,.086,.002);
        cuff(fore,gold,-.183,.015,.087,.089,0);
        cuff(arm,ink,-.137,.023,.088,.096,0);
        cuff(arm,gold,-.131,.009,.09,.098,0);
      }
    }
  }

  // Stand collar and angular points. The local fall follows the chest even in deep rolls.
  function collar(m,high=false) {
    shade(loft(c,m,[
      [.39,.132,.09],[.405,.14,.105],[.422,.133,.104],[.437,.115,.097],
      [.446,.098,.089],[high?.483:.465,.083,.08],[high?.488:.469,.078,.076]
    ],20,.86),(x,y)=>.71+.28*T.MathUtils.smoothstep(y,.404,.464));
  }
  function points(m) {
    for (const s of [-1,1]) sheet(m,[
      [.441,s*.034,s*.073,.012],[.406,s*.016,s*.112,.009],
      [.381,s*.027,s*.106],[.316,s*.081,s*.083]
    ],.022,4,.007);
  }
  function insignia(x,y,scale=1){
    const z=surface(x,y,.024);
    plate(c,gold,x,y,z,.023*scale,.023*scale,.006,Math.PI/4);
    plate(c,accent,x,y,z-.004,.01*scale,.01*scale,.004,Math.PI/4);
    for(const s of [-1,1]){
      for(let i=0;i<3;i++) {
        const w=(.024-i*.004)*scale;
        plate(c,gold,x+s*(.017*scale+w/2),y+(.011-i*.008)*scale,z,w,.005*scale,.004,s*.25);
      }
    }
  }

  function lapel(m,top=.405,tip=.084,opening=.068,width=.094,depth=.016){
    for(const s of [-1,1]){
      sheet(m,[
        [top,s*opening,s*(opening+.027)],
        [top-.051,s*(opening-.004),s*(opening+width)],
        [top-.073,s*(opening-.007),s*(opening+width*.55)],
        [top-.086,s*(opening-.012),s*(opening+width*.84)],
        [tip+.063,s*.012,s*.042],
        [tip,s*.002,s*.006]
      ],depth,5,.007);
    }
  }
  function bib(m,top=.412,end=.07){
    sheet(m,[[top+.018,-.065,.065,.012],[.4,-.09,.09,.009],[.354,-.084,.084],[end,-.003,.003]],.007,6);
  }
  if(id===0||id===1||id===5){
    collar(ivory);
    points(ivory);
    stripe(id===1?ivory:accent,0,.395,0,id===1?.242:id===5?.144:-.023,.016,.014);
    for(let j=0;j<(id===1?2:id===5?0:5);j++) button(id===1?ink:ivory,0,.337-j*.07,.007);
  }
  switch(id){
    case 0: { // Pip. A temporary pass, two stationery-cup pens, rolled sleeves.
      sheet(accent,[[.259,-.172,-.082],[.194,-.166,-.085],[.17,-.13,-.122]],.01);
      sheet(color,[[.246,-.167,-.086],[.197,-.16,-.088],[.175,-.13,-.122]],.013);
      stripe(ink,-.121,.294,-.12,.226,.011,.017);
      stripe(gold,-.146,.281,-.14,.236,.012,.018);
      for(const s of [-1,1]){
        sheet(ink,[
          [.418,s*.083,s*.094],[.329,s*.087,s*.105],
          [.124,s*.002,s*.018]
        ],.026,2);
        stripe(accent,s*.094,.325,s*.01,.126,.006,.029);
      }
      const pass=r.pass=new T.Group();
      const y=-.064;
      plate(c,brass,0,.126,-.162,.035,.026,.021);
      plate(pass,ink,0,y,0,.091,.113,.012);
      plate(pass,ivory,0,y,-.007,.078,.1,.005);
      plate(pass,accent,0,y+.038,-.011,.078,.017,.003);
      plate(pass,color,0,y+.006,-.011,.047,.038,.003);
      orb(pass,ink,0,y+.011,-.014,.011,.012,.002);
      orb(pass,ink,0,y-.007,-.014,.018,.008,.002);
      for(let i=0;i<2;i++) plate(pass,accent,0,y-.024-i*.01,-.011,.056-i*.017,.004,.003);
      mergeRig({root:pass,bones:[pass]});
      pass.name='Temporary access';
      pass.userData.dynamic=true;
      pass.position.set(0,.127,-.164);
      c.add(pass);
      break;
    }
    case 1: { // Dex. The orange ninth-hole polo.
      sheet(color,[[.273,-.205,.205],[.26,-.204,.204],[.21,-.195,.195]],.007,14);
      sheet(ivory,[[.252,-.202,.202],[.231,-.201,.201]],.011,16);
      sheet(accent,[[.19,-.19,.19],[.171,-.186,.186]],.007,16);
      stripe(brass,.03,.386,-.016,.325,.005,.017);
      stripe(gold,-.03,.386,-.016,.325,.005,.017);
      button(gold,-.016,.326,.011,.019);
      insignia(-.125,.292,.86);
      break;
    }
    case 2: { // Iris. Black mock neck, neon asymmetric wrap and folded silk knot.
      collar(ink,true);
      sheet(accent,[[.405,.081,.145],[.353,.041,.199],[.205,-.153,.063],[.104,-.169,-.065],[-.012,-.172,-.162]],.009,8);
      sheet(color,[[.405,.076,.132],[.355,.035,.176],[.2,-.155,.018],[.081,-.153,-.131]],.018,6,.006);
      stripe(ivory,.144,.337,-.139,.116,.014,.028);
      stripe(ink,.071,.356,-.112,.201,.008,.026);
      const silk=mat('#e53591');
      loft(c,silk,[
        [.349,.13,.123,-.014],[.367,.163,.141,-.007,.008],[.402,.154,.125,.004,.007],
        [.448,.132,.11,.005,.005],[.473,.106,.087,.006]
      ],20);
      loft(c,color,[[.369,.157,.136,-.011],[.388,.167,.135,.002,.012],[.411,.159,.122,.002,.009]],20);
      orb(c,accent,-.119,.375,-.091,.05,.052,.054);
      sheet(silk,[[.37,-.13,-.094],[.26,-.156,-.07],[.191,-.106,-.094]],.03,4,.011);
      sheet(color,[[.359,-.148,-.102],[.282,-.184,-.103],[.211,-.174,-.168]],.035,4,.008);
      button(gold,-.118,.373,.024,.062);
      train(r,false);
      break;
    }
    case 3: { // Omar. A padded zip hoodie with a deep contrasting hood.
      sheet(ink,[[.415,-.105,.105],[.336,-.121,.121],[.04,-.062,.062]],.009,7);
      collar(ink);
      for(const s of [-1,1]){
        sheet(color,[[.393,s*.086,s*.167],[.331,s*.092,s*.167],[.088,s*.051,s*.105],[.003,s*.009,s*.027]],.014);
        stripe(brass,s*.098,.343,s*.007,.006,.011,.019);
        stripe(ink,s*.104,.011,s*.158,.087,.02,.013);
      }
      stripe(ink,0,.018,0,-.119,.019,.017);
      stripe(brass,0,.018,0,-.119,.006,.021);
      button(gold,0,.015,.015,.025);
      orb(c,accent,0,.349,.113,.21,.163,.139,14);
      loft(c,color,[
        [.344,.154,.143,.008],[.373,.194,.168,.018,.009],
        [.423,.19,.159,.045,.006],[.455,.165,.133,.066,.006],[.48,.136,.115,.085]
      ],20);
      for(const s of [-1,1]){
        button(brass,s*.09,.372,.014,.05);
        stripe(ivory,s*.091,.37,s*.078,.212+(s*.024),.011,.036);
        stripe(ink,s*.078,.214+(s*.024),s*.076,.192+(s*.024),.013,.037);
      }
      insignia(0,.299,.85);
      break;
    }
    case 4: { // Vera. Violet courtroom gown, starched tabs, gilt piping.
      collar(ivory,true);
      bib(ink,.413,.079);
      lapel(color,.404,.065,.061,.107);
      for(const s of [-1,1]){
        stripe(gold,s*.064,.341,s*.012,.103,.009,.025);
        sheet(ink,[[.19,s*.013,s*.024],[.06,s*.024,s*.045],[-.134,s*.043,s*.083]],.009);
        sheet(ivory,[[.409,s*.003,s*.039],[.369,s*.005,s*.047],[.238,s*.01,s*.061]],.032,3,.006);
      }
      button(gold,0,.392,.026,.048);
      button(accent,0,.392,.015,.056);
      for(let j=0;j<3;j++) button(gold,0,.153-j*.071,.011,.026);
      insignia(-.105,.294,.74);
      break;
    }
    case 5: { // Cal. Double-breasted pinstripe waistcoat with fob and silk tie.
      for(let j=-4;j<=4;j++){
        if(!j) continue;
        stripe(mat('#496389'),j*.042,.366,j*.04,-.026,.0035,.005);
      }
      bib(shirt,.41,.132);
      lapel(accent,.398,.123,.059,.092);
      sheet(ink,[[.384,-.028,.028],[.331,-.013,.013],[.199,-.028,.028],[.138,-.002,.002]],.019,3,.003);
      sheet(color,[[.372,-.017,.017],[.324,-.011,.011],[.192,-.024,.024],[.15,-.003,.003]],.024,3,.004);
      stripe(gold,0,.37,0,.168,.004,.028);
      plate(c,gold,0,.25,-.184,.047,.009,.005);
      for (const s of [-1,1]){
        for(let i=0;i<3;i++) button(gold,s*(.083-.01*i),.171-.063*i,.011,.014);
        sheet(ink,[[.09,s*.1,s*.159],[.075,s*.099,s*.157]],.011,2);
      }
      for(let i=0;i<=15;i++){
        const x=i/15;
        button(gold,.022+x*.108,.137-.042*x-.044*Math.sin(x*Math.PI),.0045,.023);
      }
      button(brass,.13,.078,.021,.02);
      button(ivory,.13,.078,.015,.026);
      insignia(-.127,.28,.7);
      break;
    }
    case 6: { // Mae. Crimson peplum suit. Gilt clasp and dramatic black revers.
      collar(ink);
      bib(ink);
      lapel(accent,.402,.073,.062,.112);
      for(const s of [-1,1]){
        sheet(color,[[.393,s*.081,s*.103],[.341,s*.12,s*.155],[.316,s*.106,s*.119]],.026,4);
        stripe(gold,s*.056,.34,s*.002,.071,.007,.026);
        sheet(accent,[[.066,s*.016,s*.047],[-.128,s*.082,s*.184]],.006);
        stripe(color,s*.041,.062,s*.134,-.124,.018,.011);
        for(let i=0;i<2;i++) button(gold,s*(.061+i*.006),.132-.059*i,.011,.022);
      }
      sheet(ink,[[.03,-.166,.166],[-.005,-.18,.18]],.01,12);
      plate(c,gold,0,.012,-.16,.04,.04,.008,Math.PI/4);
      plate(c,ink,0,.012,-.165,.023,.023,.006,Math.PI/4);
      insignia(-.117,.298,.95);
      break;
    }
    case 7: { // Noel. Founding partner's ivory dress tunic, epaulettes, rank and cord.
      collar(ink,true);
      loft(c,gold,[[.469,.094,.087],[.472,.095,.088],[.484,.09,.085],[.487,.085,.081]],20,.84);
      sheet(ink,[[.409,-.081,.081],[.324,-.067,.067],[.101,-.008,.008]],.008,6);
      lapel(mat('#e1ba7d'),.405,.104,.074,.105,.013);
      lapel(ivory,.399,.12,.081,.09,.02);
      stripe(gold,0,.33,0,-.13,.009,.017);
      for(const s of [-1,1]){
        const a=s===1?r.armR:r.armL;
        loft(a,brass,[
          [-.026,.108,.111],[-.018,.114,.117],[.028,.104,.112],
          [.063,.093,.1],[.079,.072,.078],[.088,.046,.047]
        ],14);
        cuff(a,gold,.009,.019,.114,.122,-.005,14);
        for(let i=0;i<5;i++){
          const angle=i*.42-.84;
          plate(a,gold,s*.11*Math.cos(angle),-.044,.115*Math.sin(angle),.012,.063,.022,s*.14);
        }
        stripe(gold,s*.087,.316,s*.013,.128,.009,.029);
        for(let i=0;i<4;i++) button(gold,s*(.091-i*.009),.22-i*.06,.013,.019);
      }
      sheet(ink,[[.014,-.202,.202],[-.031,-.207,.207]],.006,16);
      plate(c,brass,0,-.011,-.156,.088,.041,.012);
      plate(c,gold,0,-.011,-.165,.069,.031,.011);
      plate(c,ink,0,-.011,-.172,.019,.019,.006,Math.PI/4);
      for(let i=0;i<3;i++){
        stripe(i===1?ink:gold,.117+i*.02,.281,.116+i*.02,.238,.018,.016);
        button(brass,.116+i*.02,.23,.011,.018);
      }
      insignia(-.128,.273,.93);
      button(gold,0,.365,.029,.03);
      button(ink,0,.365,.018,.039);
      train(r,true);
      break;
    }
  }
}

// Iris's silk tails and Noel's short dress mantle. Each is a single indexed
// surface. The rows are integrated at nearly constant arc length so even a
// full-speed gust raises the fabric without stretching the weave.
function train(r,cape){
  const cols=cape?13:7,rows=15,strips=cape?1:2;
  const f=[],colors=[];
  const base=new T.Color(cape?'#f3e2c4':'#ea3a98');
  const trim=new T.Color(cape?'#c88b3b':'#f8a0d5');
  const edge=new T.Color(cape?'#121b34':'#862170');
  const line=new T.Color(cape?'#ffe29e':'#ffddeb');
  for(let i=0;i<strips;i++) for(let j=0;j<rows;j++) for(let k=0;k<cols;k++){
    const x=Math.min(k,cols-1-k),y=rows-j-1;
    const tone=y===1||x===1?trim:x===0||!y?edge:y===2?line:base;
    const shade=.67+.3*Math.sin(j*2.8/rows)+.14*Math.sin(k*2+i);
    colors.push(tone.r*shade,tone.g*shade,tone.b*shade);
    if(j&&k){
      const a=(i*rows+j)*cols+k;
      f.push(a-cols-1,a-1,a,a-cols-1,a,a-cols);
    }
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.53});
  const geo=new T.BufferGeometry();
  geo.setIndex(f);
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.07,.37),1.11);
  const cloth=attach(r.chest,material,geo);
  cloth.userData.dynamic=true;
  cloth.name=cape?'Founding partner':'Selvedge';
  r.train={cape,geo,cloth,cols,rows,strips};
  drape(r.train,0,0,0,0);
  geo.attributes.normal.setUsage(T.DynamicDrawUsage);
}

function drape(train,time,flow,across,lift){
  const {geo,cape,cols,rows,strips}=train;
  const pos=geo.attributes.position;
  for(let i=0;i<strips;i++){
    const len=cape?.75:i?.44:.59;
    const sign=i?1:-1;
    const span=len/(rows-1);
    let x=cape?-.046:sign*.057,y=cape?.413:.423,z=cape?.08:.103;
    for(let j=0;j<rows;j++){
      const u=j/(rows-1), wave=Math.sin(time*6.2-7.8*u+i);
      if(j){
        const tilt=(.83-.66*T.MathUtils.smoothstep(u,.04,.38))+.76*flow+.65*lift+.095*wave;
        const roll=(cape?-.11:sign*.42)+.11*wave+.7*across;
        x+=Math.sin(roll)*span;
        y-=Math.cos(tilt)*Math.cos(roll)*span;
        z+=Math.sin(tilt)*Math.cos(roll)*span;
      }
      const width=cape?.171+.105*u:.045+.014*Math.sin(u*Math.PI);
      for(let k=0;k<cols;k++){
        const v=k/(cols-1)*2-1;
        const fold=(cape?.022:.012)*Math.sin(8*v+wave*.68+u);
        const sweep=.036*u*Math.sin(time*4.7+u*7+i*4+v);
        const taper=cape?.095*u*v:.055*sign*u*v;
        pos.setXYZ((i*rows+j)*cols+k,
          x+width*v,
          y+sweep+Math.abs(v)*u*.027+taper,
          z+fold+.022*Math.cos(v*2.6)+.022*across*v);
      }
    }
  }
  // During a tuck or fall the free end can sweep below the floor. Project
  // along world up, compressing the last few centimetres without collapsing
  // neighboring rows. The actor can be non-uniformly scaled.
  const chest=train.cloth.parent;
  chest.updateWorldMatrix(true,false);
  const m=chest.matrixWorld.elements, x=m[1],y=m[5],z=m[9];
  const inv=1/(x*x+y*y+z*z);
  for(let i=0;i<pos.count;i++){
    const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i);
    const height=x*a+y*b+z*c+m[13];
    if(height<.047){
      const gap=.047-height;
      const move=(gap*gap/(.04+gap))*inv;
      pos.setXYZ(i,a+x*move,b+y*move,c+z*move);
    }
  }
  pos.needsUpdate=true;
  geo.computeVertexNormals();
}

export function animate(r,p,f){
  dress(r.garment);
  if(!r.pass&&!r.train)return;
  const {enemy}=f;
  const t=f.time||0;
  const dt=Math.min(.06,f.dt||0),blend=1-Math.exp(-13*dt);
  const speed=T.MathUtils.clamp((f.speed||0)/7.5,0,1.15);
  const yaw=enemy.yaw||0;
  const strafe=T.MathUtils.clamp(((enemy.vx||0)*Math.cos(yaw)-(enemy.vz||0)*Math.sin(yaw))/6.5,-1,1);
  const hit=enemy.flash||0;
  const roll=f.action==='roll'?Math.sin(f.u*Math.PI):0;
  const blast=f.action==='react'?Math.sin(Math.PI*f.u)**2:0;
  let m=r.drapeState;
  if(!m||f.fresh) m=r.drapeState={flow:speed,across:-strafe,lift:0,pitch:.12,side:0};
  const punch=f.action==='attack'?Math.sin(f.u*Math.PI):0;
  m.flow+=(speed-m.flow)*blend;
  m.across+=(-strafe-.38*r.chest.rotation.y-m.across)*blend;
  m.lift+=(roll+.83*blast+.35*punch+.68*hit-m.lift)*blend;
  if(r.train) {
    r.train.cloth.visible=f.action!=='seated';
    if(r.train.cloth.visible)drape(r.train,t,m.flow,m.across,m.lift);
  }
  if(r.pass){
    const pitch=Math.max(.04,-r.chest.rotation.x+.14+.8*m.lift+.19*m.flow*Math.sin(13*t));
    const side=m.across*.7+.045*Math.sin(4.8*t)+.15*m.flow*Math.sin(11*t);
    m.pitch+=(pitch-m.pitch)*blend;
    m.side+=(side-m.side)*blend;
    r.pass.rotation.set(m.pitch,.085*Math.sin(t*5),m.side);
  }
}

// One continuous garment. Each armhole has 16 vertices, traced over the
// shoulder and back under the arm in the same order as the sleeve sections.
// Pose in chest space. Transport each elliptical cross section around the
// shoulder and elbow independently of wrist twist, keeping its volume.
function garment(r,p,base,body,shirt,skin) {
  const raw=base.geometry,attr=raw.attributes;
  const pos=Array.from(attr.position.array),colors=Array.from(attr.color.array);
  const tint=base.material.color;
  for(let i=0;i<colors.length;i+=3){
    colors[i]*=tint.r;colors[i+1]*=tint.g;colors[i+2]*=tint.b;
  }
  base.removeFromParent();
  const first=body.findIndex(a=>a[0]===.237), last=first+4, n=20;
  const indices=[],arms=[];
  for(let i=0;i<raw.index.count;i+=6){
    const j=Math.floor(i/(6*n)), k=(i/6)%n;
    if(j>=first&&j<last&&((k>=3&&k<7)||(k>=13&&k<17))) continue;
    for(let u=i;u<Math.min(raw.index.count,i+6);u++)indices.push(raw.index.array[u]);
  }
  raw.dispose();

  const id=p.id,polo=id===1,roll=id===0||id===5,short=roll||polo;
  const t=(p.female?-.005:.002)+(id===3||id===4?.012:0);
  const flare=id===4?.023:0;
  // Distance along arm, half-width, half-depth, shoulder swing, elbow
  // flexion, bias, value, and exposed skin after rolled cuff.
  const sections=[
    [.019,.077+t,.098+t,.45,0,.001,.96],
    [.056,.084+t,.096+t,.75,0,.003,.99],
    [.097,.08+t,.09+t,1,0,.003,1],
  ];
  if(polo)sections.push(
    [.122,.082,.087,1,0,.005,.91],
    [.16,.084,.09,1,0,.001,1],
    [.162,.072,.077,1,0,0,.65,1],
    [.192,.073,.079,1,0,0,.91,1],
    [.24,.069,.07,1,0,0,1,1]);
  else if(roll)sections.push(
    [.164,.077+t,.08+t,1,0,.005,.94],
    [.197,.083+t,.084+t,1,0,.005,1],
    [.218,.08+t,.079+t,1,0,.008,.87],
    [.235,.086+t,.093+t,1,0,.003,1],
    [.25,.085+t,.088+t,1,0,.004,.93],
    [.255,.064+t,.069+t,1,0,0,.61,1]);
  else sections.push(
    [.146,.078+t,.083+t,1,0,.003,.95],
    [.202,.074+t,.076+t,1,0,.004,1],
    [.24,.072+t,.075+t,1,0,.006,.95]);
  if(short)sections.push(
    [.265,.063+t,.065+t,1,.04,0,.9,1],
    [.292,.061+t,.063+t,1,.22,0,.94,1],
    [.315,.061+t,.062+t,1,.5,0,.98,1],
    [.337,.062+t,.064+t,1,.79,0,.99,1],
    [.376,.066+t,.07+t,1,1,0,1,1],
    [.421,.063+t,.069+t,1,1,0,1,1],
    [.486,.053+t,.058+t,1,1,0,1,1],
    [.56,.046,.047,1,1,0,.97,1],
    [.611,.044,.044,1,1,0,.91,1],
    [.636,.035,.035,1,1,0,.85,1]);
  else sections.push(
    [.26,.078+t,.081+t,1,.04,.005,1],
    [.284,.074+t,.076+t,1,.17,.006,.88],
    [.301,.076+t,.08+t,1,.35,.007,.97],
    [.319,.073+t,.076+t,1,.53,.005,.93],
    [.341,.079+t,.081+t,1,.78,.008,.98],
    [.366,.077+t,.08+t,1,.97,.002,.91],
    [.404,.074+t,.077+t,1,1,.004,1],
    [.482,.068+flare,.072+flare,1,1,.004,1],
    [.514,.066+flare,.07+flare,1,1,.007,.91],
    [.543,.074+flare,.078+flare,1,1,.006,.98],
    [.568,.063+flare,.066+flare,1,1,.001,.86]);
  for (const sign of [-1,1]){
    const index=(x,y)=>(first+y)*n+(sign<0?n-x:x);
    let prev=[];
    for(let y=2;y<=4;y++)prev.push(index(3,y));
    for(let k=4;k<=7;k++)prev.push(index(k,4));
    for(let y=3;y>=0;y--)prev.push(index(7,y));
    for(let k=6;k>=3;k--)prev.push(index(k,0));
    prev.push(index(3,1));

    const spans=[],rim=prev;
    for(const [length,w,d,swing,flex,bias,value,bare] of sections){
      const start=pos.length/3;
      const tint=bare?skin.color:shirt.color;
      const row=[];
      spans.push({length,start,swing,flex});
      for(let i=0;i<16;i++){
        const a=i*TAU/16,c=Math.cos(a),s=Math.sin(a);
        const fold=bias*Math.sin(a*2+length*42);
        const detail=value*(1+.027*Math.sin(a*3+8*length));
        const armpit=1-Math.max(0,-s)*Math.max(0,.42-2.5*length);
        const shade=detail*armpit;
        row.push(start+i);
        pos.push(sign*fold,s*(w+.75*fold),-c*(d+.75*fold));
        colors.push(tint.r*shade,tint.g*shade,tint.b*shade);
      }
      for(let i=0;i<16;i++){
        const j=(i+1)%16,a=prev[i],b=prev[j],c=row[i],d=row[j];
        if(sign>0)indices.push(c,a,b,c,b,d);
        else indices.push(c,b,a,c,d,b);
      }
      prev=row;
    }
    const tag=sign>0?'R':'L';
    arms.push({arm:r['arm'+tag],fore:r['fore'+tag],out:new T.Vector3(sign,0,0),spans,rim});
  }
  const geo=new T.BufferGeometry();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.55});
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,.34,0),1.14);
  const obj=attach(r.chest,material,geo);
  obj.name='Set-in sleeves';
  obj.userData.dynamic=true;
  r.garment={geo,rest:new Float32Array(pos),arms};
  dress(r.garment);
  geo.attributes.normal.setUsage(T.DynamicDrawUsage);
}

const upper=new T.Vector3(),lower=new T.Vector3(),center=new T.Vector3(),point=new T.Vector3();
const shoulder=new T.Quaternion(),elbow=new T.Quaternion(),frame=new T.Quaternion();
const relax=new Float32Array(48);
function dress({geo,rest,arms}) {
  const pos=geo.attributes.position;
  for(const {arm,fore,out,spans,rim} of arms) {
    upper.set(0,-1,0).applyQuaternion(arm.quaternion);
    lower.set(0,-1,0).applyQuaternion(fore.quaternion).applyQuaternion(arm.quaternion);
    shoulder.setFromUnitVectors(out,upper);
    elbow.setFromUnitVectors(upper,lower).multiply(shoulder);
    for(const {length,start,swing,flex} of spans){
      center.copy(arm.position).addScaledVector(upper,Math.min(length,.315));
      if(length>.315)center.addScaledVector(lower,length-.315);
      if(swing<1) frame.identity().slerp(shoulder,swing);
      else frame.copy(shoulder).slerp(elbow,flex);
      for(let j=start;j<start+16;j++) {
        point.fromArray(rest,j*3).applyQuaternion(frame).add(center);
        pos.setXYZ(j,point.x,point.y,point.z);
      }
    }
    // Ease the two rows of sleeve-head gathering over a raised shoulder.
    const start=spans[0].start, xyz=pos.array;
    for(let row=1;row>=0;row--){
      const j=start+row*16;
      for(let i=0;i<16;i++){
        const a=row?j+i-16:rim[i],b=j+i+16;
        const left=j+(i+15)%16,right=j+(i+1)%16;
        const t=row?.15:.31;
        for(let k=0;k<3;k++){
          relax[i*3+k]=xyz[(j+i)*3+k]*(.7-2*t)
            +.15*(xyz[left*3+k]+xyz[right*3+k])+t*(xyz[a*3+k]+xyz[b*3+k]);
        }
      }
      xyz.set(relax,j*3);
    }
  }
  pos.needsUpdate=true;
  geo.computeVertexNormals();
}
