// Final Notice. A signature, in triplicate.
// The three drops use the sim's frozen targets directly. The nib on the last
// warrant is royal size. Its halo and shock front follow the actual hit radius.
const TAU = 2 * Math.PI
const { cos, sin, min, max, pow } = Math
const clamp = v => min(1, max(0, v))
const smooth = v => clamp(v) ** 2 * (3 - 2 * clamp(v))
const frac = v => v - Math.floor(v)
const random = seed => frac(sin(seed * 87.41 + 1.21) * 38942.17)
const ringPoint = (r, a, h = 0) => [r * cos(a), h, r * sin(a)]

// All colour values are linear. The brightest edges cross the bloom threshold.
const ink     = [.021,.010,.037]
const enamel  = [.095,.025,.076]
const brass   = [.47,.16,.029]
const gold    = [1.68,.82,.16]
const pale    = [2.4,1.54,.59]
const gleam   = [4.5,2.9,1.28]
const ivory   = [5.6,4.5,2.74]
const orange  = [2.9,.76,.06]
const flame   = [2.1,.98,.16]
const none    = [0,0,0]

function geometry(T, build, lit = false) {
  const positions = [], colors = []
  function tri(a,b,c, ca,cb=ca,cc=ca) {
    positions.push(...a,...b,...c)
    colors.push(...ca,...cb,...cc)
  }
  function quad(a,b,c,d, ca,cb=ca,cc=ca,cd=ca) {
    tri(a,b,d,ca,cb,cd)
    tri(b,c,d,cb,cc,cd)
  }
  build(tri,quad)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  if (lit) geo.computeVertexNormals()
  return geo
}

function nibGeometry(T) {
  return geometry(T,(tri,quad) => {
    // Tapered lacquer pen, faceted ferrule, gold trim and sunburst cap.
    const bands = [
      [1.25,.112,brass],[1.39,.19,gold],[1.47,.215,pale],[1.53,.2,brass],
      [1.55,.165,ink],[1.59,.165,gleam],[1.63,.2,gold],[1.75,.182,brass],
      [1.80,.19,ink],[2.28,.20,enamel],[2.39,.24,brass],[2.42,.243,pale],
      [2.45,.239,ink],[2.49,.239,gold],[2.53,.246,pale],[2.59,.214,brass],
      [2.62,.208,ink],[4.19,.18,enamel],[4.26,.19,gold],[4.3,.177,brass],
      [4.32,.147,ink],[4.34,.151,pale],[4.39,.147,gold],[4.73,.015,gleam],
    ]
    const count=12
    for(let i=0;i<count;i++) {
      const a=TAU*i/count, b=a+TAU/count
      for(let j=1;j<bands.length;j++) {
        const [h0,r0,c0]=bands[j-1], [h1,r1,c1]=bands[j]
        quad(ringPoint(r0,a,h0),ringPoint(r1,a,h1),ringPoint(r1,b,h1),ringPoint(r0,b,h0),c0,c1,c1,c0)
      }
      const c = i%3 === 0 ? pale : brass
      quad(ringPoint(.211,a,2.596),ringPoint(.185,a,4.216),ringPoint(.185,a+.069,4.216),ringPoint(.211,a+.069,2.596),c)
    }

    // Each nib is split in two. A tapered negative space becomes the breather
    // hole and the upper shoulders flare into Halcyon's three feather motif.
    for(const sign of [-1,1]) {
      const p = (x,y,z) => [x*sign,y,z]
      const profile = [
        // height, outside edge, ridge, slit, depth
        [0,.018,.01,.001, .009],
        [.55,.179,.109,.009,.113],
        [.78,.283,.183,.013,.153],
        [.916,.386,.249,.076,.16],
        [1.055,.335,.211,.01,.17],
        [1.245,.198,.126,.006,.143],
        [1.43,.161,.104,.006,.135],
      ]
      for(let j=1;j<profile.length;j++){
        const strip = ([y,e,r,s,d]) => [
          p(s,y,d),p(r,y,d*.81),p(max(r,e-.032),y,-.012),p(e,y,-.027),p(e-.012,y,-.062),p(s,y,-d*.83),
        ]
        const a=strip(profile[j-1]), b=strip(profile[j])
        const shades = sign>0 ? [pale,gold,brass,ivory,gold,brass] : [gold,brass,gold,ivory,pale,brass]
        for(let k=0;k<5;k++) {
          quad(a[k],b[k],b[k+1],a[k+1],shades[k],shades[k],shades[k+1],shades[k+1])
        }
        quad(a[5],b[5],b[0],a[0],ink)
      }
      // Inset ink channel and chasing down the blade.
      quad(p(.046,.354,.076),p(.207,.898,.141),p(.105,1.24,.128),p(.174,.896,.15),brass,enamel,brass,ink)
      tri(p(.044,.364,.08),p(.151,.828,.142),p(.159,.879,.147),ivory)
      // Three upswept, beveled feathers sit behind the base of the blade.
      for(let i=0;i<3;i++){
        const h=1.405+i*.26, reach=.428+i*.105
        const inner = p(.117,h,.061), upper=p(.125,h+.244,.066)
        const tip=p(reach,h+.55+i*.08,-.071)
        const edge=p(reach-.14,h+.177+i*.08,.012)
        const spine=p(reach-.23,h+.228+i*.08,.135)
        tri(inner,upper,spine,brass,gold,pale)
        tri(upper,tip,spine,brass,gleam,gold)
        tri(tip,edge,spine,gleam,gold,pale)
        tri(inner,edge,spine,brass,brass,pale)
      }
      // A lozenge running up the barrel.
      tri(p(0,2.62,.215),p(.087,3.18,.21),p(0,4.185,.19),gold,gleam,brass)
    }
  }, true)
}

// One lathe for halos, focus rings, and the atmospheric pressure wave.
function radial(T, profile, marks = 0) {
  return geometry(T,(tri,quad) => {
    const count=64
    for(let n=0;n<count;n++) {
      const a=n*TAU/count, b=(n+1)*TAU/count
      for(let j=1;j<profile.length;j++){
        const [r,y,c]=profile[j-1], [R,Y,C]=profile[j]
        quad(ringPoint(r,a,y),ringPoint(R,a,Y),ringPoint(R,b,Y),ringPoint(r,b,y),c,C,C,c)
      }
    }
    for(let n=0;n<marks;n++){
      const a=n*TAU/marks, main=n%3===0
      const w=main ? .042 : .015
      const p=ringPoint(1,a-w), q=ringPoint(1,a+w)
      tri(p,q,ringPoint(main?1.24:1.095,a),flame,flame,ivory)
      tri(p,q,ringPoint(main ? .79 : .965,a),gleam,gleam,orange)
    }
  })
}

// Soft crossed blades. Light falls off through three nested bands rather
// than a hard billboard edge. Local +Y points along the beam.
function beamGeometry(T) {
  return geometry(T,(tri,quad) => {
    for(const a of [0,TAU*.25]){
      for(const s of [-1,1]){
        const bands=[[0,ivory],[.026,gold],[.085,[.44,.17,.024]],[.42,[.102,.033,.003]],[1,none]]
        for(let j=1;j<bands.length;j++){
          const [r,c]=bands[j-1], [R,C]=bands[j]
          quad(ringPoint(r*s,a),ringPoint(R*s,a),ringPoint(R*s,a,1),ringPoint(r*s,a,1),c,C,C,c)
        }
      }
    }
  })
}

function streakGeometry(T) {
  return geometry(T,(tri) => {
    for(const a of [0,TAU*.25]){
      for(const s of [-1,1]){
        const tip=[0,1,0], tail=[0,-1,0]
        tri(tip,ringPoint(s,a),[0,0,0],none,orange,ivory)
        tri(tail,ringPoint(s,a),[0,0,0],none,orange,ivory)
      }
    }
  })
}

// One continuous, pressure-sensitive path from the point of the nib through
// Sterling's initials, then back under them in a long underline. Tessellate
// the nib and its penumbra only once. The head spark rides the exposed edge.
function autograph(T,group,spark) {
  const points=[[0,0,.0001]]
  const curves=[
    // handle one, handle two, endpoint, pressure
    [-.009,.15,-.40,.24,-.32,.155,.005],
    [-.13,-.071,-.225,-.096,-.536,.103,.010],
    [-1.044,.432,-.173,.093,-.421,.451,.016],
    [-.626,.746,-.93,.516,-.667,.405,.007],
    [-.493,.337,-.165,.305,-.092,.174,.005],
    [.075,-.092,.095,-.003,-.016,.163,.009],
    [-.036,.187,-.036,.228,.061,.542,.021],
    [.192,.306,.591,-.222,.438,.048,.008],
    [.375,.16,.168,.246,.322,.343,.005],
    [.403,.414,.497,.214,.423,.222,.010],
    [.246,.301,.356,.542,.558,.245,.007],
    [.669,.085,.572,.455,.688,.297,.009],
    [.896,.002,.834,.351,.628,.418,.013],
    [.42,.488,-.222,.563,-.628,.705,.0001],
  ]
  const steps=12
  for(const [ax,az,bx,bz,cx,cz,cw] of curves) {
    const [x,z,w]=points[points.length-1]
    for(let k=1;k<=steps;k++){
      const u=k/steps, v=1-u
      points.push([v**3*x+3*v*v*u*ax+3*v*u*u*bx+u**3*cx,
                   v**3*z+3*v*v*u*az+3*v*u*u*bz+u**3*cz,
                   w+(cw-w)*u])
    }
  }
  const strips=[-3.8,-.74,0,.74,3.8]
  const colors=[none,orange,ivory,orange,none]
  const geo=geometry(T,(_,quad)=>{
    let last
    for(let k=0;k<points.length;k++) {
      const before=points[max(0,k-1)], after=points[min(points.length-1,k+1)]
      const a=Math.atan2(after[1]-before[1],after[0]-before[0])
      const [x,z,w]=points[k]
      const row=strips.map(s=>[x-w*s*sin(a),0,z+w*s*cos(a)])
      if(last)for(let i=1;i<row.length;i++){
        quad(last[i-1],row[i-1],row[i],last[i],colors[i-1],colors[i-1],colors[i],colors[i])
      }
      last=row
    }
  })
  const material=new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
  material.forceSinglePass=true
  const ink=new T.Mesh(geo,material)
  ink.name='Sterling Voss • executed in gold'
  ink.visible=false
  group.add(ink)
  return {
    begin(){ink.visible=false},
    write(x,z,yaw,r,age,life,lethal){
      if(age<.022 || age>=life)return
      const u=clamp((age-.022)/.165)
      const n=Math.floor((points.length-1)*u)
      const strength=smooth((life-age)/.135)
      ink.visible=true
      ink.rotation.y=yaw
      ink.scale.setScalar(r)
      ink.position.set(x,.08,z)
      geo.setDrawRange(0,n*(strips.length-1)*6)
      // A killing signature cools from gold to platinum in the slow shot.
      const white=lethal ? smooth((age-.075)/.15) : 0
      material.color.setRGB(.8,.8+white*.52,.8+white*1.7).multiplyScalar(strength)
      for(let j=0;j<9;j++) {
        const k=n-j*2
        if(k<0)break
        const [dx,dz]=points[k]
        const px=x+r*(dx*cos(yaw)+dz*sin(yaw))
        const pz=z+r*(dz*cos(yaw)-dx*sin(yaw))
        const h=.091+.12*random(k)
        const light=(1-j/10)*strength*(1-u**5)
        spark(px,h,pz,.014,.145,.014,light)
        if(!j)spark(px,h,pz,.025,.37,.025,light,yaw,0,TAU*.25)
      }
    }
  }
}

export function make(T,group) {
  const transform = new T.Object3D()
  transform.rotation.order='YXZ'
  const tint = new T.Color()
  const batches = []
  function batch(name,geo,capacity,lit=false) {
    const material = lit ?
      new T.MeshStandardMaterial({vertexColors:true,metalness:.66,roughness:.23,side:T.DoubleSide,emissive:0x2e1206}) :
      new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
    material.forceSinglePass=true
    const mesh = new T.InstancedMesh(geo,material,capacity)
    mesh.name='Final Notice • '+name
    mesh.count=0
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.setColorAt(0,tint)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    batches.push(mesh)
    return function stamp(x,y,z,sx,sy,sz,intensity=1,yaw=0,pitch=0,roll=0) {
      if(intensity<=.001 || mesh.count>=capacity || sx*sy*sz<1e-11)return
      transform.position.set(x,y,z)
      transform.scale.set(sx,sy,sz)
      transform.rotation.set(pitch,yaw,roll)
      transform.updateMatrix()
      mesh.setMatrixAt(mesh.count,transform.matrix)
      mesh.setColorAt(mesh.count,tint.setRGB(intensity,intensity,intensity))
      mesh.count++
    }
  }
  const pen = batch('Warrants',nibGeometry(T),3,true)
  const beam = batch('Heavenly filament',beamGeometry(T),12)
  const spark = batch('Sparks',streakGeometry(T),320)
  const signature=autograph(T,group,spark)
  const crown = new T.Vector3()
  const closeAtLock = new Float32Array(3).fill(-1)
  const halo = batch('Issuer seal',radial(T,[
    [.65,0,none],[.82,0,[.13,.076,.009]],[.842,0,gold],[.86,0,none],
    [.94,0,none],[.963,0,gleam],[.99,0,pale],[1.12,0,none],
  ],36),12)
  const wave = batch('Pressure wave',radial(T,[
    [.02,.01,[.28,.11,.01]],[.51,.012,none],[.84,.02,[.19,.08,.01]],
    [.89,.015,[.71,.34,.06]],[.91,.015,none],[.93,.017,none],
    [.973,.02,gleam],[.989,.05,flame],[1.035,.20,none],
  ]),6)
  const splash = batch('Inkbloom',radial(T,[
    [.001,0,ivory],[.11,0,orange],[.32,0,[1.28,.27,.014]],
    [.58,0,[.29,.075,.003]],[1,0,none],
  ]),6)

  // The clock face unspools above the crown, gathering the three signatures.
  function cast(t,move,body,last) {
    if(last<0)return
    const from=t-.24, final=move.hits[last].at
    const charge = smooth(from/.48)
    const fade = smooth((final+.22-t)/.29)*smooth(from/.11)
    const r = (1.1*charge+.16)*fade
    if (fade<=0)return
    if(body)crown.set(0,1.17,-.075).applyQuaternion(body.quaternion).add(body.position)
    else crown.set(0,3.17,0)
    const {x,z}=crown
    const y = 3.56 + charge*.46 + .07*sin(t*8) + .45*(crown.y-3.17)
    let pulse = 0
    for(let i=0;i<=last;i++) {
      const hit=move.hits[i], lock=hit.lock ?? .17
      pulse += max(0,1-Math.abs(t-hit.at+lock)*6.7)**2
    }
    const energy=(.2+charge*.23+pulse*.65)*fade
    const w=(.08+.19*charge+.54*pulse)*fade
    beam(x,crown.y,z,w,(9*charge+1)*fade,w,energy)
    halo(x,y,z,r,1,r,energy,-t*2,-.1)
    halo(x,y+.11,z,r*.68,1,r*.68,energy*.8,t*3,.1)
    spark(x,y,z,.036+w*.032,.56+w*.83,.035,energy,0,0,TAU*.25)
    for(let i=0;i<20;i++){
      const v=frac(t*(.64+.28*random(i)) + i*.618)
      const a=i*2.399 + t*1.7
      const dist=r*(.8-.63*v)
      const b=.013*(.5+random(i+30))
      const h=.22*(.25+random(i+70))
      spark(x+cos(a)*dist,2.47 + v*3.85,z+sin(a)*dist,b,h,b,energy*charge*sin(v*Math.PI),-a,0,.24)
    }
  }

  // Each projectile is frozen on the world-space ray defined when it locks.
  // With the camera behind the wielder, alternate sides and tilt away from
  // the camera to leave the duelist readable even on a direct hit.
  function warrant(zone,move,result,lethal=false) {
    const {x,z,radius,index,eta}=zone
    const finale=index===move.hits.length-1
    const size=finale?1.29:1
    const age=-eta, lock=move.hits[index].lock ?? .17
    // The final slow-motion cut advances the action clock by half a second.
    // Fade earlier strokes as soon as the next nib touches down.
    const life=lethal ? .48 : finale ? .63 : min(.41,move.hits[index+1].at-zone.at+.012)
    const lead=index ? lock+.10 : lock+.47
    if(eta>lead || age>life)return
    const roll=index===0 ? .41 : index===1 ? -.39 : .37
    const pitch=finale?-.37:-.29
    const yaw=zone.yaw
    const dx=-sin(roll)*cos(yaw)+cos(roll)*sin(pitch)*sin(yaw)
    const dy=cos(roll)*cos(pitch)
    const dz=sin(roll)*sin(yaw)+cos(roll)*sin(pitch)*cos(yaw)
    const track=smooth((lead-eta)/(lead-lock))
    const flash=pow(clamp(1-Math.abs(age)/.09),2)
    const impact=age>=0
    const fade=smooth((life-age)/.18)
    const uncoil=smooth((life-age)/.24)
    const speed=clamp((lock-eta)/lock)
    const locked = eta<=lock
    // At melee distance the shoulder camera swings out to the right.
    // Freeze the signing angle at commitment, before the boss can turn.
    if(locked && closeAtLock[index]<0){
      closeAtLock[index]=smooth((7.1-Math.hypot(x,z))/5.15)
    }
    const intensity=(locked ? .43 : .17*track) + .91*flash
    const w=size*(.136+track*.109+speed*.092+flash*.58)*uncoil
    beam(x,.04,z,w,13,w,intensity*uncoil,yaw,pitch,roll)

    // The blade arrives high, hangs for a fraction, then snaps down.
    // Wobble at contact settles as the ink spreads over the floor.
    if(locked){
      const height=5*(1-smooth(speed/.285)) + 2.17*(1-clamp((speed-.57)/.43)**1.85)
        - (impact ? .21*(1-Math.exp(-age*96))+.048*Math.sin(age*63)*Math.exp(-age*10) : 0)
      const px=x+dx*height, py=dy*height, pz=z+dz*height
      const width=size*uncoil*(.6+.4*smooth(speed/.47))
      const length=size*(.83+.17*uncoil)
      const heat=pow(clamp(1-Math.abs(speed-.52)*9),2)
      const shine=clamp(flash+heat)
      pen(px,py,pz,width,length,width,1+.58*shine,yaw,pitch,roll)
      const haloR=(.71+.24*(1-height/7))*size*uncoil
      const offset=size*2.45
      halo(px+offset*dx,py+offset*dy,pz+offset*dz,haloR,1,haloR,(.43+.61*shine)*fade,
        yaw,pitch,roll)
      if(!impact) {
        // A specular glint at the exact moment of commitment.
        spark(px,py,pz,.029,.16+1.22*heat,.032,.44+.62*heat,0,0,TAU*.25)
        spark(px,py,pz,.053,.26+.45*heat,.043,.5+.6*heat)
      }
      // Feathered ribbons spend their last fractions breaking into sparks.
      for(let j=0;j<19;j++){
        const a=j*2.399+age*7
        const v=frac(j*.618 + age*1.51)
        const r=(.28+random(j+10)*.4)*size*(1+max(0,.6-fade))
        const h=v*6.5
        const sw=.008+random(j+30)*.01
        const l=.045+random(j+75)*(.048+.43*flash+.16*(1-uncoil))
        spark(px+h*dx+r*cos(a),py+h*dy,pz+h*dz+r*sin(a),sw,l,sw,fade*sin(v*Math.PI)*.72,yaw,pitch,roll)
      }
    } else {
      // Tiny gathering dashes fall along the guide before aim freezes.
      for(let j=0;j<9;j++) {
        const v=frac(j*.618+eta*1.7), d=1.8+v*4.1
        const side=cos(j*2.4)*(.13+v*.74)
        spark(x+d*dx+side,.03+d*dy,z+d*dz,.01,.17,.01,track*.49*sin(v*Math.PI),yaw,pitch,roll)
      }
    }

    if(!impact)return
    const signed=result==='hit'
    const close=closeAtLock[index]
    if(signed) signature.write(x,z,yaw+.49+.88*close,radius*(.95-.29*close),age,life,lethal)
    const energy=signed?1:.62
    const fadeRing=smooth((.29-age)/.19)
    const r=radius*(1-.88*(1-clamp(age/.168))**3)
    splash(x,.059,z,r,1,r,(flash+.235)*fade*energy)
    wave(x,.076,z,r,size,r,(.78+.24*flash)*fadeRing*energy)
    spark(x,.19,z,.07,radius*.94,.07,flash,0,0,TAU*.25)
    spark(x,.19,z,.08,radius*.59,.08,flash,0,0,TAU*.22)

    // An impact fan with ballistic droplets, tiny starbursts and grazing
    // streaks. The low, fast sparks carry the eye to the shock front.
    const count=finale?75:49
    for(let j=0;j<count;j++){
      const n=j+index*93
      const a=n*2.399-yaw
      const duration=.18+random(n)*life*.78
      const f=age/duration
      if(f>=1)continue
      const fast=j%3===0
      const speed=fast?12:2+random(n+53)*5.27
      const rise=fast ? .5+random(n+64)*1.71 : 2.36+random(n+64)*6.9
      const d=.061+size*speed*age*(1-f*.41)
      const h=.13+size*age*(rise-11*age)
      if(h<.034||d>radius)continue
      const px=x+cos(a)*d, pz=z+sin(a)*d
      const angle=Math.atan2(-speed*(1-.82*f),rise-22*age)
      const w=(.006+.021*random(n+86))*size*(1-f*.36)
      const l=size*(fast ? .52 : .224)*(.34+.78*random(n+11))*(1-f*.81)
      const fadeSpark=(1-f**1.4)*(.57+random(n+10)*.42)*energy
      spark(px,h,pz,w,l,w,fadeSpark,-a,0,angle)
      if(j%7===1 && f<.58) {
        spark(px,h,pz,w*.52,l*.73,w*.52,fadeSpark*.79,0,0,TAU*.25)
        spark(px,h,pz,w*.6,l*.89,w*.6,fadeSpark*.84)
      }
    }
  }

  return function update(f) {
    for(const mesh of batches)mesh.count=0
    if(f.start)closeAtLock.fill(-1)
    signature.begin()
    const ending=f.state.mode==='victory'
    const last=ending ? f.strikes.at(-1)?.index ?? -1 : f.move.hits.length-1
    cast(f.t,f.move,f.rig?.torso,last)
    if(!ending)for(const zone of f.zones)warrant(zone,f.move)
    for(const zone of f.strikes)warrant(zone,f.move,f.results?.[zone.index],ending && zone.index===last)
    for(const mesh of batches) {
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor.needsUpdate=true
    }
  }
}
