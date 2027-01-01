// Severance • a letter opener grows into a gilded sabre as Voss signs the notice.
// Motion is sampled in seconds from the same attack clock as the hit area.
const { PI, sin, cos, sqrt, min, max, abs } = Math
function ease(a, b, value) {
  const t = min(1, max(0, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Blade space is in metres across X,Y and fractions of the blade length along Z.
// Each face of the nib has a separate bevel, gold inlay, ink channel and hot edge.
function letterOpener(T) {
  const positions = [], colors = []
  const ivory = [4.4, 3.8, 2.26], foil = [2.4, 1.36, .33], white = [2.6, 2.2, 1.67]
  const gold = [1.42, .61, .09], bronze = [.48, .146, .025], ink = [.057, .014, .023]
  const vertex = (p, c) => { positions.push(...p); colors.push(...c) }
  const strip = (p, q, r, s, c, d = c) => {
    vertex(p, c); vertex(q, c); vertex(r, d)
    vertex(p, c); vertex(r, d); vertex(s, d)
  }
  const section = [
    // u, half width, top of ink channel
    [.093,.094,.012], [.155,.149,.015], [.245,.329,.012], [.30,.344,.088],
    [.366,.357,.018], [.45,.35,.012], [.55,.309,.01], [.65,.245,.009],
    [.75,.185,.007], [.85,.119,.005], [.94,.054,.003], [1,.001,0]
  ]
  function nib([u,w,gap], side, face) {
    const c = .49 * sin((u - .093) / .907 * PI)
    const h = min(1, w / .2) * face
    return [[c, .075*h, u], [c+gap*side, .075*h, u], [c+.44*w*side,.056*h,u],
      [c+.51*w*side,.053*h,u], [c+.74*w*side,.04*h,u], [c+.92*w*side,.012*h,u],
      [c+w*side,0,u]]
  }
  for (const face of [-1,1]) for (const side of [-1,1]) {
    let prev
    section.forEach((row, i) => {
      const cur = nib(row, side, face)
      if (prev) {
        const pigment = [ink, side > 0 ? gold : bronze, foil,
          side > 0 ? bronze : gold, side > 0 ? white : foil, ivory]
        for (let n = 0; n < 6; ++n) {
          strip(prev[n],prev[n+1],cur[n+1],cur[n],pigment[n])
        }
      }
      prev = cur
    })
    // The guard fans out from a lozenge, like the HALCYON seal.
    for (let k=0; k<3; k++) {
      const at = .043 + k*.023, wing = (.28 + k*.086) * side
      const a=[0,0,at], b=[wing,0,at+.019], c=[wing*1.13,0,at+.052]
      const d=[0,0,at+.024], e=[0,.102*face,at+.016], f=[wing*.81,.025*face,at+.027]
      strip(a,b,f,e,bronze,gold); strip(e,f,c,d,foil,white)
    }
  }
  const grip = [[-.103,0,foil],[-.078,.106,gold],[-.059,.057,ink],
    [.022,.057,ink],[.035,.113,gold],[.048,.10,foil],[.088,.13,ink],[.128,0,foil]]
  for (let k=0; k<8; ++k) {
    const a = k * PI/4, b = (k+1)*PI/4
    const point = (p,theta) => [p[1]*sin(theta),p[1]*cos(theta),p[0]]
    for (let i=1; i<grip.length; ++i) {
      const p=grip[i-1], q=grip[i]
      strip(point(p,a), point(p,b), point(q,b), point(q,a), p[2], q[2])
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  // Alternating flutes of the glass wall ripple along the steel. The travelling
  // band reaches the tip on commitment and races back on a successful cut.
  const steel = new T.ShaderMaterial({
    side:T.DoubleSide, vertexColors:true,
    uniforms:{band:{value:-1}, heat:{value:0}},
    vertexShader:`
      varying vec3 dye,facet,eye,p;
      void main() {
        vec4 view=modelViewMatrix * vec4(position,1.);
        gl_Position=projectionMatrix * view;
        dye=color;
        facet=normalMatrix * normal;
        eye=-view.xyz;
        p=position;
      }
    `,
    fragmentShader:`
      uniform float band,heat;
      varying vec3 dye,facet,eye,p;
      void main() {
        vec3 n=normalize(facet);
        vec3 ray=reflect(-normalize(eye),n);
        float along=p.z-.12*p.x;
        float strips=sin(ray.y*5.8+ray.x*2.4+along*18.);
        float reflection=.46+.37*strips+.2*ray.y;
        float streak=smoothstep(.81,1.,strips);
        float edge=smoothstep(2.5,4.4,dye.r);
        float pulse=1.-smoothstep(.0,.105,abs(along-band));
        float metal=smoothstep(.12,1.6,dye.r);
        vec3 shade=dye*(.34+.72*reflection+.41*streak);
        shade+=vec3(.53,.40,.22)*streak*metal;
        shade+=vec3(.056,.084,.126)*max(-strips,0.)*metal;
        // A short fan of incised rays bracketing the nib's diamond ink well.
        float x=abs(p.x-.49*sin((p.z-.093)*3.4638));
        float groove=p.z-x*.276;
        float cuts=abs(fract(groove*25.)-.5);
        float aa=min(.4,fwidth(groove)*14.);
        float engraving=(1.-smoothstep(.042,.079+aa,cuts)) * metal *
            smoothstep(.24,.26,groove)*(1.-smoothstep(.353,.36,groove));
        shade=mix(shade,vec3(2.13,1.49,.38),engraving);
        shade=mix(shade,dye,edge);
        shade+=vec3(2.7,1.97,.83)*(metal*.82+.18)*(pulse+heat*.37);
        gl_FragColor=vec4(shade,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  return new T.Mesh(geo, steel)
}

// One small indexed buffer for luminous ribbons and ejected filings. A fixed
// capacity keeps the move allocation-free, including in the live meeting feed.
function penLight(T, group) {
  const geom = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(3*4096), 3)
  const color = new T.BufferAttribute(new Float32Array(3*4096), 3)
  const index = new T.BufferAttribute(new Uint16Array(6*4096), 1)
  for (const attr of [position,color,index]) attr.setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position', position)
  geom.setAttribute('color', color)
  geom.setIndex(index)
  const material = new T.MeshBasicMaterial({
    transparent:true, blending:T.AdditiveBlending, depthWrite:false,
    side:T.DoubleSide, vertexColors:true, fog:false, forceSinglePass:true
  })
  const mesh = new T.Mesh(geom, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 24
  group.add(mesh)
  let n = 0, k = 0
  return {
    begin() { n = k = 0 },
    point(x,y,z,r,g,b) {
      position.setXYZ(n,x,y,z); color.setXYZ(n++,r,g,b)
    },
    row(size) {
      for (let j=n-size; j<n-1; j++) {
        index.array[k++] = j-size; index.array[k++] = j-size+1; index.array[k++] = j
        index.array[k++] = j; index.array[k++] = j-size+1; index.array[k++] = j+1
      }
    },
    finish() {
      mesh.visible = k > 0
      geom.setDrawRange(0,k)
      position.needsUpdate = color.needsUpdate = index.needsUpdate = true
    }
  }
}

// The lock-on camera and the office meeting use different lenses. A diffraction
// star on a sprite stays readable from both without estimating the view vector.
function glints(T, group) {
  const n = 128, data = new Uint8Array(n*n*4)
  for (let i=0; i<n*n; ++i) {
    const x=abs((i%n+.5)*2/n-1), y=abs((Math.floor(i/n)+.5)*2/n-1)
    const r=Math.hypot(x,y), haze=max(0,1-r)
    const edge=max(0,1-min(x,y)*23)
    const hot=Math.exp(-r*r*117)
    data[i*4]=255
    data[i*4+1]=139+116*hot
    data[i*4+2]=28+227*hot
    data[i*4+3]=255*min(1, hot + .42*haze**5 + 1.32*edge**2*haze)
  }
  const map=new T.DataTexture(data,n,n)
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  function build(rotation) {
    const sprite=new T.Sprite(new T.SpriteMaterial({map,rotation,fog:false,
      depthWrite:false,blending:T.AdditiveBlending,transparent:true}))
    sprite.renderOrder=26
    group.add(sprite)
    return (point,scale,bright) => {
      sprite.visible=bright>.002 && scale>.002
      sprite.position.copy(point)
      sprite.scale.set(scale,scale*.75,1)
      sprite.material.color.setRGB(bright,bright*.89,bright*.69)
    }
  }
  return [build(-.21),build(.18)]
}

const facets = [
  // Inset from the sharpened outer edge (m), RGB light per fragment
  [3.25,0,0,0], [2.2,.072,.026,.013], [1.3,.123,.032,.009],
  [.62,.24,.105,.023], [.39,.47,.185,.039], [.22,.98,.522,.086],
  [.126,1.5,.88,.28], [.103,3.56,2.51,.94], [.021,4,3.35,2.31],
  [0,3.22,2.21,.72], [-.023,.68,.21,.017], [-.102,.19,.068,.009], [-.31,0,0,0]
]
const streaks = [
  // First and last point of cut, inset, vertical separation, width
  [0,.93,.16,.09,.015], [.18,1,.66,-.088,.022], [.045,.875,.89,.05,.009],
  [.32,.93,1.53,-.175,.019], [.07,.7,1.98,.106,.023], [.25,.87,2.6,.14,.01],
  [.013,.678,.58,.185,.021], [.6,1,.29,-.12,.016]
]
const random = n => { const v = sin(n * 71.469) * 71542.238; return v - Math.floor(v) }
const filing = Array.from({length:96},(_,i) => {
  const u = i/96
  return {
    u, onset: Math.asin(2*u-1) * (u<.5 ? .128 : .09) * 2/PI,
    r: random(i+100), speed:random(i+10), rise:random(i+7), size:random(i+605)
  }
})

// Vary the speed through the fixed 120° cut so a strafing target meets
// the belly of the curved blade during hitstop. The locked perimeter and
// both endpoints are invariant. Limiting the skew and its rate of change
// keeps the slash moving forward even when an employee rolls through Voss.
const warp = (u, skew) => u + 4*u*(1-u)*skew
function contactSkew(f, ox, oz, yaw, arc) {
  const x=f.enemyX-ox, z=f.enemyZ-oz
  if (!Number.isFinite(x+z)) return 0
  const dist=Math.hypot(x,z)
  const angle=Math.atan2(x,-z)+yaw
  const bearing=Math.atan2(sin(angle),cos(angle))
  const inside=ease(.5,1.4,dist)*(1-ease(arc*.5,arc*.8,abs(bearing)))
  const offset=bearing/arc-.035-.24/max(dist,1)
  return inside*min(.215,max(-.215,offset))
}

export function make(T, group) {
  const blade = letterOpener(T)
  group.add(blade)
  const light = penLight(T,group)
  const [pommel, point] = glints(T,group)
  const hand = new T.Vector3(), tip = new T.Vector3(), axis = new T.Vector3()
  const wide = new T.Vector3(), normal = new T.Vector3(), matrix = new T.Matrix4()
  let last=-1, skew=0
  return function update(f) {
    const hit = f.move.hits[0], range = hit.range, arc = hit.angle, t = f.t
    // Freeze the trail in the locked zone while the chair rolls past it.
    const zone=f.strikes?.[0] || f.zones?.[0]
    const ox=zone?.x || 0, oz=zone?.z || 0, yaw=zone?.yaw || 0
    const d = t - hit.at
    const progress = .5 + .5 * sin(PI/2 * min(1,max(-1,d/(d<0 ? .128 : .09))))
    const reset=f.start || last<0 || t<last
    if (reset || last<hit.at) {
      const target=contactSkew(f,ox,oz,yaw,arc)
      const step=2.2*(t-last)
      skew=reset || !progress ? target : skew+min(step,max(-step,target-skew))
    }
    last=t
    const cut=warp(progress,skew)
    const lock = ease(-.17,-.112,d)
    const swing = (cut-.5)*arc
    const a = swing + .22*(1-lock) - yaw
    // Only the hand comes from the rig. The tip always agrees with the sim,
    // including at the end of a lunge or when the blade crosses the camera.
    const palm = f.rig?.rHand
    if (palm) {
      palm.getWorldPosition(hand)
      group.worldToLocal(hand)
    } else {
      hand.set(-1.22+progress*(2.95-1.08*progress), 2.24-.79*progress, -.44-2.95*progress+2.52*progress*progress)
    }
    tip.set(ox+sin(a)*range, 2.21-2.04*cut + (1-lock)*1.025, oz-cos(a)*range)
    axis.subVectors(tip,hand)
    const reach = axis.length()
    axis.normalize()
    const roll = -.40 + .64*lock - 1.15*cut
    wide.set(cos(a)*cos(roll),sin(roll),sin(a)*cos(roll))
    normal.crossVectors(axis,wide).normalize()
    wide.crossVectors(normal,axis)
    const draw = (.12*ease(0,.117,t) + .88*ease(.14,.291,t)) * (1-ease(.109,.267,d))
    blade.visible = draw > .001
    blade.position.copy(hand)
    blade.quaternion.setFromRotationMatrix(matrix.makeBasis(wide,normal,axis))
    blade.scale.set(sqrt(draw),sqrt(draw),reach*draw)
    tip.lerpVectors(hand,tip,draw)
    const picked=ease(0,.116,t)*(1-ease(.116,.255,t))
    const flash=1-ease(0,.067,abs(d+.17))
    const hitBoost=f.result==='hit' ? 1 : 0
    const contact=hitBoost*(1-ease(.017,.094,d))
    blade.material.uniforms.band.value=hitBoost ? 1.05-9.3*d : 1+8*(d+.17)
    blade.material.uniforms.heat.value=.65*flash+contact
    pommel(hand,.85+picked, 4*picked)
    point(tip, (.62+flash*2.46+contact*1.64)*sqrt(draw), 5*flash+draw*(.84+contact*4))
    light.begin()
    // File a stream of flecks down into the pen before the signature.
    for (let i=0; i<27; i++) {
      const seed=filing[i], q=(t-seed.r*.126)/.146
      if (q<=0 || q>=1) continue
      const theta=seed.rise*6.283, dx=cos(theta), dz=sin(theta)
      const r=(1-q)*(.76+seed.speed*.62), h=seed.size*2-.95
      const x=hand.x+dx*r, y=hand.y+h*r, z=hand.z+dz*r
      const l=.11*sin(PI*q), w=l*.144, b=2.5*q
      light.point(x+dx*l,y+h*l,z+dz*l,0,0,0)
      light.point(x+dz*w,y+w,z-dx*w,b,b*.64,b*.22)
      light.point(x-dz*w,y-w,z+dx*w,b,b*.43,b*.17)
      light.point(x-dx*l,y-h*l,z-dz*l,0,0,0)
      light.row(2)
    }
    if (cut>0 && d<.36) {
      // Radial gradient at the cutting edge. The rack of light contracts to
      // its tip, lifts, and scatters. All its samples follow the same plane.
      const start = ease(.073,.359,d)
      const span = max(0,cut-start)
      const intensity = ease(0,.15,cut) * (1-ease(.025,.27,d))
      const release = ease(.04,.34,d)
      for (let i=0; i<=60; ++i) {
        const u=i/60, sweep=start+span*u
        const theta=arc*(sweep-.5)-yaw, ax=sin(theta), az=-cos(theta)
        const y=2.21-2.04*sweep+.26*release
        const cone = sqrt(sin(u*PI)) * min(1,3*span)
        const fade = ease(0,.24,u) * (.3+.7*u) * intensity
        for (let j=0;j<facets.length;j++) {
          const band=facets[j], x=band[0]*cone
          const r=range-x-.07*release
          const h=y+x*(.061+.345*sweep)
          light.point(ox+ax*r,h,oz+az*r,band[1]*fade,band[2]*fade,band[3]*fade)
        }
        if (i) light.row(facets.length)
      }
      for (let n=0; n<streaks.length; ++n) {
        const stroke=streaks[n], begin=max(stroke[0],start), end=min(cut,stroke[1])
        if (end<=begin) continue
        for (let i=0;i<=28;i++) {
          const u=i/28, q=begin+(end-begin)*u
          const theta=arc*(q-.5)-yaw, ax=sin(theta), az=-cos(theta)
          const spread=sin(u*PI)
          const w=stroke[4]*sqrt(spread)
          const inset=stroke[2]*(1-.27*q)+release*.46
          const r=range-inset
          const y=2.21-2.04*q+inset*(.061+.345*q)+stroke[3]*(1+release*4)*spread
          const e=intensity*spread*1.7
          light.point(ox+ax*(r-w),y+w,oz+az*(r-w),e,e*.48,e*.16)
          light.point(ox+ax*(r+w),y-w,oz+az*(r+w),e,e*.71,e*.23)
          if (i) light.row(2)
        }
      }
    }
    // Filings are ejected by the edge after it passes. A successful cut
    // throws a second bank of flecks from the bevel.
    for (let i=0; i<filing.length; i+=2-hitBoost) {
      const spark=filing[i], life=.138+spark.speed*.153
      const age=d-spark.onset
      if (age<0 || age>=life) continue
      const fade=1-age/life
      const u=warp(spark.u,skew)
      const theta=arc*(u-.5)-yaw, ax=sin(theta), az=-cos(theta)
      const inset=spark.r*spark.r*2.65
      const r=range-inset+spark.size*age*2
      const speed=(1.5+spark.speed*5)*age
      const lift=spark.rise*6.3-2.9
      const x=ox+ax*r-az*speed, z=oz+az*r+ax*speed
      const y=2.21-2.04*u+inset*(.061+.345*u)+lift*age-6*age*age
      const s=(.08+spark.speed*.23)*fade, h=(lift*.147-1.35*age)*s
      const w=(.009+.022*spark.size)*sqrt(fade)
      const e=fade*(2.1+spark.size*3.5)
      light.point(x+az*s,y-h,z-ax*s,0,0,0)
      light.point(x+ax*w,y+w,z+az*w,e,e*.46,e*.11)
      light.point(x-ax*w,y-w,z-az*w,e,e*.75,e*.29)
      light.point(x-az*s*.56,y+h*.56,z+ax*s*.56,0,0,0)
      light.row(2)
    }
    light.finish()
  }
}
