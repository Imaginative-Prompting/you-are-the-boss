// THE CLOUD • Eleven fifty-nine, forever.
import * as T from 'three'

const ink=0x101222, onyx=0x282535, plum=0x562549, ruby=0x922e56
const gold=0xf4b956, champagne=0xffdf9c, brass=0xa96628, bronze=0x6f3920, shade=0x49271f
const silver=0xeae5d9, steel=0x6d7587, porcelain=0xfff5db
// Bit 24 marks a self-lit panel.
const ember=0x1ff6307, light=0x1ffbc40, pearl=0x1fff3b5
const {sin,cos,PI,hypot,max,min}=Math, turn=2*PI
const sat = v => min(1,max(0,v))
function ease(a,b,x){const n=sat((x-a)/(b-a));return n*n*(3-2*n)}
function pivot(parent,name,x=0,y=0,z=0) {
  const g=new T.Group()
  g.name=name;g.position.set(x,y,z);parent.add(g)
  return g
}

// Hand-cut panels and radial machine parts are batched directly into two
// triangle buffers per moving piece. No meshes for individual fittings.
class Forge {
  constructor(root,mat) {
    this.root=root;this.mat=mat
    this.p=[[],[]];this.c=[[],[]];this.indices=[[],[]]
    this.mirror=1
    this.swatch=new T.Color()
  }
  face(c,a,b,d,e) {
    const m=c>>>24, p=this.p[m], colors=this.c[m], s=this.mirror
    const index=this.indices[m],offset=p.length/3
    const {r,g,b:blue}=this.swatch.setHex(c & 0xffffff)
    p.push(s*a[0],a[1],a[2],s*b[0],b[1],b[2],s*d[0],d[1],d[2])
    colors.push(r,g,blue,r,g,blue,r,g,blue)
    index.push(offset,offset+1,offset+2)
    if(e) {
      p.push(s*e[0],e[1],e[2])
      colors.push(r,g,blue)
      index.push(offset,offset+2,offset+3)
    }
  }
  skin(c,u,v,seal=true) {
    for(let i=0;i<u.length-(seal?0:1);i++){
      const j=(i+1)%u.length
      this.face(c,u[i],u[j],v[j],v[i])
    }
  }
  cap(c,v) {
    for(let i=2;i<v.length;i++)this.face(c,v[0],v[i-1],v[i])
  }
  // Variable elliptical cross sections [elevation, width, depth, z, x].
  hull(c,rows,n=12,phase=.5,cap=true) {
    let prev
    for(const [y,rx,rz,z=0,x=0] of rows) {
      const row=Array.from({length:n},(_,i)=>{
        const a=(i+phase)*turn/n
        return [x+sin(a)*rx,y,z+cos(a)*rz]
      })
      if(prev)this.skin(c,prev,row)
      else if(cap)this.cap(c,row)
      prev=row
    }
    if(cap)this.cap(c,prev)
  }
  // Bevel is a fraction of the panel, depth grows away from view.
  plaque(c,poly,z,depth=0,bevel=.12,rim=c) {
    const front=poly.map(([x,y,d=0])=>[x,y,z+d])
    const cx=front.reduce((a,v)=>a+v[0],0)/poly.length
    const cy=front.reduce((a,v)=>a+v[1],0)/poly.length
    if(depth===0){this.cap(c,front);return}
    const back=front.map(([x,y,d])=>[x,y,d+depth])
    if(bevel>0) {
      const inset=front.map(([x,y,d])=>[x+bevel*(cx-x),y+bevel*(cy-y),d-Math.sign(depth)*min(.027,Math.abs(depth)*.28)])
      this.cap(c,inset);this.skin(rim,inset,front)
    } else this.cap(c,front)
    this.skin(c,front,back);this.cap(c,back)
  }
  rod(c,a,b,r,s=r,n=6) {
    const p=new T.Vector3(...a),q=new T.Vector3(...b)
    const axis=q.clone().sub(p).normalize()
    const u=new T.Vector3(0,0,1)
    if(Math.abs(axis.z)>.9)u.set(1,0,0)
    u.cross(axis).normalize()
    const v=axis.clone().cross(u)
    const lo=[],hi=[]
    for(let i=0;i<n;i++){
      const t=turn*i/n
      const d=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t))
      lo.push(p.clone().addScaledVector(d,r).toArray());hi.push(q.clone().addScaledVector(d,s).toArray())
    }
    this.skin(c,lo,hi);this.cap(c,lo);this.cap(c,hi)
  }
  arc(c,x,y,z,r,R,d=0,a=0,b=turn,n=32) {
    let prev
    for(let i=0;i<=n;i++) {
      const t=a+(b-a)*i/n
      const u=sin(t),v=cos(t)
      const row=[[x+r*u,y+r*v,z],[x+R*u,y+R*v,z]]
      if(d)row.push([x+R*u,y+R*v,z+d],[x+r*u,y+r*v,z+d])
      if(prev)this.skin(c,prev,row,!!d)
      if(d&&(i===0||i===n)&&b-a<turn-.01)this.cap(c,row)
      prev=row
    }
  }
  // Local y is radial, zero angle is noon.
  radial(c,t,x,y,poly,z,d=0,bevel=.12) {
    this.plaque(c,poly.map(([u,v,w=0])=>[x+v*sin(t)+u*cos(t),y+v*cos(t)-u*sin(t),w]),z,d,bevel)
  }
  diamond(c,x,y,z,w,h,d=0) {
    this.plaque(c,[[x,y+h],[x+w,y],[x,y-h],[x-w,y]],z,d,.26)
  }
  finish() {
    for(let i=0;i<2;i++) {
      if(!this.p[i].length)continue
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(this.p[i],3))
      g.setAttribute('color',new T.Float32BufferAttribute(this.c[i],3))
      g.setIndex(this.indices[i])
      g.computeVertexNormals()
      const shell=new T.Mesh(g,this.mat[i])
      shell.name=this.root.name+(i?' · current':' · casing')
      shell.userData.dynamic=true
      shell.castShadow=!i;shell.receiveShadow=!i
      this.root.add(shell)
    }
  }
}

function chassis(root,mat) {
  const f=new Forge(root,mat)
  // Body, waist, neck and stepped power-supply enclosure.
  f.hull(ink,[[-.77,.16,.14],[-.63,.34,.22],[-.26,.43,.29],[.12,.685,.375],[.35,.71,.32],[.51,.47,.245],[.55,.23,.2]],14)
  f.hull(ink,[[.48,.171,.15],[.72,.155,.142,-.06]],12)
  f.hull(brass,[[.433,.286,.268],[.544,.267,.236],[.596,.18,.192]],14)
  for(let i=0;i<4;i++){
    const y=.557+i*.038
    f.hull(i===0?gold:i===2?champagne:onyx,[[y,.188-i*.006,.191-i*.008,-.016*i],[y+.021,.183-i*.005,.189-i*.008,-.016*i]],14,.5,false)
  }
  for(let i=0;i<4;i++) {
    const y=-.63+i*.117, w=.36+i*.038,d=.25+i*.021
    f.hull(i===0?brass:onyx,[[y-.03,w-.047,d-.026],[y+.02,w,d],[y+.052,w,d],[y+.074,w-.02,d-.01]],10)
    f.hull(i===0?champagne:gold,[[y+.032,w+.004,d+.004],[y+.045,w+.004,d+.004]],10,.5,false)
  }
  for(const side of [-1,1]) {
    f.mirror=side
    // Gold interconnects braid up into the dark cervical piston.
    for(let i=0;i<3;i++){
      f.rod(i===1?gold:steel,[.182+i*.02,.506,.112],[.075+i*.032,.69,.025],.018,.011)
      f.rod(ink,[.097+i*.047,.513,-.125],[.089+i*.013,.69,-.099],.023,.014)
    }
    // Raised, angular collar and suit lapels.
    f.plaque(plum,[[.1,.33],[.24,.67,.17],[.43,.73,.31],[.64,.39,.16],[.34,.17]],-.28,.14,.13,gold)
    f.plaque(gold,[[.13,.45],[.37,.73,.25],[.43,.73,.3],[.18,.37]],-.304,.042,.1,champagne)
    f.plaque(brass,[[.05,.09],[.17,.38],[.55,.51,.1],[.71,.38,.24],[.6,.063,.17],[.275,-.12,.03]],-.35,.25,.18,gold)
    f.plaque(gold,[[.104,.082],[.245,.315],[.58,.415,.1],[.614,.23,.097],[.36,.027]],-.381,.085,.18,champagne)
    f.plaque(champagne,[[.045,.18],[.26,.482,.043],[.36,.509,.075],[.16,.24]],-.385,.05,.18)
    f.plaque(ink,[[.27,.116],[.587,.32,.105],[.575,.277,.092],[.25,.064]],-.404)
    f.plaque(light,[[.287,.112],[.571,.29,.09],[.56,.276,.087],[.276,.089]],-.411)
    // Rear shoulder housings, arms of the turbine.
    f.plaque(brass,[[.185,.36],[.47,.53,-.08],[.69,.375,-.16],[.59,.11,-.04],[.256,.03]],.36,-.21,.16,gold)
    for(let i=0;i<3;i++) {
      const y=.424-i*.051
      f.plaque(i===1?champagne:gold,[[.305,y-.08],[.53,y+.002,-.07],[.588,y-.021,-.094],[.36,y-.108]],.39,-.05,.11)
    }
    for(let i=0;i<3;i++) {
      const x=.49-.035*i,y=-.05-i*.126
      f.plaque(i===0?gold:brass,[[.135,y-.06],[x+.071,y+.153,.145],[x,y+.014,.132],[.07,y-.191,.02]],-.371+i*.027,.178,.19,champagne)
      f.plaque(i===2?brass:gold,[[.113,y-.04],[x+.062,y+.153,-.137],[x,y+.013,-.129],[.086,y-.169,-.018]],.36-i*.029,-.13,.15)
      f.rod(bronze,[x+.035,y+.09,-.089],[x-.058,y-.06,.178],.05,.028)
    }
    f.rod(gold,[.369,.135,.32],[.495,.167,.37],.14,.106,10)
    f.rod(ink,[.558,.124,.183],[.39,-.4,.249],.055)
    f.rod(champagne,[.529,.036,.202],[.429,-.285,.23],.06,.062,10)
    // Three layers of black fan baffles between breastplate and arm.
    for(let i=0;i<3;i++) {
      const y=.227-.063*i
      f.plaque(onyx,[[.435,y-.139],[.651,y,.124],[.609,y-.077,.096],[.405,y-.188]],-.361,.141,.12,brass)
    }
  }
  f.mirror=1
  // Front power knot and a gilded, split tie.
  f.diamond(ink,0,.12,-.4,.234,.298,.129)
  f.diamond(gold,0,.12,-.446,.194,.263,.067)
  f.diamond(bronze,0,.12,-.481,.129,.201,.049)
  f.diamond(ember,0,.12,-.504,.098,.173)
  f.diamond(pearl,0,.12,-.507,.043,.135)
  // Gilt facets on either side of the core, held by four corner clamps.
  for(const side of [-1,1]){
    f.mirror=side
    f.plaque(champagne,[[.019,.38],[.176,.169],[.152,.177]],-.479)
    f.plaque(brass,[[.187,.087],[.032,-.103],[.111,.031]],-.477)
    f.plaque(bronze,[[.195,.182],[.222,.124],[.183,.055],[.155,.121]],-.452,.048,.17,gold)
    f.diamond(champagne,.194,.12,-.477,.012,.036)
    for(let i=0;i<3;i++) {
      const x=.281+.055*i
      f.plaque(gold,[[x,.199,.016*i],[x+.023,.209,.016*i],[x+.104,.332,.017*i],[x+.082,.321,.017*i]],-.414)
    }
  }
  f.mirror=1
  f.plaque(ink,[[0,-.05],[.113,-.164],[.167,-.506,.09],[0,-.759,.131],[-.167,-.506,.09],[-.113,-.164]],-.425,.103,.135,gold)
  f.plaque(plum,[[0,-.104],[.077,-.173],[.116,-.49,.08],[0,-.683,.128],[-.116,-.49,.08],[-.077,-.173]],-.468,.047,.18,ruby)
  f.plaque(gold,[[0,-.102],[.023,-.199,.019],[.016,-.556,.11],[0,-.638,.121],[-.016,-.556,.11],[-.023,-.199,.019]],-.493)
  // Recessed rear clockwork.
  f.rod(ink,[0,.055,.17],[0,.055,.441],.34,.344,26)
  f.arc(brass,0,.055,.388,.327,.374,.066,0,turn,36)
  f.arc(champagne,0,.055,.452,.313,.353,.016,0,turn,36)
  f.arc(ember,0,.055,.47,.292,.302)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    f.radial(ink,a,0,.055,[[0,.35],[.016,.37],[0,.422],[-.016,.37]],.459,-.058,.156)
    f.radial(i%3===0?pearl:brass,a,0,.055,[[0,.327],[.014,.344],[0,.366],[-.014,.344]],.474)
  }
  f.finish()
}

function rotor(root,mat) {
  const f=new Forge(root,mat)
  for(let i=0;i<12;i++) {
    const t=i*PI/6
    f.radial(i%2?brass:gold,t,0,0,[[-.03,.108],[.058,.274],[.151,.232],[.015,.099]],0,.027,.2)
    f.radial(i%2?gold:champagne,t,0,0,[[-.01,.124],[.076,.252],[.144,.227],[.028,.106]],.037)
    f.radial(ink,t,0,0,[[.034,.136],[.098,.233],[.119,.225]],.038)
    f.arc(i%3===0?pearl:light,0,0,.02,.31,.322,0,t-.04,t+.04,1)
  }
  f.rod(ink,[0,0,-.01],[0,0,.034],.161,.126,18)
  f.arc(gold,0,0,.037,.112,.136,.035)
  f.arc(light,0,0,.046,.069,.104)
  f.diamond(pearl,0,0,.061,.054,.067)
  f.finish()
}

function crown(root,mat) {
  const f=new Forge(root,mat)
  f.hull(ink,[[-.235,.065,.07,-.093],[-.145,.14,.132,-.067],[.043,.219,.219],[.14,.207,.201],[.251,.111,.125]],16)
  f.hull(steel,[[.078,.215,.213],[.195,.227,.23,-.017],[.265,.15,.189,-.043],[.298,.056,.113,-.068]],14)
  f.hull(gold,[[.039,.222,.23],[.08,.228,.22],[.093,.224,.215]],16,.5,false)
  f.hull(bronze,[[-.103,.164,.173,-.015],[-.078,.179,.179,-.012]],14,.5,false)
  // Hair is a cascade of bright metal vanes cresting toward one temple.
  // Raised spines let the catchlight travel all the way over the head.
  for(let i=-4;i<=4;i++){
    const a=i*.219, u=Math.abs(a), x=i*.051
    const row=(k,y,z,w,h,drift=0)=>[
      [x*k-w+drift,y-u*.02,z],
      [x*k-w*.38+drift,y+h*.8,z-.006],
      [x*k+w*.31+drift,y+h,z-.009],
      [x*k+w+drift,y-.011,z]
    ]
    const y=.353-.12*u
    const layers=[
      row(.84,.144,-.243+.152*u,.027,.014),
      row(.99,.189,-.286+.114*u,.031,.024,.015),
      row(1.02,y-.045,-.305+.129*u,.031,.03,.027),
      row(.97,y,-.242+.139*u,.036,.034,.041),
      row(1.01,y+.012,-.112+.119*u,.033,.027,.034),
      row(1.012,y-.031,.078+.044*u,.034,.026,.014),
      row(.902,y-.114,.208-.033*u,.03,.023,-.013),
      row(.647,.088,.236-.047*u,.023,.014,-.011),
    ]
    for(let k=1;k<layers.length;k++){
      const a=layers[k-1], b=layers[k]
      for(let j=0;j<3;j++)f.face(j===0?0xa49f9e:j===1?porcelain:silver,a[j],a[j+1],b[j+1],b[j])
      f.face(steel,a[3],a[0],b[0],b[3])
    }
  }
  // The rear of the mask is a tiny bank of stacked server blades.
  f.plaque(onyx,[[-.12,.106],[.12,.106],[.103,-.063,-.029],[0,-.171,-.067],[-.103,-.063,-.029]],.218,-.055,.096,brass)
  for(let i=0;i<5;i++) {
    const w=.088-.009*i, y=.068-.038*i
    f.plaque(ink,[[-w,y],[w,y],[w-.005,y-.028],[-w+.005,y-.028]],.239-.007*i,-.053,.153,champagne)
    f.plaque(i===0?light:brass,[[-w*.77,y-.008],[w*.73,y-.008],[w*.72,y-.013],[-w*.78,y-.013]],.256-.007*i)
  }
  f.diamond(gold,0,-.084,.215,.035,.065,-.039)
  f.diamond(pearl,0,-.084,.229,.013,.029)
  for(const side of [-1,1]) {
    f.mirror=side
    f.plaque(gold,[[0,.167],[.199,.189,.117],[.256,.235,.17],[.198,.041,.089],[.04,-.041]],-.248,.098,.17,champagne)
    f.plaque(ink,[[0,.065],[.215,.143,.091],[.172,.004,.064],[.042,-.055]],-.288,.064,.115,bronze)
    f.plaque(light,[[.012,.032],[.187,.106,.071],[.128,.028,.041],[.071,.002]],-.312)
    f.plaque(pearl,[[.037,.033],[.17,.083,.06],[.085,.026,.011]],-.319)
    f.plaque(gold,[[.049,-.039],[.193,.012,.095],[.172,-.085,.125],[.065,-.208,.029]],-.248,.08,.18,champagne)
    f.plaque(brass,[[.048,-.034],[.162,.001,.056],[.132,-.052,.068],[.068,-.123,.029]],-.276,.05,.19)
    for(let i=0;i<3;i++){
      const y=-.024-i*.022
      f.plaque(ink,[[.085,y],[.148-i*.01,y+.022,.046-i*.009],[.135-i*.009,y+.01,.039-i*.008],[.083,y-.009]],-.277+.009*i)
    }
    f.rod(brass,[.156,.017,.021],[.239,.017,.021],.109,.085,12)
    f.rod(ink,[.236,.017,.021],[.252,.017,.021],.079,.073,16)
    f.rod(gold,[.248,.017,.021],[.264,.017,.021],.06,.055,12)
    f.rod(bronze,[.261,.017,.021],[.27,.017,.021],.043,.036,10)
    f.rod(light,[.269,.017,.021],[.272,.017,.021],.027,.018,8)
    f.plaque(gold,[[.184,.008],[.294,.17,.09],[.344,.357,.177],[.212,.217,.04]],-.068,.082,.29,champagne)
    f.plaque(ink,[[.226,.073],[.286,.183,.08],[.326,.302,.151],[.231,.184,.04]],-.086,.027,.195,brass)
    f.plaque(brass,[[.192,.046],[.218,.129,.025],[.299,.234,.064],[.269,.139,.042]],.052,-.057,.22,gold)
    f.plaque(brass,[[.063,.078],[.171,.124,-.035],[.142,-.032,-.053],[.057,-.137,-.059]],.212,-.098,.22,gold)
    f.plaque(ink,[[.082,.042],[.142,.082,-.034],[.12,-.014,-.027],[.073,-.077,-.035]],.232,-.045,.12,gold)
    f.plaque(brass,[[.031,.14],[.193,.14,.092],[.219,.185,.135],[.068,.182,.039]],-.269,.036,.119,champagne)
  }
  f.mirror=1
  f.diamond(brass,0,.098,-.27,.039,.078,.038)
  f.diamond(champagne,0,.098,-.284,.02,.051)
  f.diamond(gold,0,-.093,-.291,.081,.151,.104)
  f.diamond(ink,0,-.095,-.322,.039,.115,.032)
  f.diamond(light,0,-.085,-.34,.008,.066)
  f.finish()
}

function halo(root,mat) {
  const f=new Forge(root,mat)
  f.arc(champagne,0,0,-.018,.675,.69,.036,0,turn,72)
  f.arc(brass,0,0,-.025,.716,.79,.05,0,turn,72)
  for(const s of [-1,1]) {
    f.arc(light,0,0,s*.029,.782,.798,0,0,turn,72)
    f.arc(ink,0,0,s*.027,.717,.773,0,0,turn,72)
    for(let j=0;j<60;j++) {
      const t=j*PI/30, marker=j%5===0
      f.arc(marker?pearl:gold,0,0,s*.031,marker?.716:.742,.772,0,t-.007,t+.007,1)
    }
  }
  for(let j=0;j<12;j++) {
    const t=PI*j/6
    const end=j%3?.87:.948
    f.radial(gold,t,0,0,[[0,.764],[.043,.806],[0,end],[-.043,.806]],-.015,.03,.25)
    f.arc(gold,0,0,0,.815,.824,.012,t+.056,t+.455,7)
    if(j%3===0) {
      for(const u of [-1,1]){
        f.radial(ink,t,0,0,[[0,.711],[.028,.804],[0,.916],[-.028,.804]],.027*u)
        f.radial(pearl,t,0,0,[[0,.731],[.015,.804],[0,.89],[-.015,.804]],.034*u)
        f.radial(champagne,t+.084*u,0,0,[[-.015,.786],[.011,.802],[0,.883]],-.009,.018,.23)
      }
    } else {
      f.radial(light,t,0,0,[[0,.643],[.009,.681],[0,.739],[-.009,.681]],-.012)
    }
  }
  f.finish()
}
function hands(root,mat) {
  const f=new Forge(root,mat)
  // Five minutes to midnight. The hands snap forward as the CEO commits.
  f.rod(brass,[0,0,-.038],[0,0,.05],.106,.097,18)
  f.rod(ink,[0,0,.04],[0,0,.062],.085,.079,18)
  f.diamond(gold,0,0,.068,.042,.064,-.026)
  f.diamond(pearl,0,0,.079,.017,.032)
  for(const [t,length,width] of [[-.503,.49,.04],[.012,.67,.022]]){
    f.radial(brass,t,0,0,[[-width,-.139],[-width,.304],[0,length],[width,.304],[width,-.139]],-.004,.029,.12)
    f.radial(gold,t,0,0,[[0,.117],[-width*1.45,length*.71],[0,length],[width*1.45,length*.71]],.026,-.054,.17,champagne)
    for(const s of [-1,1]) f.radial(light,t,0,0,[[0,.116],[-width*.37,length*.71],[0,length*.946],[width*.37,length*.71]],.045*s)
  }
  f.finish()
}

function buildArm(parent,mat,side) {
  const upper=pivot(parent,'Armature',side*.732,.391,.023)
  const lower=pivot(upper,'Cuff',0,-.63,0)
  const f=new Forge(upper,mat),g=new Forge(lower,mat)
  f.mirror=g.mirror=side
  f.hull(ink,[[-.7,.123,.137],[-.53,.127,.146],[-.264,.172,.168],[-.098,.193,.19],[.06,.134,.13]],12)
  // Gilded shoulder covers over dark, ventilated enamel, step by step.
  f.hull(brass,[[-.215,.263,.226,0,.045],[.039,.304,.294,0,.049],[.189,.206,.209,0,.046],[.224,.126,.115,0,.038]],12)
  f.hull(ink,[[-.198,.266,.231,0,.045],[-.154,.287,.256,0,.048],[-.062,.299,.28,0,.05],[.028,.309,.293,0,.05]],12,.5,false)
  f.hull(gold,[[-.208,.274,.231,0,.046],[-.186,.293,.254,0,.048],[-.173,.289,.252,0,.048]],12,.5,false)
  f.hull(champagne,[[-.139,.296,.257,0,.05],[-.118,.294,.26,0,.05]],12,.5,false)
  f.hull(gold,[[-.016,.324,.307,0,.052],[.021,.318,.304,0,.052],[.166,.241,.22,0,.049],[.202,.202,.169,0,.047]],12)
  f.hull(onyx,[[-.46,.144,.153],[-.313,.162,.164],[-.269,.139,.149]],12)
  for(const sign of [-1,1]){
    const z=.303*sign
    f.plaque(brass,[[-.097,.069,-.044*sign],[.068,.139,-.063*sign],[.218,.074,-.068*sign],[.154,-.093,-.023*sign],[.061,-.164,-.058*sign],[-.047,-.096,-.017*sign]],z,-.088*sign,.108,gold)
    f.plaque(plum,[[-.092,.042,-.016*sign],[.051,.108,-.041*sign],[.196,.051,-.019*sign],[.141,-.073,-.006*sign],[.059,-.132,-.023*sign],[-.033,-.074,-.014*sign]],z+.018*sign,-.051*sign,.09,ink)
    f.diamond(gold,.053,-.027,z+.045*sign,.033,.057,-.018*sign)
    f.diamond(pearl,.053,-.027,z+.051*sign,.009,.039)
    for(let i=0;i<3;i++)for(const s of [1,-1]) {
      const y=.017-i*.024,x=.053+s*.039,u=.053+s*(.114-.014*i)
      f.plaque(champagne,[[x,y],[u,y+.01],[(x+u*3)*.25,y-.011],[x,y-.014]],z+.042*sign)
    }
    f.rod(steel,[.034,-.243,sign*.14],[.033,-.541,sign*.111],.035,.022)
    f.rod(brass,[.057,-.244,sign*.149],[.057,-.443,sign*.144],.036,.039)
  }
  // Wing-shaped side plates break up the silhouette of the upper arms.
  for(let i=0;i<3;i++) {
    const z=.119-i*.119, x=.272+.016*i
    f.plaque(i===1?gold:brass,[[x,.139],[x+.124,.247],[x+.144,.206],[x+.076,-.058],[x,-.146]],z-.082,.1,.272,champagne)
    f.plaque(ink,[[x+.04,.117],[x+.12,.202],[x+.076,.018]],z-.111)
  }
  f.hull(brass,[[-.508,.147,.15],[-.478,.159,.162],[-.458,.155,.155]],12,.5,false)
  f.rod(gold,[.082,-.621,0],[.164,-.621,0],.143,.103,10)
  f.rod(ink,[.158,-.621,0],[.179,-.621,0],.089,.087,12)
  f.rod(brass,[.168,-.621,0],[.191,-.621,0],.052,.043,10)
  f.rod(light,[.187,-.621,0],[.196,-.621,0],.03,.023)
  g.hull(ink,[[-.591,.081,.091],[-.47,.125,.126],[-.193,.165,.167],[.09,.101,.101]],12)
  g.hull(gold,[[-.487,.128,.133],[-.427,.164,.165],[-.178,.19,.204],[-.102,.164,.175]],12)
  g.hull(brass,[[-.476,.143,.141],[-.451,.156,.158]],12,.5,false)
  g.hull(ink,[[-.457,.161,.162],[-.427,.171,.175],[-.399,.171,.176]],12,.5,false)
  g.hull(silver,[[-.561,.114,.113],[-.546,.126,.126],[-.487,.128,.127]],12,.5,false)
  g.hull(champagne,[[-.518,.129,.127],[-.506,.131,.129]],12,.5,false)
  g.hull(ink,[[-.392,.172,.175],[-.176,.195,.205],[-.121,.178,.18]],12,.5,false)
  for(const sign of [-1,1]){
    const z=.204*sign
    g.plaque(brass,[[-.125,-.178,-.071*sign],[.118,-.081,-.06*sign],[.124,-.319,-.062*sign],[.044,-.415,-.042*sign],[-.072,-.334,-.034*sign]],z,-.061*sign,.168,gold)
    g.plaque(plum,[[-.076,-.201,-.015*sign],[.092,-.124,-.022*sign],[.081,-.316,-.026*sign],[.044,-.379,-.033*sign],[-.047,-.321,-.02*sign]],z,-.041*sign,.133,bronze)
    for(let i=0;i<3;i++){
      const x=i*.035
      g.plaque(i===1?light:champagne,[[x-.048,-.227+.017*i],[x-.024,-.218+.017*i],[x+.007,-.311-.021*i],[x-.006,-.286-.019*i]],z+.012*sign)
    }
  }
  g.plaque(gold,[[.092,-.122],[.193,.071],[.244,-.074],[.192,-.347],[.102,-.467]],-.083,.176,.158,champagne)
  g.rod(ink,[.229,-.101,0],[.26,-.101,0],.071,.059,8)
  g.rod(brass,[.253,-.101,0],[.269,-.101,0],.053,.043,8)
  g.rod(light,[.266,-.101,0],[.274,-.101,0],.026,.022,4)
  for(const s of [-1,1]) {
    g.rod(ink,[.173,-.341,s*.049],[.23,-.171,s*.056],.015,.02)
    g.rod(champagne,[.174,-.34,s*.034],[.22,-.176,s*.032],.011,.009)
  }
  g.rod(gold,[.089,-.535,0],[.146,-.535,0],.051,.043,10)
  g.rod(ink,[.144,-.535,0],[.153,-.535,0],.038,.03,8)
  g.rod(light,[.151,-.535,0],[.156,-.535,0],.024,.012,4)
  g.hull(onyx,[[-.713,.074,.098],[-.62,.107,.132],[-.531,.078,.082]],8)
  g.rod(brass,[.069,-.635,0],[.111,-.653,0],.085,.07,8)
  g.rod(gold,[.104,-.653,0],[.124,-.655,0],.072,.044,8)
  for(let i=0;i<4;i++){
    const z=(i-1.5)*.059
    const tip=-.831+.012*Math.abs(i-1)+.012*(i===3)
    g.rod(gold,[.03,-.68,z],[.004,-.772,z*1.09],.037,.03)
    g.rod(ink,[.009,-.758,z*1.09],[-.014,tip,z*1.15],.029,.032)
    g.rod(champagne,[-.001,-.783,z*1.09],[-.013,tip+.012,z*1.15],.037,.032)
    g.rod(gold,[-.011,tip,z*1.15],[-.11,tip-.09,z*1.1],.039,.004)
  }
  g.rod(gold,[-.01,-.604,-.079],[-.105,-.7,-.122],.054,.036)
  g.rod(gold,[-.105,-.7,-.122],[-.157,-.778,-.098],.036,.008)
  f.finish();g.finish()
  return {upper,lower,side,palm:pivot(lower,'Terminal',0,-.675,0)}
}

function tails(root,mat,rig) {
  const f=new Forge(root,mat)
  rig.tailtips=[]
  f.hull(onyx,[[-.807,.039,.056,.12],[-.376,.197,.162],[-.144,.283,.209],[.097,.298,.21]],10)
  for(let j=0;j<4;j++) {
    const y=-.187-.116*j, r=.205-j*.037
    f.hull(j===3?gold:ink,[[y-.078,r-.012,r*.894,.018+j*.027],[y+.073,r+.025,r,.018+j*.027]],10)
    f.hull(j===3?light:brass,[[y-.065,r-.003,r*.943,.018+j*.027],[y-.046,r+.002,r*.964,.018+j*.027]],10,.5,false)
  }
  for(const side of [-1,1]){
    f.mirror=side
    rig.tailtips.push(pivot(root,'Rail outlet',side*.239,-.704,.402))
    const shape=[[.024,.064],[.309,.05],[.387,-.59,.038],[.217,-.989,.174],[.093,-.523,.044]]
    f.plaque(brass,shape,-.179,.303,.1,gold)
    for(const z of [-1,1]) {
      const face=z<0?-.217:.159
      f.plaque(gold,shape,face,-z*.079,.098,champagne)
      f.plaque(plum,[[.045,.025],[.272,.031],[.348,-.537,.042],[.217,-.891,.149],[.115,-.466,.037]],face+.034*z,-z*.047,.139,ink)
      f.plaque(brass,[[.187,-.116],[.218,-.082],[.302,-.557,.055],[.225,-.787,.12]],face+.062*z,-z*.035,.082,gold)
      for(let i=0;i<3;i++){
        const y=-.111-i*.081, x=.115+.011*i
        f.plaque(i===0?champagne:gold,[[x,y-.077],[x+.192,y+.019],[x+.179,y-.032],[x+.017,y-.137]],face+.067*z+.011*i,-z*.034,.141)
      }
    }
    // Inset exhaust vanes. Two ports anchor the gilded slipstream.
    f.plaque(ink,[[.166,-.474],[.319,-.394],[.319,-.606,.053],[.228,-.808,.127]],.286,-.056,.16,gold)
    f.plaque(ember,[[.204,-.513],[.303,-.455],[.296,-.578,.037],[.233,-.748,.097]],.311)
    f.plaque(pearl,[[.226,-.531],[.279,-.505],[.262,-.604,.036],[.239,-.704,.083]],.316)
    f.plaque(ink,[[.259,.028],[.351,-.023],[.442,-.571,.035],[.372,-.641,.049]],.025,.174,.086,brass)
    f.rod(brass,[.332,-.026,.103],[.427,-.603,.158],.055,.036,8)
    f.rod(ink,[.401,-.438,.149],[.412,-.492,.153],.051,.047,8)
    f.rod(champagne,[.429,-.51,.151],[.438,-.635,.158],.046,.021,8)
  }
  f.finish()
}

// Poses use two palm targets in torso space so the contact points stay
// independent of the silhouette and can line up with the attack effects.
// [seconds, lift, pitch, yaw, bank, gaze, left[x,y,z,roll], right[]]
function pose(t,h,p,y,b,g,L,R=L) {
  return [t,h,p,y,b,g,L[0],L[1],L[2],L[3]||0,R[0],R[1],R[2],R[3]||0]
}
const neutral = pose(0,0,0,0,0,0,[1.17,-.627,-.534,-.33])
// The first 240ms belong to both variants until the hold is confirmed.
const wind = [
  pose(.24,.075,.086,-.22,-.09,-.04,[.56,-.39,-.89,-.25],[1.31,.852,-.43,-.69]),
  pose(.24,.093,.137,0,0,.083,[1.572,.36,-.39,-.87]),
  pose(.24,-.045,-.148,0,0,-.15,[.218,.111,-.856,.1]),
  pose(.24,-.012,.058,0,0,-.053,[1.024,.075,-.861,-.134]),
]
const clips = [
  // Asset Split. A right and a left cut, at opposing angles.
  [wind[0],
    pose(.288,.12,.094,-.24,-.131,-.087,[.637,-.188,-.935],[1.565,1.07,-.442,-.53]),
    pose(.407,.01,-.058,.07,.086,.073,[1.181,.013,-.66],[.27,.175,-1.238,-.056]),
    pose(.46,-.08,-.145,.212,.138,-.031,[1.315,.418,-.48],[-.358,-.168,-.708,.19]),
    pose(.638,.052,.067,.218,.112,-.09,[1.606,.912,-.433,-.47],[.166,-.442,-.805]),
    pose(.768,-.019,-.071,-.072,-.113,.08,[.216,.171,-1.211,.064],[1.218,-.011,-.641]),
    pose(.827,-.111,-.208,-.237,-.213,-.064,[-.371,-.194,-.7,.18],[1.332,.24,-.38]),
    pose(.98,-.073,-.152,-.139,-.1,-.021,[.038,-.424,-.754],[1.326,-.136,-.449])],
  // Liquidate. An implosion contracts to a point, tearing open on the ring.
  [wind[1],
    pose(.579,.177,.183,0,0,.075,[1.824,.685,-.187,-.91]),
    pose(.735,-.055,-.068,0,0,-.075,[.19,.166,-.791,.24]),
    pose(.817,-.132,-.257,0,0,-.154,[-.132,.264,-.706,.36],[-.122,.106,-.702,.32]),
    pose(1.042,-.088,-.229,0,0,-.197,[-.17,.187,-.699,.19],[-.183,.01,-.691,.26]),
    pose(1.216,.132,.176,0,0,.266,[1.979,.281,-.164,-.789]),
    pose(1.398,.206,.226,0,0,.093,[1.832,.418,-.099,-.88])],
  // Light Audit. Close the core behind steepled hands and throw them apart.
  [wind[2],
    pose(.39,-.139,-.208,0,0,-.18,[.102,.242,-.721,.378]),
    pose(.552,-.04,.076,0,0,.081,[1.763,-.124,-.004,-.719]),
    pose(.648,.026,.149,0,0,-.045,[1.625,-.255,.094,-.761]),
    pose(.803,.028,.048,0,0,-.024,[1.566,-.37,-.239,-.712])],
  // Data Mining. Maintain both terminals through latch, then haul.
  [wind[3],
    pose(.408,.017,-.012,0,0,-.119,[.705,.186,-1.224,-.548]),
    pose(.575,0,0,0,0,-.045,[.706,.203,-1.237,-.611]),
    pose(.818,.051,.213,0,0,.031,[.165,-.007,-.648,.286])],
  // Halo Effect. Trace a large circle; cut, wind back and cut again.
  [wind[0],
    pose(.49,-.029,-.105,.116,.126,.044,[1.37,.103,-.457,-.404],[.525,.027,-.912,.221]),
    pose(.69,.092,.157,.199,0,.046,[.338,.932,-.883,.106],[.352,.884,-.84,.155]),
    pose(.868,-.019,0,-.168,-.13,-.07,[1.956,.384,-.193,-.83]),
    pose(1.105,-.127,-.186,-.071,0,-.093,[.711,-.54,-.801,.13]),
    pose(1.278,.144,.148,.203,.102,.114,[1.904,.74,-.226,-.655]),
    pose(1.545,.162,.086,.12,.083,.147,[.95,1.442,-.542,-.106]),
    pose(1.685,.086,.076,-.093,0,.039,[.181,.925,-.756,.13]),
    pose(1.86,-.141,-.112,-.238,-.129,-.095,[1.891,-.024,-.283,-.417]),
    pose(2.02,-.085,-.033,-.112,0,-.089,[1.652,-.044,-.146,-.76])],
  // Final Notice. Three emphatic stamps from above.
  [wind[1],
    pose(.609,.147,.152,0,.04,.227,[1.049,1.397,-.49,-.541]),
    pose(.969,.194,.122,0,-.05,.346,[.731,1.549,-.461,-.284],[1.105,1.424,-.345,-.521]),
    pose(1.123,-.095,-.201,-.143,-.169,-.08,[1.048,-.567,-.723,.219],[.913,.75,-.907,-.63]),
    pose(1.365,.079,.089,.109,.073,.047,[1.285,-.026,-.435],[.757,1.461,-.437,-.38]),
    pose(1.524,-.095,-.204,.213,.174,-.131,[1.14,.442,-.767,-.5],[.907,-.664,-.635,.285]),
    pose(1.897,.202,.18,0,0,.212,[.572,1.384,-.601,-.373]),
    pose(2.068,-.167,-.237,0,0,-.171,[1.086,-.699,-.554,.224]),
    pose(2.321,-.116,-.154,0,0,-.079,[1.105,-.791,-.301,.207])],
  // Death by Slides. Aim at the locked lanes before each successive beam.
  [wind[2],
    pose(.579,-.125,-.14,.25,.084,-.177,[.234,.245,-.934,.121],[.303,.083,-.67,.135]),
    pose(.797,-.099,-.073,.294,.112,-.061,[.122,.583,-.763],[.314,-.216,-.728]),
    pose(.974,-.04,.089,.289,.169,.03,[1.703,.79,-.435,-.614],[1.419,-.514,-.155,-.317]),
    pose(1.117,-.063,-.017,.086,.054,-.055,[1.172,.451,-.543],[1.167,-.093,-.573]),
    pose(1.227,-.035,.101,0,0,.038,[1.867,.19,-.235,-.639]),
    pose(1.383,-.051,-.044,-.212,-.117,-.061,[1.053,-.18,-.462],[1.283,.414,-.638]),
    pose(1.492,-.043,.066,-.278,-.149,-.032,[1.467,-.493,-.219,-.353],[1.714,.751,-.394,-.653]),
    pose(1.811,-.081,-.172,0,0,-.183,[.128,.12,-.762,.174]),
    pose(1.982,-.04,.094,0,0,.073,[1.947,.258,-.057,-.878]),
    pose(2.143,-.017,.144,0,0,.01,[1.763,.114,.097,-.612])],
  // Static Cling. Hands haul into crossed wrists, fling with detonation.
  [wind[3],
    pose(.616,.122,.159,0,0,.108,[1.744,.627,-.268,-.322]),
    pose(.914,.013,-.013,0,0,-.122,[.694,.191,-1.223,-.553]),
    pose(1.081,0,0,0,0,-.131,[.694,.192,-1.229,-.637]),
    pose(1.334,.041,.148,0,0,.058,[.139,-.006,-.66,.273]),
    pose(1.483,-.076,-.177,0,0,-.153,[-.186,.287,-.752,.33],[-.191,.061,-.738,.31]),
    pose(1.651,.121,.148,0,0,.111,[1.952,.097,-.164,-.913]),
    pose(1.861,.077,.091,0,0,.039,[1.716,-.004,.043,-.536])]
]
const timings=[
  [.45,.81,1.2],[.76,1.21,1.89],[.56,1.08],[.58,1.01],[.86,1.28,1.85,2.45],
  [1.14,1.53,2.07,2.81],[.97,1.23,1.49,1.98,2.67],[1.08,1.65,2.36]
]
// Remap to the current combat data while keeping contact poses attached to
// actual hit times even after balancing. The last .17s is the snap.
function clipTime(move,t){
  const authored=timings[move.id-8]
  if(t<=.24)return t
  let at=.24,key=.24
  for(let i=0;i<authored.length;i++){
    const current=i===authored.length-1?move.duration:(move.hits[i]?.at??authored[i])
    const target=authored[i]
    if(t<=current) {
      const lock=min(.17,.92*(current-at),.92*(target-key))
      if(t>=current-lock)return target+t-current
      return key+(target-key-lock)*(t-at)/max(.0001,current-at-lock)
    }
    at=current;key=target
  }
  return key
}
function mixPose(dest,a,b,f){
  for(let i=1;i<14;i++)dest[i]=a[i]+(b[i]-a[i])*f
}
function sample(dest,frames,t,end=2) {
  let prev=neutral
  for(const next of frames) {
    if(t<next[0]){
      mixPose(dest,prev,next,ease(prev[0],next[0],t))
      return
    }
    prev=next
  }
  mixPose(dest,prev,neutral,ease(prev[0],end,t))
}
const entry=[
  pose(.48,0,0,0,0,-.46,[-.284,.231,-.72,.43],[-.259,-.045,-.69,.381]),
  pose(.57,0,-.046,0,0,-.251,[-.142,.177,-.795,.321],[-.12,-.058,-.774,.237]),
  pose(.684,.038,.09,0,0,.172,[1.83,.85,-.291,-.671]),
  pose(.89,.061,.043,0,0,.031,[1.77,.521,-.386,-.763]),
]
const defeated=pose(1.24,-.91,-.57,.104,-.21,-.531,[.933,-.79,-.037,.046],[1.105,-.741,-.039,-.151])
const down=new T.Vector3(0,-1,0)
const aim=new T.Vector3(),pole=new T.Vector3(),elbow=new T.Vector3(),hand=new T.Vector3()
const q=new T.Quaternion()
// Analytic two-link solver. The elbow points clear of the ribs even when
// a hand is near the opposite shoulder; roll can follow the warding gesture.
function positionArm({upper,lower,side},p,i,gesture,flare) {
  hand.set(side*p[i],p[i+1]+gesture,p[i+2]).sub(upper.position)
  const d=min(1.298,max(.053,hand.length()))
  aim.copy(hand).normalize()
  pole.set(side*.89,-.57,.77).addScaledVector(aim,-pole.dot(aim)).normalize()
  const a=.63,b=.675
  const distance=(a*a-b*b+d*d)/(2*d)
  elbow.copy(aim).multiplyScalar(distance).addScaledVector(pole,Math.sqrt(max(0,a*a-distance*distance)))
  hand.copy(aim).multiplyScalar(d).sub(elbow).normalize()
  upper.quaternion.setFromUnitVectors(down,elbow.normalize())
  lower.quaternion.setFromUnitVectors(down,hand)
  lower.quaternion.premultiply(q.copy(upper.quaternion).invert())
  lower.rotateY(side*(p[i+3]+flare))
}

export function build(rig) {
  const body=rig.torso=pivot(rig.seraph,'The Cloud',0,2,0)
  const helm=pivot(body,'Crown',0,.851,-.099)
  const clock=pivot(body,'Overtime',0,.835,.393)
  const deadline=pivot(clock,'Deadline',0,0,.085)
  const turbine=pivot(body,'Air cooling',0,.055,.463)
  const train=pivot(body,'Jacket',0,-.612,.02)
  const mat=[
    new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.29,metalness:.63}),
    new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  ]
  mat[1].color.setScalar(2.1)
  chassis(body,mat);rotor(turbine,mat);crown(helm,mat);halo(clock,mat);hands(deadline,mat);tails(train,mat,rig)
  const arms=rig.seraphArms=[buildArm(body,mat,1),buildArm(body,mat,-1)]
  const p=neutral.slice()
  let fan=0,wheel=0,tilt=0,sway=0
  return function act({time:t,dt,boss,state}) {
    if(!rig.seraph.visible)return
    const mode=state.mode, death=mode==='defeat', reveal=mode==='transform'
    const progress=reveal?state.modeTime/(state.modeDuration||5):1
    const collapse=death?ease(.14,1.22,state.modeTime):0
    const outage=death?ease(.37,1.08,state.modeTime):0
    const move=boss.move, active=move&&clips[move.id-8]&&boss.action==='attack'
    let energy=0,shock=0,commit=0,breath=1,countdown=0
    if(reveal) {
      sample(p,entry,progress,1)
      shock=ease(.54,.675,progress)*(1-ease(.72,.9,progress))
      energy=1-ease(.71,.94,progress)
      breath=ease(.87,1,progress)
    } else if(active) {
      const id=move.id-8,a=boss.actionTime, sequence=timings[id]
      sample(p,clips[id],clipTime(move,a),sequence[sequence.length-1])
      const final=move.hits[move.hits.length-1].at
      energy=ease(0,move.windup-.17,a)*(1-ease(final,move.duration,a))
      breath=1-ease(0,.24,a)*(1-ease(final+.08,move.duration,a))
      let start=0
      for(const hit of move.hits) {
        const u=a-hit.at
        shock=max(shock,ease(-.095,.006,u)*(1-ease(.006,.217,u)))
        commit=max(commit,ease(-.204,-.17,u)*(1-ease(-.17,-.08,u)))
        // Wind the clock back while orders are pending. At each contact
        // the minute hand lands at twelve, even after a timing adjustment.
        const w=(a-start)/(hit.at-start)
        if(w>0&&w<1)countdown=ease(0,.43,w)*(1-ease(.43,1,w))
        start=hit.at
      }
    } else mixPose(p,neutral,neutral,0)
    if(death)mixPose(p,p,defeated,collapse)
    breath*=1-collapse
    const impact=death?0:boss.flash||0
    const vx=boss.vx||0,vz=boss.vz||0,yaw=boss.yaw||0
    const skating=breath*(1-collapse)
    const side=max(-.31,min(.31,(vx*cos(yaw)-vz*sin(yaw))*.054))*skating
    const dive=max(-.28,min(.28,(vx*sin(yaw)+vz*cos(yaw))*.047))*skating
    const lag=1-Math.exp(-14*(dt||.016))
    tilt+=(dive-tilt)*lag
    sway+=(side-sway)*lag
    const float=sin(t*2.426)*breath
    const shake=sin(t*67)*(impact*.03+collapse*(1-collapse)*.14)
    const dtLive=min(dt||0,.09)*(1-outage)
    fan+=dtLive*(1.37+energy*4.7+shock*7+commit*2)
    wheel+=dtLive*(.052+energy*.46+shock*1.87)
    body.position.y=2+p[1]+.079*float+shake*.4-.12*hypot(sway,tilt)
    body.position.z=impact*.137
    body.rotation.set(p[2]+.021*float+dive+.157*impact,p[3]+shake+.086*impact,p[4]-side+shake-.107*impact,'YXZ')
    helm.rotation.set(-.184+p[5]-.032*float-dive*.56+impact*.237,-.52*p[3]+.05*breath*sin(t*.873)-sway*.28,-.29*p[4]+.53*side)
    train.rotation.set(-.191+.086*float+.83*tilt+.239*p[2]-.24*collapse,-sway*.36,-sway*.64)
    const display=reveal?ease(.54,.674,progress)*(1-ease(.887,.99,progress)):0
    clock.rotation.set(.017*sin(t*1.78)+collapse*.692-.235*display,-p[3]*.22+side*.43,-wheel-collapse*.985)
    clock.position.y=.835-.51*collapse+.142*display
    clock.scale.setScalar((.11+.89*ease(.49,.657,progress))*(1+shock*.061+commit*.071))
    deadline.rotation.z=wheel-.18*sin(t*.92)*(1-outage)*breath-2.87*collapse+1.47*countdown
    turbine.rotation.z=-fan
    mat[1].color.setScalar((2.32+.22*float+1.73*energy+5*shock+14*commit)*(1-outage))
    mat[0].emissive.setRGB(.45,.181,.033).multiplyScalar(.73*impact+.47*commit+.118*shock)
    for(const arm of arms) {
      const s=arm.side
      positionArm(arm,p,s>0?6:10,.059*breath*cos(t*2.43+s)+.09*side*s+.112*impact,.092*float)
    }
  }
}
