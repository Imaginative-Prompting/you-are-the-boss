// Reply All. The outbox opens like a pair of wings. Each envelope flies to
// one actual simulation target, even if the recipient rolls away.
const TAU = Math.PI * 2
const clamp = x => Math.max(0, Math.min(1, x))
function smooth(x) {
  x = clamp(x)
  return x*x*(3-2*x)
}

// Small folded paper meshes, all faces shaded in linear RGB. Contrasting
// seams keep a readable envelope silhouette against the sunset.
function stationery(T, kind) {
  const p = [], c = []
  function face(a, b, d, ac, bc=ac, dc=ac) {
    p.push(...a, ...b, ...d)
    c.push(...ac, ...bc, ...dc)
  }
  function plane(x, y, w, h, z, low, high=low) {
    const a = [x-w,y-h,z], b = [x+w,y-h,z], d = [x+w,y+h,z], e = [x-w,y+h,z]
    face(a,b,d,low,low,high)
    face(d,e,a,high,high,low)
  }
  const ink = [.056,.01,.021], copper = [.58,.16,.022], gold = [1.77,.66,.077]
  const shine = [3.04,1.77,.45], ivory = [1.77,1.39,.78]
  if (kind === 'receipt') {
    // A gold countersignature on an otherwise entirely ordinary memo.
    plane(0,0,.42,.51,0,copper,shine)
    plane(0,0,.38,.475,.006,gold,ivory)
    plane(-.12,.32,.185,.038,.01,ink)
    plane(-.06,.21,.24,.019,.01,copper)
    plane(0,-.048,.39,.17,.012,ink,[.18,.028,.07])
    plane(.12,-.33,.17,.018,.01,copper)
    plane(-.2,-.33,.077,.022,.01,ink)
    const a = [-.28,.025,.019], b = [-.10,-.29,.019], d = [.57,.34,.019]
    const e = [-.10,-.077,.019]
    face(a,b,e,gold,shine,ivory)
    face(e,b,d,ivory,gold,[4.8,3.6,.92])
  } else if (kind === 'memo') {
    plane(0,0,.34,.5,0,[.84,.43,.11],ivory)
    plane(-.1,.3,.17,.04,.003,copper)
    for (let i=0; i<3; i++) plane(0,.13-i*.14,.25,.022,.004,[.46,.21,.07])
  } else {
    const l = -.50, r = .50, t = .318, b = -.318
    plane(0,0,.517,.335,-.037,ink,gold)
    plane(0,0,.52,.338,0,gold,shine)
    for (const s of [-1,1]) {
      face([s*.517,-.335,-.037],[s*.52,-.338,0],[s*.52,.338,0],copper,gold,shine)
      face([s*.517,-.335,-.037],[s*.52,.338,0],[s*.517,.335,-.037],copper,shine,copper)
      face([-.517,s*.335,-.037],[.52,s*.338,0],[-.52,s*.338,0],gold,shine,copper)
      face([-.517,s*.335,-.037],[.517,s*.335,-.037],[.52,s*.338,0],gold,copper,shine)
    }
    plane(0,0,.501,.319,.002,ink)
    // The three folds overlap at slightly different heights.
    face([l,b+.028,.006],[l,t-.03,.006],[-.085,-.006,.011],gold,ivory,copper)
    face([r,b+.028,.006],[r,t-.03,.006],[.085,-.006,.011],shine,gold,copper)
    face([l+.016,b,.013],[r-.016,b,.013],[0,.062,.018],gold,ivory,copper)
    face([l,t,.021],[r,t,.021],[0,-.116,.039],ink)
    face([l+.016,t,.024],[r-.016,t,.024],[0,-.08,.044],ivory,shine,[1.34,.49,.036])
    // A winged lacquer seal, set in gold.
    for (const s of [-1,1]) for (let i=0; i<3; i++) {
      const w = .065-i*.014
      plane(s*(.055+w),.006-i*.026,w,.008,.049,ink)
    }
    for (let i=0; i<3; i++) {
      const w = [.105,.081,.034][i], z = .051+i*.005, h = w*1.08
      const col = [ink,copper,shine][i]
      face([-w,-.04,z],[0,h-.04,z],[w,-.04,z],col,i===1?gold:col,col)
      face([-w,-.04,z],[0,-h-.04,z+.001],[w,-.04,z],col)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return geo
}

const blend = T => ({
  transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide,
  forceSinglePass:true
})

// HDR points of light, round at rest, four-pointed when a seal breaks.
function flares(T) {
  return new T.ShaderMaterial({
    ...blend(T),
    vertexShader:`
      varying vec2 vPoint;
      varying vec3 vLight;
      void main(){
        vPoint=uv*2.-1.;
        vLight=instanceColor;
        vec4 p=modelViewMatrix*instanceMatrix[3];
        p.xy+=position.xy*instanceMatrix[0][0];
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader:`
      varying vec2 vPoint;
      varying vec3 vLight;
      void main(){
        float r=length(vPoint);
        float soft=max(0.,1.-r);
        vec2 p=abs(vPoint);
        float crossRay=pow(max(0.,1.-min(p.x*1.6,p.y)*16.),4.)*soft*soft;
        float core=soft*soft/(1.+42.*r*r);
        float flare=vLight.g*crossRay;
        vec3 rgb=vec3(2.,.67,.083)*core + vec3(5.,3.12,1.17)*(flare+vLight.g*core);
        gl_FragColor=vec4(rgb,vLight.r);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
}

// A camera-facing ribbon with a pair of finer revolving filaments. The head
// and tail advance along the same cubic as the physical envelope.
function wakes(T, group, capacity) {
  const n = 48, size = capacity*(n+1)*2
  const xyz = new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const tangent = new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const arc = new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry(), indices = []
  geo.setAttribute('position',xyz)
  geo.setAttribute('tangent3',tangent)
  geo.setAttribute('arc',arc)
  for (let i=0; i<capacity; i++) for (let j=0; j<n; j++) {
    const k = (i*(n+1)+j)*2
    indices.push(k,k+1,k+2,k+1,k+3,k+2)
  }
  geo.setIndex(indices)
  const mat = new T.ShaderMaterial({
    ...blend(T),
    vertexShader:`
      attribute vec3 tangent3;
      attribute vec3 arc;
      varying vec3 vArc;
      void main(){
        vec4 p = modelViewMatrix*vec4(position,1.);
        vec3 side = cross(mat3(modelViewMatrix)*tangent3, p.xyz);
        p.xyz += side * inversesqrt(max(.0001,dot(side,side))) * arc.x * (.08 + .265*arc.y);
        gl_Position = projectionMatrix*p;
        vArc = arc;
      }
    `,
    fragmentShader:`
      varying vec3 vArc;
      void main(){
        float d=abs(vArc.x);
        float core=1.-smoothstep(.02,.112,d);
        float filament=abs(d-(.27+.22*sin(vArc.z*27.)));
        float twin=1.-smoothstep(.0,.04,filament);
        float glow=pow(max(0.,1.-d),3.);
        vec3 light=vec3(3.7,2.4,.64)*core+vec3(1.27,.49,.064)*(twin+glow);
        gl_FragColor = vec4(light, vArc.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const mesh = new T.Mesh(geo,mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  group.add(mesh)
  const pos = new T.Vector3(), tan = new T.Vector3()
  let cursor, count
  return {
    begin(){cursor=0;count=0},
    draw(path, progress, trail) {
      const start = Math.max(0, progress-trail), end = Math.min(1,progress)
      if (start >= end) return
      for (let j=0; j<=n; j++) {
        const s = start+(end-start)*(j/n)
        const strength = smooth(1-(progress-s)/trail)
        const u = s*s*(1.73-.73*s)
        const point = path.getPoint(u, pos)
        const dir = path.getPoint(u+.001, tan).sub(point).normalize()
        for (let k=-1; k<=1; k+=2) {
          xyz.setXYZ(cursor,point.x,point.y,point.z)
          tangent.setXYZ(cursor,dir.x,dir.y,dir.z)
          arc.setXYZ(cursor,k,strength,s)
          cursor++
        }
      }
      count++
    },
    finish() {
      mesh.visible = count>0
      geo.setDrawRange(0,count*n*6)
      if (count) xyz.needsUpdate = tangent.needsUpdate = arc.needsUpdate = true
    }
  }
}

// Each entry is a socket behind one shoulder. The wings shed their outer
// envelopes first. Both volleys leave the sightline above the chair open.
const sockets = [
  [-1.06,2.84,.3,.29], [-1.86,2.06,.18,.10], [1.44,1.98,-.11,-.07],
  [1.06,2.84,.3,-.29], [-1.39,1.31,.21,-.17], [1.19,1.16,.37,.15]
]
const capacity = sockets.length
const seeds = Array.from({length:capacity*32}, (_,i) => {
  const r = (Math.sin(i*146.4+21.9)*1734.31)%1
  return (r+1)%1
})

export function make(T, group) {
  const batches = []
  function batch(geometry, material, n, order=0) {
    const obj = new T.InstancedMesh(geometry,material,n)
    // The renderer prewarms materials before this move is first called.
    obj.setColorAt(0,new T.Color(1,1,1))
    obj.instanceColor.setUsage(T.DynamicDrawUsage)
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.frustumCulled = false
    obj.renderOrder = order
    obj.count = 0
    group.add(obj)
    batches.push(obj)
    return obj
  }
  const paper = new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
  const letters = batch(stationery(T,'envelope'),paper,capacity)
  const scraps = batch(stationery(T,'memo'),paper,capacity*8)
  const receipt = new T.Mesh(stationery(T,'receipt'),paper)
  receipt.visible = false
  group.add(receipt)
  const lights = batch(new T.PlaneGeometry(1,1),flares(T),capacity*4,8)
  const sparks = batch(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
    ...blend(T),side:T.FrontSide
  }),capacity*40,6)
  const ripples = batch(new T.RingGeometry(.952,1,64).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({...blend(T)}),capacity,4)
  const streaks = wakes(T,group,capacity)
  const obj = new T.Object3D(), color = new T.Color()
  const point = new T.Vector3(), velocity = new T.Vector3(), up = new T.Vector3(0,1,0)
  const path = new T.CubicBezierCurve3()
  const anchors = sockets.map(() => ({
    locked:false, start:new T.Vector3(), climb:new T.Vector3(), dive:new T.Vector3()
  }))
  const world = new T.Matrix4(), inverse = new T.Matrix4()
  const contacts = []

  function stamp(batch,red=1,green=1,blue=1) {
    obj.updateMatrix()
    batch.setMatrixAt(batch.count,obj.matrix)
    batch.setColorAt(batch.count,color.setRGB(red,green,blue))
    batch.count++
  }
  function glow(x,y,z,d,opacity,flare=0) {
    obj.position.set(x,y,z)
    obj.rotation.set(0,0,0)
    obj.scale.setScalar(d)
    stamp(lights,opacity,flare,0)
  }
  function impact(x,z,r,age,num,limit,target,result,turn) {
    if (age>=limit) return
    const u = age/limit
    const hit = target && result === 'hit'
    const heat = hit ? 1.15 : result ? .55 : .85
    if (age<.27) {
      // A single frame of hot white core and a low rolling pressure wave.
      const flash = 1-smooth(age/.078)
      const ember = 1-smooth(age/.27)
      glow(x,.25,z,r*(1.35+2.2*smooth(age/.105)),ember*heat,flash)
      if (flash>.001) glow(x,.6,z,r*1.8,flash*heat,.83)
      obj.position.set(x,.035,z)
      obj.rotation.set(0,0,0)
      obj.scale.setScalar(r*(1-Math.pow(1-age/.27,4)))
      stamp(ripples,ember*heat*2.1,ember*heat*.92,ember*heat*.17)
    }
    // The torn memos tumble slowly. The faster flecks trace the blast cone.
    for(let i=0;i<32;i++) {
      const memo = i<8, q = seeds[num*32+i], q2 = seeds[num*32+(i+11)%32]
      const ageRatio = u/(memo ? .87+.13*q : .34+.44*q)
      if(ageRatio>=1) continue
      const a = i*2.4+num*1.38+q*.83+turn
      const dx = Math.sin(a), dz = Math.cos(a)
      const distance = r*(memo ? .46+q*.8 : .54+q*1.0)
      const reach = distance*(1-Math.pow(1-ageRatio,2))
      const apex = (memo ? .51 : 1.1)*(.39+q2*1.23)*(hit ? 1.24 : .88)
      const height = .1+4*apex*ageRatio*(1-ageRatio)
      obj.position.set(x+reach*dx,height,z+reach*dz)
      const fade = 1-smooth((ageRatio-.5)*2)
      if (memo) {
        obj.rotation.set(a+age*15,q*TAU+age*20,a+q2*age*8)
        obj.scale.setScalar((.17+q*.21)*fade)
        stamp(scraps)
      } else {
        velocity.set(dx*distance*(1-ageRatio),2*apex*(1-2*ageRatio),dz*distance*(1-ageRatio))
        obj.quaternion.setFromUnitVectors(up,velocity.normalize())
        obj.scale.set(.019*fade,(.086+.2*q)*(1-ageRatio),.019*fade)
        stamp(sparks,heat*4.8,heat*(1.38+q),.22+q*.42)
      }
    }
    // Return to sender. Parried envelopes tumble back and crumple.
    if (target && result==='block' && age<.36) {
      const k = age/.36
      obj.position.set(x*(1-.32*k),.42+5*k*(1-k),z*(1-.32*k))
      obj.rotation.set(1.28*TAU*k,1.45*k,.35+1.53*TAU*k)
      obj.scale.setScalar(.5*(1-k*k))
      stamp(letters,.87,.75,.51)
    }
  }

  function motes(progress,num) {
    for(let i=0;i<16;i++) {
      const q = seeds[num*32+i], e = (i+.6*q)/16
      const k = (progress-e)/.59
      if (k<=0 || k>=1) continue
      const a = 2.4*i+num
      const u = e*e*(1.73-.73*e)
      path.getPoint(u,obj.position)
      velocity.set(Math.cos(a),Math.sin(a),q-.5)
      obj.position.addScaledVector(velocity,.025+k*(.26+.41*q))
      obj.position.y-=.18*k*k
      obj.quaternion.setFromUnitVectors(up,velocity.normalize())
      const w = (.011+.013*q)*(1-k*k)
      obj.scale.set(w,w*(1.65+q),w)
      stamp(sparks,3.1,1.04+q,.13+q*.38)
    }
  }

  function missile(f, zone, num, struck) {
    const t = struck ? Math.max(zone.at,f.t) : f.t
    const [x,y,z,roll] = sockets[num]
    const lock = zone.hit.lock ?? .17
    const launch = zone.at-lock
    const progress = (t-launch)/lock
    const side = Math.sign(x)
    const open = smooth((t-(num%3)*.024-.012*(num>=3))/.18)
    const pulse = smooth(1-Math.abs(t-launch)/.102)
    const wind = Math.sin(Math.min(launch,t)*11+num)
    const sx = side*.48 + (x-side*.48)*open
    const pull = progress<0 ? pulse : 1
    const sy = 1.9 + (y-1.9)*open + .048*wind - .1*pull
    const sz = .48+(z-.48)*open+.19*pull
    const anchor = anchors[num]
    if (!anchor.locked) {
      const h = Math.min(.58,Math.hypot(zone.x,zone.z)*.065)
      path.v0.set(sx,sy,sz)
      path.v1.set(sx+side*(1.30+.31*(num%3)),sy+1.2+h,-.82)
      path.v2.set(zone.x+side*(num%3===0 ? .85 : 1.49),3.12+h,zone.z*.93-.14)
      // The right-hand missiles clear the employee's silhouette on the
      // shoulder camera. At distance, the first vaults over, the next banks low.
      const far = smooth((Math.hypot(f.enemyX,f.enemyZ)-4.25)/1.65)
      if (num===2) {
        path.v1.set(sx+2.23-2.25*far,sy+h+.7+1.67*far,-.85+.67*far)
        path.v2.set(zone.x+1.04,3.42+h-.12*far,zone.z*.93-.45+.46*far)
      } else if (num===5) {
        path.v1.set(sx+1.92+.35*far,sy+h+.74,-.78)
        path.v2.set(zone.x+1.55+1.34*far,2.78+h-.78*far,zone.z*.93-.14*far)
      }
      if (progress>=0) {
        anchor.locked = true
        anchor.yaw = f.boss.yaw
        anchor.start.copy(path.v0).applyMatrix4(world)
        anchor.climb.copy(path.v1).applyMatrix4(world)
        anchor.dive.copy(path.v2).applyMatrix4(world)
      }
    } else {
      // The chair can already be turning to launch the next pulse.
      path.v0.copy(anchor.start).applyMatrix4(inverse)
      path.v1.copy(anchor.climb).applyMatrix4(inverse)
      path.v2.copy(anchor.dive).applyMatrix4(inverse)
    }
    path.v3.set(zone.x,.075,zone.z)

    if (progress<1 && open>0) {
      const k = clamp(progress), fly = k*k*(1.73-.73*k)
      path.getPoint(fly,point)
      obj.position.copy(point)
      const bank = smooth(k*3), dive = smooth((k-.55)/.45)
      obj.rotation.set(-.22-1.06*bank+1.41*dive,(.26-side*.13)*(1-bank)+side*(.29*bank-.52*dive),
        roll*open+side*(.54*(1-open)+.07*wind+fly*2.92))
      obj.scale.setScalar(open*(.72+.10*pulse+.14*bank)*(1-.45*smooth((k-.77)/.23)))
      const hot = .89+1.1*pulse+.31*bank
      stamp(letters,hot,hot,hot)
      glow(point.x,point.y+.01,point.z-.07,open*(1.81+1.22*pulse),.47+bank*.37+pulse*.4,.27*pulse)
      if (pulse>.001) glow(point.x+.3*side,point.y+.18,point.z+.15,1.35,pulse,.72)
    }
    const trail = .79
    if (progress>0 && progress<1+trail) {
      streaks.draw(path,progress,trail)
      motes(progress,num)
    }
    if (struck) impact(zone.x,zone.z,zone.radius,t-zone.at,num,
      Math.min(.51,f.move.duration-zone.at),num===contacts[zone.index],
      f.results?.[zone.index],anchor.yaw-f.boss.yaw)
  }
  return function update(f) {
    if (f.start) {
      contacts.length=0
      for (const a of anchors) a.locked=false
    }
    world.makeRotationY(f.boss.yaw).setPosition(f.boss.x,0,f.boss.z)
    inverse.copy(world).invert()
    // Resolve which of the three packets delivered the hit exactly once.
    // A rolling or recoiling player can move to a different zone by next frame.
    for (const zone of f.strikes) {
      if (contacts[zone.index]!=null) continue
      let best=Infinity
      for (let i=0; i<f.strikes.length; i++) {
        const spot = f.strikes[i]
        if (spot.index!==zone.index) continue
        const d = (spot.x-f.enemyX)**2 + (spot.z-f.enemyZ)**2
        if (d<best) {best=d;contacts[zone.index]=i}
      }
    }
    for (const batch of batches) batch.count = 0
    streaks.begin()
    let n=0
    for (const spot of f.strikes) if (n<capacity) missile(f,spot,n++,true)
    if (f.state.mode!=='victory') {
      for (const spot of f.zones) if (n<capacity) missile(f,spot,n++,false)
    }
    streaks.finish()
    // Both salvos landed. A signed read receipt peels away from the recipient.
    const second = f.move.hits[1]
    const age = second ? f.t-second.at : -1
    receipt.visible = f.results?.[0]==='hit' && f.results[1]==='hit' && age>=0 && age<.49
    if (receipt.visible) {
      const k = age/.49
      const size = .66*smooth(k*5)*(1-smooth((k-.69)/.31))
      const drift = .61+.42*k
      receipt.position.set(f.enemyX+drift,1.58+.92*(1-(1-k)**3),f.enemyZ-.37)
      receipt.rotation.set(-.16,.43,-.46+.65*smooth(k*2))
      receipt.scale.setScalar(size)
      glow(receipt.position.x+.41*size,receipt.position.y+.4*size,
        receipt.position.z,1.61*size,1-smooth((k-.28)/.41),.85)
    }
    for (const batch of batches) {
      batch.visible = batch.count>0
      if (batch.visible) batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
    }
  }
}
