import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { emblemGeometry } from '../arena/emblem.js'

// Downsize. A desk stamp gets the proportions of an industrial drop hammer.
// The hammer lands ahead of the chair. The earthquake is centred on Sterling.
const sat = n => Math.min(1,Math.max(0,n))
const stampX=.56
const stampZ=-3
const cant=.34
const cosCant=Math.cos(cant), sinCant=Math.sin(cant)
function smooth(a,b,t) {
  const x=sat((t-a)/(b-a))
  return x*x*(3-2*x)
}

function canvasMap(T,w,h,draw) {
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}

// This is both the brass lettering on the stamp and its impression in the marble.
function stampFace(c,w,h,text='FIRED') {
  c.strokeStyle=c.fillStyle='#fff'
  c.lineWidth=7
  const frame=(e,cut)=>{
    c.beginPath()
    c.moveTo(e+cut,e)
    for(const [x,y] of [[w-e-cut,e],[w-e,e+cut],[w-e,h-e-cut],[w-e-cut,h-e],[e+cut,h-e],[e,h-e-cut],[e,e+cut]]) c.lineTo(x,y)
    c.closePath()
    c.stroke()
  }
  frame(6,23)
  c.lineWidth=2
  frame(16,16)
  c.font='900 111px Arial,sans-serif'
  c.textAlign='center'
  c.letterSpacing='10px'
  c.fillText(text,w/2+4,104,370)
  for(const x of [40,w-40]) {
    c.translate(x,h*.5)
    c.beginPath()
    c.moveTo(0,-21); c.lineTo(12,0); c.lineTo(0,21); c.lineTo(-12,0)
    c.fill()
    c.translate(-x,-h*.5)
  }
}

function buildStamp(T,parent,type) {
  const stamp=new T.Group()
  parent.add(stamp)
  const metal=(color,roughness,metalness,emissive)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive})
  const brass=metal(0xfcc268,.24,.7,0x82411a)
  const lacquer=metal(0x301828,.19,.28,0x160912)
  const inlay=metal(0x751319,.37,.17,0x370803)
  const trim=new T.MeshBasicMaterial({color:new T.Color(2.7,1.42,.5)})
  const gilding=new Map([[brass,[]],[lacquer,[]],[inlay,[]],[trim,[]]])
  function box(m,x,y,z,w,h,d,r=.025,roll=0) {
    const b=new RoundedBoxGeometry(w,h,d,1,r)
    if(roll) b.rotateZ(roll)
    gilding.get(m).push(b.translate(x,y,z))
  }
  function turn(m,path) {
    const curve=path.map(([r,h])=>new T.Vector2(r,h))
    gilding.get(m).push(new T.LatheGeometry(curve,36).toNonIndexed())
  }

  // Die, red enamel fascia, stepped moulding, gold pins.
  box(lacquer,0,.095,0,3.48,.19,1.51,.05)
  box(brass,0,.23,0,3.72,.18,1.70,.055)
  box(trim,0,.16,0,3.68,.055,1.67)
  box(brass,0,.60,0,3.53,.78,1.56,.12)
  box(inlay,0,.59,0,3.57,.62,1.575,.08)
  box(lacquer,0,.98,0,3.37,.18,1.42,.06)
  box(brass,0,1.065,0,3.21,.1,1.32,.04)
  box(trim,0,1.122,0,2.94,.03,1.1)
  box(lacquer,0,1.151,0,2.86,.053,1.05)
  for(const sign of [-1,1]) {
    box(brass,sign*1.58,.60,0,.146,.81,1.67,.055)
    box(lacquer,sign*1.58,.599,.824,.092,.092,.067,.015,Math.PI/4)
    box(lacquer,sign*1.79,.6,0,.07,.355,.355,.02)
    for(let k=0;k<3;k++) {
      box(brass,sign*(.81+k*.17),1.19,0,.10,.092,.94-.18*k,.03)
      box(brass,sign*1.68,.60,(k-1)*.19,.27,.50,.095,.024)
    }
  }
  // Wood-turned handle with gold ferrules and a fat, readable silhouette.
  turn(brass,[[.62,1.14],[.62,1.22],[.575,1.26],[.47,1.28],[.42,1.35],[.42,1.4],[.36,1.43]])
  turn(lacquer,[[.39,1.39],[.344,1.5],[.29,1.68],[.32,1.85],[.42,2.09],
                [.53,2.16],[.61,2.30],[.615,2.44],[.59,2.55],[.51,2.67],
                [.34,2.74],[0,2.76]])
  turn(brass,[[.37,1.42],[.406,1.43],[.405,1.49],[.34,1.51]])
  turn(brass,[[.39,2.00],[.43,2.005],[.46,2.103],[.42,2.11]])
  turn(brass,[[.59,2.28],[.635,2.31],[.64,2.43],[.62,2.47],[.58,2.48]])
  turn(trim,[[.64,2.34],[.642,2.38]])
  turn(brass,[[.35,2.73],[.35,2.76],[.29,2.8],[0,2.8]])
  for(let i=0;i<18;i++) {
    const angle=2*Math.PI*i/18
    gilding.get(brass).push(new RoundedBoxGeometry(.027,.52,.057,1,.012)
      .translate(0,1.75,.309).rotateY(angle))
  }
  // Recessed corporate seal. The gold wings extend on a chained sweep.
  gilding.get(brass).push(new T.CylinderGeometry(.254,.254,.055,32)
    .rotateX(Math.PI/2).translate(0,2.38,.635).toNonIndexed())
  gilding.get(lacquer).push(new T.CylinderGeometry(.225,.225,.055,32)
    .rotateX(Math.PI/2).translate(0,2.38,.645).toNonIndexed())
  gilding.get(trim).push(emblemGeometry(.361,.038).translate(0,2.38,.69))
  for(const [m,geometries] of gilding) {
    stamp.add(new T.Mesh(mergeGeometries(geometries),m))
    geometries.length=0
  }
  const lettering = new T.Mesh(new T.PlaneGeometry(2.71,.556),new T.MeshBasicMaterial({
    map:type,alphaTest:.4,color:new T.Color(4,2.5,1.1)
  }))
  lettering.position.set(0,.592,.795)
  stamp.add(lettering)
  return {stamp,trim,brass}
}

// Rubber Stamp. Three split nibs fan out on each side of the handle.
function fan(T,stamp) {
  const shell=[]
  for(const sign of [-1,1]) for(let i=0;i<3;i++) {
    const crown=new T.Shape()
    const y=.15-i*.235, end=1.88-.26*i
    crown.moveTo(sign*.4,y)
    crown.lineTo(sign*end,y+.34-.095*i)
    crown.lineTo(sign*(end-.22),y+.073-.095*i)
    crown.lineTo(sign*.45,y-.17)
    crown.closePath()
    shell.push(new T.ExtrudeGeometry(crown,{
      depth:.078,bevelEnabled:true,bevelSegments:1,bevelSize:.019,bevelThickness:.025
    }))
  }
  const wings=new T.Mesh(mergeGeometries(shell),new T.MeshStandardMaterial({
    color:0xffd58d,roughness:.22,metalness:.64,emissive:0xb95110
  }))
  wings.position.set(0,2.19,-.08)
  stamp.add(wings)
  wings.visible=false
  return wings
}

// Protect the employee's silhouette for the last few frames of the drop.
// Project their actual position into each camera independently, including
// the meeting camera. Only the area overlapping them turns translucent.
function sightline(T,stamp) {
  const point={value:new T.Vector4()}
  const vary=`uniform vec4 sight;
    varying vec3 target;
  `
  function project(shader) {
    shader.uniforms.sight=point
    shader.vertexShader=vary+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 staff=(viewMatrix*vec4(sight.xyz,1.)).xyz;
      target=vec3(mvPosition.xy*staff.z-staff.xy*mvPosition.z,mvPosition.z);`)
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <opaque_fragment>',`
      #include <opaque_fragment>
      vec2 delta=(target.xy/min(-.01,target.z))*vec2(1.42,.88);
      float cut=(1.-smoothstep(.27,1.32,dot(delta,delta)))*sight.w;
      float shade=.5+.5*cos((gl_FragCoord.y-.46*gl_FragCoord.x)*.87);
      gl_FragColor.a*=1.-cut*(.995-.093*shade*shade*shade);`)
  }
  stamp.children.forEach((mesh,i)=>{
    mesh.renderOrder=-12+i
    const mat=mesh.material
    mat.transparent=true
    mat.depthWrite=true
    mat.onBeforeCompile=project
    mat.customProgramCacheKey=()=>'Downsize:sightline'
  })
  return (e,opening)=>point.value.set(e.x,e.action==='roll'?.55:.88,e.z,opening)
}

export function make(T,root) {
  const group=new T.Group()
  root.add(group)
  let seed=19061
  function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  const type=canvasMap(T,512,132,stampFace)
  const {stamp,trim,brass}=buildStamp(T,group,type)
  const wings=fan(T,stamp)
  const reveal=sightline(T,stamp)
  const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
  function ground(map,w,h,y,z,color) {
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,color,...additive}))
    m.position.set(0,y,z)
    m.rotation.x=-Math.PI*.5
    m.renderOrder=7
    group.add(m)
    return m
  }
  const receipt=canvasMap(T,512,132,stampFace)
  const impression=ground(receipt,4.26,2.21,.045,stampZ,0xffc258)
  impression.position.x=stampX
  impression.rotation.set(-Math.PI*.5,cant,0,'YXZ')
  const shade=ground(canvasMap(T,256,128,(c,w,h)=>{
    c.shadowBlur=23
    c.shadowColor=c.fillStyle='#000'
    c.shadowOffsetX=w
    c.fillRect(34-w,29,w-68,h-58)
  }),5.28,3.05,.024,stampZ,0x100819)
  shade.material.blending=T.NormalBlending
  shade.position.x=stampX
  shade.rotation.copy(impression.rotation)
  shade.renderOrder=-14
  // An appeal changes the print but never the CEO's intent.
  const appeals={range:'ABSENT',roll:'ON LEAVE',block:'VETOED'}
  let verdict='FIRED'
  const wave=ground(canvasMap(T,512,512,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2)
    g.addColorStop(.3,'#fc4c0000')
    g.addColorStop(.85,'#ff8a164c')
    g.addColorStop(.93,'#fff4ae')
    g.addColorStop(.945,'#fffacc')
    g.addColorStop(.963,'#ffb11c44')
    g.addColorStop(1,'#ff521600')
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  }),2,2,.05,0,0xfff0ba)

  const shardCount=132
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(additive),shardCount)
  group.add(sparks)
  sparks.frustumCulled=false
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const tmp=new T.Object3D()
  // The rim catches the light in two tall sprays just as the die falls.
  const streaks=new T.InstancedMesh(sparks.geometry,new T.MeshBasicMaterial({
    ...additive,color:new T.Color(3.1,1.68,.46)
  }),20)
  streaks.position.set(stampX,0,stampZ)
  streaks.rotation.y=cant
  streaks.frustumCulled=false
  streaks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  group.add(streaks)
  const particles=Array.from({length:shardCount},(_,i)=>{
    const a=i*2.399963
    sparks.setColorAt(i,new T.Color(4,1.1+random()*1.8,.3+random()*.45))
    return {
      x:Math.sin(a), z:Math.cos(a), r:random(), height:random(),
      s:.3+random()*.9, jitter:random()
    }
  })

  let transfer=0
  return function update(f) {
    const hit=f.move.hits[0]
    // Put the scorched floor and radial blast on the actual hit location.
    // Both must stay put when the chair rolls and turns during recovery.
    const center=f.strikes[0]||f.zones[0]
    group.position.set(center?.x||0,0,center?.z||0)
    group.rotation.y=center?.yaw||0
    // Let the die retract at full speed so the victory close-up has a clear lens.
    const age=f.state?.mode==='victory'
      ? Math.max(f.t-hit.at,f.state.modeTime)
      : f.strikes.length ? Math.max(0,f.t-hit.at) : f.t-hit.at
    const radius=hit.radius||hit.range||7
    const grow=smooth(0,.19,f.t)
    const rise=smooth(0,hit.at-.175,f.t)
    const drop=sat((age+.17)/.17)
    const slam=drop*drop*drop
    const flash=smooth(-.17,-.134,age)*(1-smooth(-.12,.11,age))
    const collapse=smooth(.034,.142,age)
    const impact=age>=0
    // A held heavy transforms into Golden Parachute at .24 seconds. If the
    // player releases just short of the threshold, let the die spring back.
    const charge=smooth(.61,1,f.boss.charge||0)
    transfer=Math.max(charge,f.start||f.t>.36?0:transfer-(f.dt??1/60)*11)
    stamp.visible=age<.142 && grow>0
    if(stamp.visible) {
      reveal(f.enemy,smooth(-.124,-.071,age))
      stamp.position.set(stampX,(2.40+.28*rise)*(1-slam)+.26*collapse+transfer*.4,stampZ)
      stamp.rotation.set(-(.24-.15*rise)*(1-slam),cant+.16*(1-rise),.14*(1-rise),'YXZ')
      const scale=grow*(1-.22*collapse)*(1-transfer)
      stamp.scale.set(scale,scale*(.84+.16*slam)*(1-collapse),scale)
      trim.color.setRGB(2.7+flash*4,1.36+3*flash,.46+flash*2)
      brass.emissive.setRGB(.25+.10*rise+flash*2+3*transfer,.077+.83*flash+2*transfer,.015+flash*.19+transfer)
      const unfold=smooth(.155,.44,f.t)*(1-smooth(-.126,-.008,age))
      wings.visible=!!f.boss.combo && unfold>0
      if(wings.visible) {
        wings.scale.set(.13+.87*unfold,.52+.48*unfold,1)
        wings.material.emissive.setRGB(.55+flash*3,.228+flash*1.6,.05+flash*.4)
      }
    }
    shade.visible=age<.10 && grow>0
    if(shade.visible) {
      shade.material.opacity=(1-smooth(.0,.10,age))*(.25+.64*slam)
      shade.scale.setScalar(grow*(1-transfer)*(1.19-.19*slam))
    }
    streaks.visible=age>-.14 && age<.117
    if(streaks.visible) {
      const tail=1-smooth(0,.117,age)
      streaks.material.opacity=(.16+.59*drop)*tail
      for(let i=0;i<streaks.count;i++) {
        const p=particles[i]
        const length=tail*slam*(1.1+p.r*2.14)
        tmp.position.set((i%2?1:-1)*(1.71+p.height*.26),stamp.position.y+.22+length*.5,p.z*.813)
        tmp.rotation.set(0,0,0)
        const width=.008+.015*p.jitter
        tmp.scale.set(width,length*.5,width)
        tmp.updateMatrix()
        streaks.setMatrixAt(i,tmp.matrix)
      }
      streaks.instanceMatrix.needsUpdate=true
    }
    const fade=1-smooth(.16,Math.max(.25,f.move.duration-hit.at),age)
    impression.visible=impact
    wave.visible=impact && age<.33
    if(impact) {
      const text=appeals[f.result]||'FIRED'
      if(text!==verdict) {
        verdict=text
        const {width,height}=receipt.image
        const c=receipt.image.getContext('2d')
        c.clearRect(0,0,width,height)
        stampFace(c,width,height,text)
        receipt.needsUpdate=true
      }
      const burst=1-smooth(.02,.16,age)
      const imprint=smooth(0,.055,age)
      impression.scale.setScalar(.72+.28*imprint)
      impression.material.opacity=fade*(1+burst)
      wave.material.opacity=(1-smooth(.11,.33,age))*1.75
      wave.scale.setScalar((.29+.78*(1-(1-sat(age/.2))**2))*radius)
    }
    sparks.visible=age<.65
    if(!sparks.visible) return
    sparks.material.opacity=impact ? fade : grow*.81*(1-transfer)
    for(let i=0;i<shardCount;i++) {
      const p=particles[i]
      if(!impact) {
        // Flecks rise out of the pad into the suspended die.
        const v=(p.jitter+f.t*(.68+.29*p.s))%1
        const spread=(1.35+.70*p.height)*(1-.26*v)
        tmp.position.set(stampX+p.x*spread,v*(stamp.position.y+.18),stampZ+p.z*spread*.54)
        tmp.rotation.set(.13*p.z,0,-.13*p.x)
        const size=grow*Math.sin(v*Math.PI)*p.s
        tmp.scale.set(.014*size,.13*size*(.56+flash),.014*size)
      } else {
        const amt=sat(age/(.26+.39*p.jitter))
        const r=radius*(.085+(.32+.6*p.r)*(1-(1-amt)**2))
        const h=.03+amt*(1-amt)*4*(.15+1.65*p.height*p.height)
        tmp.position.set(p.x*r,h,p.z*r)
        tmp.rotation.set(Math.PI*.50+(amt-.45)*p.height*1.87,Math.atan2(p.x,p.z),0,'YXZ')
        const size=(1-amt)*p.s
        tmp.scale.set(.027*size,(.24+(.44*p.r))*size,.02*size)
        if(i%3===0) {
          // Fire jets from the two brass edges at the actual point of contact.
          const pace=sat(age/(.18+.17*p.r))
          const sign=p.z<0?-1:1
          const x=sign*(1.4+pace*(1+p.height*1.8))
          const z=p.x*.79
          const flare=(1-pace)*p.s
          tmp.position.set(stampX+x*cosCant+z*sinCant,.08+pace*(1-pace)*1.85*p.height,stampZ-sinCant*x+cosCant*z)
          tmp.rotation.set(0,cant,sign*(-Math.PI*.5+.52-pace),'YXZ')
          tmp.scale.set(.032*flare,.52*flare,.025*flare)
        }
      }
      tmp.updateMatrix()
      sparks.setMatrixAt(i,tmp.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
  }
}
