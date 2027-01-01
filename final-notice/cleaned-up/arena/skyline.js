import * as THREE from 'three'
import { SUN } from './sky.js'
import { ANGLES } from './desks.js'

// One batch of towers, back to front. Elevations and window grids are in metres.
const facadeVert = /*glsl*/`
  attribute vec4 trim;
  varying vec4 vTrim;
  varying vec3 vPos, vNormal;
  varying vec2 vGrid;
  void main() {
    vPos = position;
    vGrid = uv;
    vTrim = trim;
    vNormal = normal;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  }
`
const facadeFrag = /*glsl*/`
  uniform float phase, surge, vacancy;
  uniform vec3 sun;
  varying vec4 vTrim;
  varying vec3 vPos, vNormal;
  varying vec2 vGrid;
  float dice(vec2 p) {
    vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
    a += dot(a, a.yzx + 33.33);
    return fract((a.x+a.y)*a.z);
  }
  void main() {
    vec3 s = sun;
    vec3 d = normalize(vPos-cameraPosition);
    float a = .5 + .5*dot(d,s);
    vec3 n = normalize(vNormal);
    float light = max(dot(n,s),0.);
    vec3 r = reflect(d,n);
    float spec = max(dot(r, s),0.);
    float glaze = pow(max(0.,1. - abs(dot(d,n))), 4.);
    float distanceXZ = length(vPos.xz);
    float wave = 1.-smoothstep(0.,98.,abs(distanceXZ+vPos.y*.7-surge));
    // The desk monitors collapse at 1.76 s. The office blocks directly behind
    // that desk lose power from the top down, then stay dark for the run.
    float district = floor(vTrim.y);
    float variation = floor(fract(vTrim.y)*256.)/256.;
    float lag = .08+.16*variation+.16*smoothstep(80.,440.,distanceXZ)
                +.46*(1.-smoothstep(-6.,22.,vPos.y));
    float off = vacancy-district-lag;
    float occupied = 1.-smoothstep(-.045,.045,off);
    float current = 1.-smoothstep(0.,.09,abs(off+.04));
    vec3 dawn = mix(vec3(.78,.34,.34),vec3(1.55,.72,.32),a*a);
    vec3 ink = mix(vec3(.019,.026,.061),vec3(.067,.032,.064),variation);
    vec3 col = ink + light*light*vec3(.18,.075,.032) + glaze*dawn*.19;
    col += vec3(.065,.066,.11)*(1.-smoothstep(.03,.47,r.y));
    vec3 glint = vec3(1.,.54,.24)*(.42*pow(spec,16.) + 1.65*pow(spec,220.));
    float edge = min(vGrid.x,vTrim.z-vGrid.x);
    float roof = vTrim.w-vGrid.y;
    vec2 aa = max(fwidth(vGrid),vec2(.0001));
    if(vTrim.x == 0.) {
      // Curtain wall panels. Filter the mullions before they become sub-pixel.
      vec2 g = vGrid * vec2(1.4,.77);
      vec2 f = abs(fract(g)-.5);
      vec2 pane = 1. - smoothstep(vec2(.42,.32)-aa*.32,vec2(.48,.40)+aa*.32,f);
      float win = mix(pane.x*pane.y,.67,smoothstep(.45,1.25,max(aa.x,aa.y)));
      vec2 address = floor(g);
      float office = dice(address+variation*345.);
      float floorId = dice(vec2(address.y,variation));
      float paneId = dice(vec2(address.x,variation));
      float row = fract(g.y);
      float lit = step(.943-.2*floorId,office)*occupied;
      float slats = .45+.55*smoothstep(.21,.46,row);
      col += win*(glint + vec3(.042,.034,.036)*(office+paneId));
      col *= .6+.34*win+.1*floorId;
      col += win*lit*mix(vec3(.46,.48,.67),vec3(1.,.53,.21),floorId)*(.22+.6*floorId)*slats;
      col += win*vec3(.68,.35,.09)*office*(wave*occupied + .32*current);
      float fin = abs(fract(g.x*.25)-.5);
      float spine = 1.-smoothstep(.12,.19+aa.x,edge);
      float ridge = 1.-smoothstep(.008,.029+aa.x*.17,fin);
      col = mix(col,ink+glint*.47+vec3(.19,.095,.045)*light, max(spine,ridge));
      col += vec3(.19,.104,.048)*ridge*(.1+light+.55*spec);
      col *= .78+.22*smoothstep(.15,2.7,roof);
      // Thin triple light rules under the parapet.
      float band = min(abs(roof-.34),min(abs(roof-.68),abs(roof-1.02)));
      float strip = 1.-smoothstep(.04,.085+aa.y*.5,band);
      col += strip*vec3(.94,.45,.15)*(.15+.39*fract(variation*3.))*clamp(.27/aa.y,.15,1.)*occupied;
    } else if (vTrim.x > 2.5) {
      // Photovoltaic glass on the inclined crowns.
      vec2 panel = abs(fract(vGrid * vec2(.83,.45))-.5);
      vec2 ray = smoothstep(.43-aa*.25,.49+aa*.25,panel);
      col = ink + vec3(.048,.061,.12) + glint;
      col += max(ray.x,ray.y) * vec3(.099,.067,.04);
    } else {
      col = ink + glint + vec3(.42,.24,.105)*light*light;
      if(vTrim.x > 1.5) col += vec3(.48,.24,.075)*occupied;
    }
    col *= .68+.32*occupied;
    float high = smoothstep(-12.,18.,vPos.y);
    float fog = 1. - exp(-.00285*distanceXZ);
    fog = mix(fog,1.,.37*(1.-high));
    dawn += vec3(1.,.62,.36)*.38*pow(a,20.);
    col = mix(col,dawn,fog*fog*.86);
    col = mix(col,col*vec3(.64,.7,.96)+vec3(.022,.012,.049),phase);
    // Let the actual sunset pigment show through distant tiers and clouded bases.
    float alpha = smoothstep(-13.,2.,vPos.y)*(1.-.84*smoothstep(98.,515.,distanceXZ));
    gl_FragColor = vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export default function build({ scene }) {
  const pos=[], uv=[], trim=[], ids=[], beacons=[]
  const TAU = Math.PI*2
  const stations=ANGLES.map(degrees=>{
    // The terminal close-up looks past one shoulder, a little to the side
    // of the radial axis. Assign each tower to the closest of those views.
    const a=degrees*TAU/360
    const aim=a+Math.atan2(.087-Math.sign(Math.sin(a))*.29,3.05)*.84
    return [Math.sin(aim),Math.cos(aim)]
  })
  let seed = 7152
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0
    return seed / 4294967296
  }
  function tower(angle, distance, width, height, family, lod) {
    const x = Math.sin(angle)*distance, z = -Math.cos(angle)*distance
    const yaw = (random()-.5)*.7 + (family>=6 ? angle : 0)
    let nearest = 0, best = -Infinity
    for(let i=0;i<stations.length;i++) {
      const [sx,sz]=stations[i], similarity=sx*x+sz*z
      if(similarity>best) {nearest=i;best=similarity}
    }
    const c=Math.cos(yaw), s=Math.sin(yaw)
    // Centre the seed in a quantized interval so perspective interpolation
    // never makes a window twinkle or changes its floor occupancy.
    const variation=nearest+(Math.floor(random()*256)+.5)/256
    function prism(y,top,w,d,{type=0,taper=1,lean=0,dx=0,dz=0,sides=4,cut=0}={}) {
      let outline = [[1,1],[-1,1],[-1,-1],[1,-1]]
      if (cut) {
        const k=1-cut
        outline=[[1,k],[k,1],[-k,1],[-1,k],[-1,-k],[-k,-1],[k,-1],[1,-k]]
      }
      if(sides>4) outline = Array.from({length:sides},(_,i)=>[Math.cos(i*TAU/sides),Math.sin(i*TAU/sides)])
      const vertices = outline.map(([px,pz])=>{
        function corner(t,h) {
          const xx = dx + px*w*t*.5, zz=dz+pz*d*t*.5
          return [x+c*xx-s*zz,h,z+s*xx+c*zz]
        }
        return [corner(1,y),corner(taper,top+lean*px)]
      })
      for(let i=0;i<vertices.length;i++) {
        const [A,B]=vertices[i], [D,C]=vertices[(i+1)%vertices.length]
        const base=pos.length/3
        const length=Math.hypot(A[0]-D[0],A[2]-D[2])
        pos.push(...A,...B,...C,...D)
        uv.push(0,0, 0,B[1]-y, length,C[1]-y, length,0)
        for (const p of [B,B,C,C]) trim.push(type,variation,length,p[1]-y)
        ids.push(base,base+1,base+2, base,base+2,base+3)
      }
      // Do not share normals or the office grid with the roof.
      const start=pos.length/3
      for (const [,p] of vertices) {
        pos.push(...p)
        uv.push(p[0]*c+p[2]*s,p[2]*c-p[0]*s)
        trim.push(lean?3:1,variation,0,0)
      }
      for(let i=2;i<vertices.length;i++) ids.push(start,start+i,start+i-1)
    }
    function spire(dx,dz,h,base=height) {
      prism(base-.25,base+h*.35,.84,.84,{type:1,dx,dz,taper:.5})
      prism(base+h*.27,base+h,.28,.28,{type:1,dx,dz,taper:.55})
      beacons.push(x+c*dx-s*dz,base+h,z+s*dx+c*dz)
    }
    const w=width, d=w*(.64+random()*.3), H=height
    if (family===0) { // Stepped radio exchange
      prism(-16,H-w*.6,w,d,{cut:.2})
      prism(H-w*.63,H-w*.25,w*.72,d*.72)
      prism(H-w*.28,H,w*.48,d*.48,{cut:.4,taper:.45,type:1})
      spire(0,0,w*.75)
      if(!lod) for (let i=-1;i<=1;i+=2) for(let j=-1;j<=1;j+=2) {
        prism(-15,H-w*.5,.65,.65,{type:1,dx:i*w*.44,dz:j*d*.44})
      }
    } else if(family===1) { // Split sail
      for (let i=-1;i<=1;i+=2) prism(-16,H-(i>0?.14*w:0),w*.45,d,{dx:i*w*.26,lean:i*w*.22})
      prism(-15,H-w*.36,w*.55,d*.81,{type:1})
    } else if(family===2) { // Circular revolving restaurant
      const sides=lod?10:18
      prism(-15,H-2,w*.78,w*.78,{sides})
      prism(H-3,H-1.2,w*.8,w*.8,{sides,type:1,taper:1.28})
      prism(H-1.3,H+2,w,w,{sides})
      prism(H+2,H+2.5,w,w,{sides,type:2,taper:.92})
    } else if(family===3) { // Setback crown
      prism(-15,H-4,w,d,{cut:lod?0:.15})
      prism(H-4,H,w*.83,d*.83,{taper:.84})
      prism(H,H+.7,w*.65,d*.65,{type:1})
      if(random()<.64) {
        spire(-w*.23,0,w*.38)
        spire(w*.23,0,w*.38)
      }
    } else if(family===6) { // Vertical flutes up the old exchange.
      prism(-16,H-7,w,d,{cut:.22})
      prism(H-7,H-3,w*.74,d*.74,{cut:.16})
      prism(H-3,H,w*.48,d*.48,{cut:.2,taper:.69,type:1})
      for (let i=-1;i<=1;i+=2) {
        prism(-16,H-12,w*.29,d*.73,{dx:i*w*.48,cut:.24})
        for (let j=0;j<3;j++) {
          const dx=i*w*(.13+.108*j)
          prism(-15,H-2.7-j*2,.76,d*1.08,{type:1,dx,taper:.96})
          prism(H-13,H-3.5-j*2,.19,d*1.10,{type:2,dx})
        }
      }
      prism(H-.9,H-.55,w*.42,d*.42,{type:2,cut:.15})
      spire(0,0,w*.63)
    } else if(family===7) { // The three departmental skybridges
      for (let i=-1;i<=1;i+=2) {
        const dx=i*w*.37
        prism(-16,H,w*.33,d*.61,{dx,cut:.18})
        prism(H,H+2,w*.21,d*.42,{dx,type:1,taper:.87})
        spire(dx,0,w*.3,H+2)
        for(let j=0;j<2;j++) {
          prism(-16,H,w*.028,d*.72,{dx:dx+i*(.045+.061*j)*w,type:1})
        }
      }
      for(let i=0;i<3;i++) {
        const y=H-5-i*9.3
        prism(y,y+1.6,w*.68,d*.29)
        prism(y-.18,y,w*.68,d*.29,{type:2})
      }
    } else if(family===8) { // Cascading terraces
      for(let i=0;i<4;i++) {
        const dx=(i-1.5)*w*.24, dz=d*.085*i, y=H-3.8*i
        prism(-15,y,w*.24,d*.75,{dx,dz})
        prism(y,y+.9,w*.225,d*.7,{dx,dz,type:1})
        prism(-15,y+.76,.36,d*.76,{dx:dx-w*.105,dz,type:1})
      }
      spire(-w*.38,0,w*.42,H+.8)
    } else {
      prism(-15,H,w,d,{lean:family===5?w*.26:0})
      if(family!==5 && random()<.7) prism(H,H+w*.14,w*.48,d*.66,{dx:w*.15,type:1})
    }
  }
  // Near silhouettes are composed around the curtain wall bays. Leave a
  // corridor behind the lift and a clearing between the spires for sundown.
  // Azimuth from -Z (deg), distance, width, peak height, silhouette.
  const buildings = [
    [  9,132, 9, 3,4],[ 18,124,14,20,6],[ 31,104,10, 7,1],
    [ 43,110,14,23,2],[ 55, 97,10, 4,3],[ 68,136,16,17,8],
    [ 80,102,12, 7,5],[ 95,126,13,25,0],[112,107,12, 8,4],
    [126, 86,10,19,1],[139,125,14,10,4],[154,113,14,19,7],
    [168, 98, 9, 4,4],[191,112,10, 8,0],[202, 97,11,18,8],
    [218,122,15,10,3],[230,108,12,23,5],[244, 93, 9, 4,3],
    [260,122,15,26,6],[278,111,14,17,1],[289,136,13, 2,4],
    [301,115,12, 9,3],[317,103,12,18,8],[329,136, 9, 2,3],
  ].map(([a,r,w,h,f])=>[a*TAU/360,r,w,h,f,0])
  for(const [count,rMin,rMax,wMin,wMax,peak,lod] of [
    [95,300,515,12,28,42,2],[48,171,278,9,19,28,1]
  ]) {
    for(let i=0;i<count;i++) {
      const angle=(i+random()*.72)*TAU/count
      const dist=rMin+(rMax-rMin)*random()
      let h=1+Math.pow(random(),1.65)*peak
      const bySun=Math.cos(angle+.363)>.968
      const byLift=Math.cos(angle)>.98
      if (bySun || byLift) h=Math.min(h,dist*.022)
      const family=lod===2 || bySun || byLift ? 3+Math.floor(random()*3):Math.floor(random()*6)
      buildings.push([angle,dist,wMin+random()*(wMax-wMin),h,family,lod])
    }
  }
  buildings.sort((a,b)=>b[1]-a[1]).forEach(b=>tower(...b))
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.setAttribute('trim',new THREE.Float32BufferAttribute(trim,4))
  geometry.setIndex(ids)
  geometry.computeVertexNormals()
  const uniforms={clockCity:{value:0}, phase:{value:0},vacancy:{value:0},surge:{value:-128},sun:{value:SUN}}
  const material=new THREE.ShaderMaterial({
    uniforms,vertexShader:facadeVert,fragmentShader:facadeFrag,
    transparent:true,depthWrite:true
  })
  const city=new THREE.Mesh(geometry,material)
  city.name='Halcyon · Financial District'
  city.renderOrder=-500
  const pointGeom=new THREE.BufferGeometry()
  pointGeom.setAttribute('position',new THREE.Float32BufferAttribute(beacons,3))
  const lightMaterial=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float clockCity;
      varying float alpha;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(1550./max(-p.z,1.),2.,12.);
        alpha=.08+.84*pow(.5+.5*cos(clockCity*3.6+position.x),12.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord*2.-1.);
        gl_FragColor=vec4(1.,.22,.11,alpha*pow(max(1.-r,0.),3.));
      }`
  })
  const lights=new THREE.Points(pointGeom,lightMaterial)
  lights.name='Mast beacons'
  lights.renderOrder=-499
  scene.add(city,lights)
  return {
    update(state,dt) {
      uniforms.clockCity.value+=dt
      const changed=state.phase===2
      uniforms.phase.value=THREE.MathUtils.damp(uniforms.phase.value,changed?1:0,4,dt)
      uniforms.surge.value=changed?Math.min(700,uniforms.surge.value+455*dt):-128
      const wipe=state.mode==='victory'?THREE.MathUtils.smoothstep(state.modeTime,1.63,2.02):0
      uniforms.vacancy.value=state.mode==='win'?stations.length:(state.index||0)+wipe
    },
    dispose() {
      scene.remove(city,lights)
      for(const obj of [geometry,material,pointGeom,lightMaterial]) obj.dispose()
    }
  }
}
