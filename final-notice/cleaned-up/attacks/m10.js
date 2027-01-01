// LIGHT AUDIT / DEATH BY SLIDES
// A concentric gilt iris charges at the heart of the seraph.  Each ray is
// attached to its own locked strike, so the last trail stays where it hit.
const TAU = 2 * Math.PI, H = 2.1
const IVORY = [1, .925, .72], LEMON = [1, .68, .21]
const GILT = [1, .41, .045], RUSSET = [1, .17, .018]
const GLASS = [.26,.74,1]
const sat = x => Math.max(0, Math.min(1, x))
function ramp(lo, hi, x) {
  const u = sat((x - lo) / (hi - lo))
  return u * u * (3 - 2*u)
}
const hash = i => {
  const n = Math.sin(i * 817.113 + 155.432) * 65536
  return n - Math.floor(n)
}

// Single lookup used by all luminous geometry. Vertex UVs select either
// an engraved hard edge, a soft wash of light or a concentrated hot filament.
function brush(T) {
  const pixels = new Uint8Array(128*4*2)
  for (let i=0; i<128; i++) {
    const a = 1-Math.abs((i+.5)/64-1)
    pixels.set([255,255,255,Math.round(255*a*a*(3-2*a))], 4*i)
    pixels.set([255,255,255,Math.round(255*sat(.12*a*a+.34*a**5+.65*a**19))], 4*(128+i))
  }
  const tex = new T.DataTexture(pixels,128,2)
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// Indexed strips, packed into one draw for every ray, glint and flying fragment.
function strips(T, parent, texture, capacity, order) {
  const geo = new T.BufferGeometry()
  const data = new Float32Array(capacity * 4 * 9)
  const ix = new Uint16Array(capacity * 6)
  for (let i=0; i<capacity; i++) {
    const j = i*4
    ix.set([j,j+1,j+2,j+2,j+1,j+3], i*6)
  }
  const attr = new T.InterleavedBuffer(data,9).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',new T.InterleavedBufferAttribute(attr,3,0))
  geo.setAttribute('color',new T.InterleavedBufferAttribute(attr,4,3))
  geo.setAttribute('uv',new T.InterleavedBufferAttribute(attr,2,7))
  geo.setIndex(new T.BufferAttribute(ix,1))
  const mat = new T.MeshBasicMaterial({
    map:texture, vertexColors:true, transparent:true, blending:T.AdditiveBlending,
    depthWrite:false, toneMapped:false, side:T.DoubleSide, fog:false
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geo,mat)
  mesh.renderOrder = order
  mesh.frustumCulled = false
  parent.add(mesh)
  let p=0, ox=0,oz=0, c=1,s=0
  function orient(z) {
    const a=z.yaw??z.turn??0
    c=Math.cos(a); s=Math.sin(a)
    ox=z.x||0; oz=z.z||0
  }
  function point(x,y,z,rgb,a,u,v) {
    data[p++]=ox+x*c+z*s; data[p++]=y; data[p++]=oz+z*c-x*s
    data[p++]=rgb[0]; data[p++]=rgb[1]; data[p++]=rgb[2]
    data[p++]=a; data[p++]=u; data[p++]=v
  }
  // Strip length follows -Z. (dx,dy) is its changing half width.
  function strip(x,y,z,dx,dy,X,Y,Z,DX,DY,col,a,b=a,style=0) {
    const l = style ? 0 : .5, r = 1-l, v = style===2 ? .75 : .25
    point(x-dx,y-dy,z,col,a,l,v); point(x+dx,y+dy,z,col,a,r,v)
    point(X-DX,Y-DY,Z,col,b,l,v); point(X+DX,Y+DY,Z,col,b,r,v)
  }
  function stroke(x,y,z,X,Y,Z,w,col,a,b=a,style=0) {
    const scale = w/Math.max(.0001,Math.hypot(X-x,Y-y))
    const dx=(Y-y)*scale, dy=(x-X)*scale
    strip(x,y,z,dx,dy,X,Y,Z,dx,dy,col,a,b,style)
  }
  function finish() {
    mesh.visible = p>0
    geo.setDrawRange(0,p/6)
    attr.clearUpdateRanges()
    attr.addUpdateRange(0,p)
    attr.needsUpdate = true
    p=0
  }
  return {orient,mesh,strip,stroke,finish}
}

// Every advance of the presentation takes one person off the payroll.
// The four lit name badges also tell the player how many shots remain.
function makeSlides(T,parent,tex) {
  const card=new T.Group()
  parent.add(card)
  const glass=new T.Mesh(new T.PlaneGeometry(2.06,.94),new T.MeshBasicMaterial({
    transparent:true,color:0x251421,depthWrite:false,side:T.DoubleSide,toneMapped:false
  }))
  glass.material.forceSinglePass=true
  glass.renderOrder=46
  glass.position.z=-.012
  card.add(glass)
  const film=strips(T,card,tex,185,49)
  film.mesh.name='Quarterly headcount'
  const {stroke,strip}=film
  let previous=-1
  return function project(t,power,index) {
    const appear=ramp(.24,.41,t)
    card.visible=appear>.001 && power>.02
    if (!card.visible) return
    card.position.set(0,1.56+.36*appear,-.08)
    card.scale.y=appear
    glass.material.opacity=power*.87
    film.mesh.material.opacity=power*1.26
    if (previous===index) return
    previous=index
    for (const side of [-1,1]) {
      stroke(-1.03,side*.47,0,1.03,side*.47,0,.008,LEMON,.85)
      stroke(side*1.03,-.47,0,side*1.03,.47,0,.008,LEMON,.85)
      stroke(-.94,side*.42,0,.94,side*.42,0,.004,GILT,.65)
      stroke(side*.88,-.47,0,side*.88,-.94,0,.009,LEMON,.89,.13)
      for(let j=0;j<6;j++){
        const y=(j-2.5)*.14
        stroke(.96*side,y-.027,0,.96*side,y+.027,0,.021,LEMON,.6)
      }
    }
    // Receding headcount, rising revenue. Only the bars with a future shine.
    for(let col=0;col<4;col++){
      const x=(col-1.5)*.435
      const active=col>=index
      const a=active?1.12:.14
      const tint=active?IVORY:RUSSET
      const y=-.11
      for(let j=0;j<16;j++){
        const phi=TAU*j/16,next=TAU*(j+1)/16
        const u=x+.079*Math.cos(phi),v=y+.079*Math.sin(phi)
        const U=x+.079*Math.cos(next),V=y+.079*Math.sin(next)
        strip(x,y,0,0,0,(U+u)/2,(V+v)/2,0,(U-u)/2,(V-v)/2,tint,a)
      }
      strip(x,y-.104,0,.072,0,x,y-.15,0,.138,0,tint,a)
      strip(x,y-.15,0,.138,0,x,y-.21,0,.15,0,tint,a)
      if(!active) {
        stroke(x-.142,y-.22,0,x+.142,y+.07,0,.017,RUSSET,.92)
      }
      const top=.09+col*.044
      strip(x,.026,0,.15,0,x,top,0,.15,0,GILT,.18,.87)
    }
    stroke(-.798,.102,0,-.237,.216,0,.016,IVORY,1)
    stroke(-.237,.216,0,.078,.17,0,.016,IVORY,1)
    stroke(.078,.17,0,.697,.321,0,.016,IVORY,1)
    strip(.67,.31,0,.024,-.081,.835,.35,0,0,0,IVORY,1)
    film.finish()
  }
}

function makeIris(T,parent,tex,slides) {
  const dial = strips(T,parent,tex,1450,47)
  const {strip,stroke}=dial
  const sector = (r,h,start,extent,color,alpha,style=0) => {
    const n=Math.ceil(extent*23)
    for (let j=0; j<n; j++) {
      const a=start+extent*j/n,b=start+extent*(j+1)/n
      const x=Math.cos(a), y=Math.sin(a), u=Math.cos(b), v=Math.sin(b)
      strip(x*r,y*r,0,x*h,y*h,u*r,v*r,0,u*h,v*h,color,alpha,alpha,style)
    }
  }
  sector(.72,.085,0,TAU,GILT,.43,1)
  sector(.72,.009,0,TAU,LEMON,.97)
  sector(.955,.004,0,TAU,GILT,.85)
  sector(.58,.005,0,TAU,GILT,.82)
  for (let i=0; i<12; i++) {
    const a=i*TAU/12,c=Math.cos(a),s=Math.sin(a)
    sector(.775,.016,a+.06,TAU/12-.12,LEMON,.72)
    sector(.888,.006,a+.09,TAU/12-.18,GILT,.94)
    const long=i%3===0
    const r=long?1.22:1.025
    strip(.8*c,.8*s,0,0,0,.932*c,.932*s,0,-.036*s,.036*c,GILT,.75,1)
    strip(.932*c,.932*s,0,-.036*s,.036*c,r*c,r*s,0,0,0,IVORY,.96,.43)
    if (long) {
      stroke(.52*c,.52*s,0,1.32*c,1.32*s,0,.07,GILT,.2,.52,2)
      // Three feather bars flanking the corporate lozenge.
      for (let k=0; k<3; k++) {
        const w=.052+k*.033, h=1.025-k*.053
        for (let side=-1; side<=1; side+=2) {
          stroke(c*h-s*w*side,s*h+c*w*side,0,
            c*(h+.17)-s*w*side,s*(h+.17)+c*w*side,0,.006,LEMON,.95,.28)
        }
      }
    }
    for (let j=1; j<6; j++) {
      const b=a+j*TAU/72, u=Math.cos(b),v=Math.sin(b)
      stroke(.786*u,.786*v,0,(j===3?.866:.826)*u,(j===3?.866:.826)*v,0,.004,LEMON,.92,.54)
    }
  }
  dial.finish()
  dial.mesh.name = 'Halcyon • audit shutter'
  // The charged variant indexes four projected slides like a film gate.
  const frames = slides ? strips(T,parent,tex,160,48) : null
  const project = slides ? makeSlides(T,parent,tex) : null
  return function iris(t, charge, power, aperture, resolve, index, spent) {
    const scale = 1.62 * aperture
    dial.mesh.scale.setScalar(scale)
    dial.mesh.rotation.z = TAU * (.076*t+.16*charge+.14*resolve)
    dial.mesh.material.opacity = power
    dial.mesh.visible = power>.01
    if (!frames) return
    project(t,power*(1-resolve),spent)
    const edge=frames.stroke
    for (let side=-1; side<=1; side+=2) {
      edge(-1.42,side*.86,0,1.42,side*.86,0,.006,GILT,.72)
      edge(side*1.42,.86,0,side*1.42,-.86,0,.006,LEMON,.94)
      for (let k=0; k<8; k++) {
        const y=(k-3.5)*.205
        edge(side*1.37,y-.049,0,side*1.37,y+.049,0,.016,GILT,.67)
      }
      for (let k=0; k<4; k++) {
        const active = index===k, x=side*(1.235-.11*k)
        edge(x,.56,0,x,.46-.085*k,0,.025,
          active?IVORY:LEMON,active?1:.32)
        edge(x,-.56,0,x,-.46+.085*k,0,.025,
          active?IVORY:LEMON,active?1:.32)
      }
    }
    frames.mesh.position.z=-.28
    frames.mesh.material.opacity=power
    frames.mesh.scale.setScalar(1.32*aperture)
    frames.finish()
  }
}

// The line cuts through the curtain wall. Light on the floor and the glass
// starburst stop at it, even when the player is up against an arena edge.
function horizon(zone,boss) {
  const u=Math.sin(boss.yaw), v=Math.cos(boss.yaw)
  const x=boss.x+zone.x*v+zone.z*u, z=boss.z+zone.z*v-zone.x*u
  const yaw=boss.yaw+zone.yaw
  const proj=x*Math.sin(yaw)+z*Math.cos(yaw)
  return Math.min(zone.range, proj+Math.sqrt(Math.max(0,18.7**2-x*x-z*z+proj*proj)))
}

function star(g,x,y,z,r,strength) {
  const {strip} = g
  const short=.2*r
  strip(x-r,y,z,0,short,x,y,z,0,short,LEMON,0,strength,2)
  strip(x,y,z,0,short,x+r,y,z,0,short,LEMON,strength,0,2)
  strip(x,y-r,z,short,0,x,y,z,short,0,IVORY,0,strength*.7,2)
  strip(x,y,z,short,0,x,y+r,z,short,0,IVORY,strength*.7,0,2)
}

function intake(g,t,charge,energy) {
  for (let i=0; i<44; i++) {
    const n=hash(i),q=(n+t*(1.1+hash(i+100)))%1
    const a=i*2.4+1.32*q+t
    const radius=.19+(1-q)**2*(2.2+hash(i+31))
    const rear=radius+.22+.23*n
    const dx=Math.cos(a),dy=Math.sin(a)
    const width=.009+.022*n
    const z=-1-1.2*(1-q)-.32*n
    const light=energy*q*(.85+charge*.71)
    const X=dx*radius,Y=H+dy*radius
    g.strip(Math.cos(a-.17)*rear,H+Math.sin(a-.17)*rear,z-.24,0,0,
      X,Y,z,-dy*width,dx*width,i%3 ? LEMON : IVORY,0,light)
    if (i%5===0) star(g,X,Y,z,.25,light*.72)
  }
}

// Travelling fronts are expanding circles seen end-on. They follow the
// initial flash, never leading it or suggesting separate instances of damage.
function front(g,d,r,energy) {
  let x=r,y=0
  for (let j=1; j<=64; j++) {
    const a=TAU*j/64
    const X=Math.cos(a)*r,Y=Math.sin(a)*r
    const e=energy*(.57+.43*Math.cos(6*a))
    g.strip(x,H+y,-d,x*.018,y*.018,X,H+Y,-d,X*.018,Y*.018,LEMON,e,e*.92,1)
    g.strip(x,H+y,-d,x*.006,y*.006,X,H+Y,-d,X*.006,Y*.006,IVORY,e*.94)
    x=X; y=Y
  }
}

// A successful roll leaves a low, dark silhouette under the shot. A parry
// bleeds the light away past the guard. Neither changes the danger zone.
function core(g,zone,wide,light,result,contact,flash) {
  const range=zone.range
  const hit=result==='hit', roll=result==='roll', block=result==='block'
  const n=block||roll?36:1
  const strength=hit ? .85+.31*flash : .86
  let h=.46,w=.32*wide,power=strength
  for (let i=1; i<=n; i++) {
    const t=i/n, dist=.46+(range-.46)*t
    const clear=roll ? 1-ramp(.36,2.8,Math.abs(dist-contact+1.3)) : 0
    const loss=block ? .82*ramp(contact-.6,contact+.45,dist) : 0
    const W=wide*(.32+.68*t)*(1-.52*clear)
    const P=strength*(1+.36*t)*(1-.64*clear-loss)
    g.strip(0,H,-h,w,0,0,H,-dist,W,0,IVORY,light*power,light*P,2)
    g.strip(0,H,-h,0,w,0,H,-dist,0,W,IVORY,light*power,light*P,2)
    g.strip(0,H,-h,w*1.38,0,0,H,-dist,W*1.38,0,GILT,.25*light*power,.25*light*P,1)
    g.strip(0,H,-h,0,w*1.45,0,H,-dist,0,W*1.45,GILT,.22*light*power,.22*light*P,1)
    h=dist; w=W; power=P
  }
  if (block) {
    for (let side=-1;side<=1;side+=2) {
      const r=side*(.3+.8*wide)
      g.strip(0,H,-contact,0,.068,r,H+.85,-contact+.86,.15,0,GLASS,light*1.7,0,2)
      g.strip(0,H,-contact,.088,0,r,H-.54,-contact+.52,0,.16,GLASS,light*1.4,0,2)
    }
  }
}

function plume(g,zone,age,d,recovery,final,result,contact) {
  const {strip}=g
  const radius=zone.width*.5
  const progress=sat(age/recovery)
  const coreTime=final ? .217 : .151
  const flash=1-ramp(.012,.072,age)
  const hot=1-ramp(.023,coreTime,age)
  const drift=1-ramp(.055,final ? .38 : .222,age)
  const range=zone.range
  if (hot>.001) {
    // The dense part relinquishes the employee silhouette after the flash.
    const wide=radius*(.23+.53*flash+.15*hot)
    const light=hot*(.63+.85*flash)
    core(g,zone,wide,light,result,contact,flash)
    // Floor bounce. The width peaks at the actual edges of the hitbox.
    strip(0,.039,-.3,radius,0,0,.039,-d,radius,0,GILT,light*.56,light*.75,1)
    strip(0,.041,-.3,.41,0,0,.041,-d,.73,0,LEMON,light*.67,light*.61,2)
    for (let i=-1; i<=1; i+=2) {
      const x=i*radius
      strip(x,.043,-.8,.28,0,x,.043,-d,.28,0,LEMON,hot*.57,hot*.86,2)
    }
    front(g,1.6+age*49,radius*(.62+age*3.24),hot)
    front(g,4.6+age*84,radius*(.5+age*2.3),hot*.84)
    if (result==='hit') {
      front(g,Math.max(.95,contact-17*age),radius*(.35+age*3.6),1.24*hot)
    }
  }
  if (drift>.001) {
    // Two opposing sets of gilded helical streamers. The first set is
    // smooth and tapered, the second fractures as the beam evaporates.
    const rings=final?8:6, steps=112
    for (let i=0; i<rings; i++) {
      const dir=i%2===0 ? 1 : -1
      const start=i*TAU/rings+dir*age*24
      const pitch=dir*(1.04+hash(i)*1.6)
      const size=(.55+hash(i+1)*.37)*(1+age*.91)*radius
      let x=0,y=H,z=-.46,dx=0,dy=0,prev=0
      for (let j=1; j<=steps; j++) {
        const u=j/steps, h=u*range
        const wave=hash(i*61+j)-.5
        const a=start-pitch*h*.39+(i<3 ? .006 : .083)*wave
        const c=Math.cos(a),s=Math.sin(a)
        const r=(.17+size*ramp(0,3.6,h))*(1+(i<3 ? .012 : .08)*wave)
        const X=c*r,Y=H+s*r,Z=-.46-(range-.46)*u
        const w=(i<3 ? .11 : .026)*(.86+.39*Math.sin(h*1.6-age*52))*(hot+.3)
        const alpha=drift*(.46+.37*Math.sin(h*2.05-age*43+i))*(.86+.24*wave)
        strip(x,y,z,dx,dy,X,Y,Z,c*w,s*w,i<3?LEMON:GILT,prev,alpha,1)
        if (i<3) strip(x,y,z,dx*.24,dy*.24,X,Y,Z,c*w*.24,s*w*.24,IVORY,prev*.77,alpha*.77,1)
        x=X; y=Y; z=Z; dx=c*w; dy=s*w; prev=alpha
      }
    }
    for (let i=0; i<46; i++) {
      const a=i*2.4+age*3.7, n=hash(i+118)
      const r=(radius*.77+age)*(hash(i+109)**1.4)
      const x=Math.cos(a)*r,y=H+Math.sin(a)*r
      const z=(age*72+n*range)%range
      const w=.005+n*.026
      strip(x,y,-Math.max(.52,z-n*7),0,0,x,y,-Math.max(.54,z),w,w,IVORY,0,drift*.89)
    }
    if (d<range-.1) star(g,0,H,-d,2.55+age*6,drift*1.42)
  }

  // Ember spray hugs the sheared edges of the floor and carries momentum
  // sideways. Two trails may coexist during the multi-shot presentation.
  const dying=1-ramp(.32,1,progress)
  for (let i=0; i<86; i++) {
    const n=hash(i+73), speed=hash(i+93)
    const t=age-hash(i)*.062
    if (t<0 || t>.19+.34*n) continue
    const side=i%2===0?1:-1
    const x=side*((radius*.82)*hash(i+1)+t*(1.2+speed*5.3))
    const z=-.65-(d-.86)*hash(i+54)-2.3*t
    const vy=1+n*6.3
    const y=.055+t*(vy-10*t)
    if (y<=.03) continue
    const w=.009+.021*n, k=.024+.035*speed
    const alpha=dying*(1-t)*(.6+.7*n)
    strip(x-side*k*(1.2+speed*5.3),y-k*(vy-20*t),z+.13,0,0,x,y,z,w,w,
      n>.54?LEMON:RUSSET,0,alpha)
    if (i%7===0) star(g,x,y,z,.16+n*.19,alpha*.6)
  }
}

export function make(T,group,id=10) {
  const tex=brush(T), optic=new T.Group()
  group.add(optic)
  const iris=makeIris(T,optic,tex,id===14)
  const g=strips(T,group,tex,3400,50)
  const aim={x:0,z:0,yaw:0}
  g.mesh.name='The Cloud • projection'
  return function update(f) {
    const {t,move,zones,strikes}=f
    const last=strikes[strikes.length-1]
    const closing=f.state?.mode==='victory'
    const next=closing?null:zones[0]
    const final=closing && last ? last : move.hits[move.hits.length-1]
    const age=t-final.at
    const end=move.duration-final.at
    const active=last && t-last.at<.071 ? last : (next||last)
    if (!active) {
      optic.visible=g.mesh.visible=false
      return
    }
    const locked=active.at-t
    const charge=ramp(0,move.windup,t)
    const glint=ramp(.19,.157,locked)*ramp(.074,.149,locked)
    const blast=last ? 1-ramp(.009,.173,t-last.at) : 0
    const fade=ramp(0,.18,t)*(1-ramp(.04,.36,age))
    const aperture=(.45+.55*ramp(0,.22,t))*(1-.18*charge-.12*glint+.33*blast+.89*sat(age*2))
    // The film gate leads the boss's sweeping arms. Keep each burnt trail
    // pinned to its strike when the aim advances to the following slide.
    const blend=last&&next ? ramp(.029,.097,t-last.at) : 1
    const from=last||active, to=next||active
    const turn=to.yaw-from.yaw
    const yaw=aim.yaw=(from.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*blend)*
      (id===14?ramp(.24,.51,t):1)
    aim.x=from.x+(to.x-from.x)*blend
    aim.z=from.z+(to.z-from.z)*blend
    const z=-1.08-.3*charge-.56*blast
    optic.visible=fade>0
    optic.position.set(aim.x+Math.sin(yaw)*z,H,aim.z+Math.cos(yaw)*z)
    optic.rotation.y=yaw
    iris(t,charge,fade*(.66+.22*charge+.23*glint),aperture,sat(age*4),active.index,strikes.length)
    g.mesh.material.opacity=f.state?.reduceFX ? .48 : 1
    g.orient(aim)
    if (age<.055) intake(g,t,charge,ramp(0,.19,t)*(1-ramp(-.09,.055,age)))
    if (fade>.001) {
      star(g,0,H,z,(.38+.58*charge+1.79*glint+2.1*blast)*aperture,
        fade*(.52+charge+glint*1.28+blast*.85))
      if (locked>0 && locked<.19) {
        const strength=ramp(.19,.153,locked)*(.36+.21*glint)
        g.strip(0,H,-.46,.062,0,0,H,-active.range,.11,0,LEMON,strength,strength,1)
      }
    }
    for (const area of strikes) {
      const delta=t-area.at
      if (delta<-.000001 || delta>=Math.min(end,.54)) continue
      g.orient(area)
      const contact=(area.x-f.enemyX)*Math.sin(area.yaw)+(area.z-f.enemyZ)*Math.cos(area.yaw)
      plume(g,area,Math.max(0,delta),horizon(area,f.boss),end,
        area.at===final.at,f.results?.[area.index],contact)
    }
    g.finish()
  }
}
