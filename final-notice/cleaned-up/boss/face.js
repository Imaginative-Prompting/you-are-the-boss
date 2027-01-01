// Sterling Voss • portrait sculpture
// Design coordinates in millimetres, from the portrait camera's point of view.
// A single contiguous face surface runs from the chin up through the temples.
// The duplicate rows at the mouth are the inner walls of the lips.
import * as THREE from 'three'

const {PI,sin,cos,abs,sqrt,exp,pow,max,min}=Math
const rgb = c => new THREE.Color(c)
const clamp = n => min(max(n,0),1)
const mix = (x,y,k) => x+(y-x)*k
const bell = n => exp(-n*n)
const smooth = (a,b,x) => { const l=clamp((x-a)/(b-a)); return l*l*(3-2*l) }
const position = (a,x,y,z) => a.push(-x*.001,y*.001,-z*.001)

// Parametric patch builder. Each finish is one indexed mesh. The face and
// its inset features share relative morph targets for jaw and cheek motion.
function surface(morph=0) {
  const pos=[],colors=[],indices=[],uv=[]
  const poses=Array.from({length:morph},()=>[])
  function patch(nx,ny,fn,reverse=false,omit=null) {
    const start=pos.length/3
    for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      const [x,y,z,c,open,grim,st,seal,round] = fn(i/nx,j/ny,i,j)
      position(pos,x,y,z)
      colors.push(c.r,c.g,c.b)
      uv.push(...(st||[i/nx,j/ny]))
      if(morph>=2) {
        position(poses[0],...(open||[0,0,0]))
        position(poses[1],...(grim||[0,0,0]))
      }
      if(morph>=4) {
        position(poses[2],...(seal||[0,0,0]))
        position(poses[3],...(round||[0,0,0]))
      }
      if(i && j && !omit?.(i,j)) {
        const d=start+j*(nx+1)+i, a=d-nx-2,b=a+1,g=d-1
        if(reverse) indices.push(a,g,b,b,g,d)
        else indices.push(a,b,g,b,d,g)
      }
    }
  }
  function mount(parent, name, material) {
    const geo=new THREE.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
    geo.computeVertexNormals()
    if(morph) {
      geo.morphTargetsRelative=true
      geo.morphAttributes.position=poses.map(a=>new THREE.Float32BufferAttribute(a,3))
    }
    const mesh=new THREE.Mesh(geo,material)
    mesh.name=name
    parent.add(mesh)
    return mesh
  }
  return {patch,mount}
}

// Y, X radius, front, rear, nasal bridge rise, bridge width, alar rise.
// Close control rows preserve the planes of the lips, nostrils and cheek.
const profile=[
  [-36,  0, 80, 80],
  [-34, 24, 96, 59],
  [-28, 42,104, 38],
  [-21, 52,106, 20],
  [-12, 65,105, -4],
  [ -7, 72,102,-14],
  [ -3, 76,100,-23],
  [  1, 77,101,-29],
  [  5, 77,106,-35],
  [  8, 77,108,-39],
  [ 10, 77,106,-42],
  [11.5,77,102,-44],
  [12.5,77,102,-45.3],
  [ 14, 77,108,-47],
  [ 16, 77,110,-49],
  [ 19, 77,108,-53],
  [ 22, 77,106,-56],
  [ 30, 77,104,-63],
  [ 38, 78,103,-72, 2, 7, 3],
  [ 42, 79,102,-76, 5, 6, 6],
  [ 44, 80,102,-79,13, 6, 9],
  [ 46, 81,101,-81,22, 8,12],
  [ 50, 82,101,-84,30,10,16],
  [ 55, 84,100,-87,34,12,16],
  [ 60, 85, 99,-91,34,13,11],
  [ 66, 86, 97,-95,29,12, 5],
  [ 72, 87, 95,-98,26,12, 1],
  [ 80, 87, 93,-101,23,12],
  [ 90, 86, 93,-104,20,12],
  [100, 86, 94,-106,15,14],
  [110, 87, 99,-107,11,15],
  [118, 88,102,-108, 5,16],
  [124, 88,102,-108, 2,18],
  [133, 88,100,-108],
  [146, 87, 98,-107],
  [162, 85, 95,-103],
  [180, 81, 88, -95],
  [201, 70, 75, -83],
  [220, 44, 48, -58],
  [232,  1, -3,  -5]
]
// The colour wash is painted in portrait space. Baked grain and small pigment
// variations follow the actual skin, including during jaw motion.
function complexion() {
  const size=384,pixels=new Uint8Array(size*size*4)
  let seed=8672
  function grain() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const scatter=Array.from({length:64*64},()=>grain())
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=(i/size-.5)*240,y=j/size*280-40,l=abs(x)
    const cheek=bell((l-48)/19)*bell((y-60)/17)
    const pore=grain()
    const fleck=pow(pore,17)*cheek
    const wash=scatter[(i>>3)+(j>>3)*64]
    const grainValue=.98+.09*(pore-.5)-.16*fleck+(wash-.5)*.034
    const arc=y-135+3*bell(x/26)+.7*sin(x*.26)
    const worry=(bell(arc/.8)+bell((arc-9)/.75))*bell(x/38)
    const fold=l-(44-y*.49)
    const smile=bell((y-34)/19)*(bell(fold/.84)+.33*bell((fold-4)/1.3))
    const jaw=smooth(10,-16,y)*smooth(40,15,l)
    const pigment=grainValue-.16*worry-.23*smile-.13*jaw*pore
    const ix=(j*size+i)*4
    pixels[ix]=clamp(pigment+.014)*255
    pixels[ix+1]=clamp(pigment-.062*cheek-.07*fleck)*255
    pixels[ix+2]=clamp(pigment-.034*cheek-.06*fleck)*255
    pixels[ix+3]=255
  }
  const map=new THREE.DataTexture(pixels,size,size)
  map.generateMipmaps=true
  map.minFilter=THREE.LinearMipMapLinearFilter
  map.magFilter=THREE.LinearFilter
  map.needsUpdate=true
  return map
}

function sculpture(skin) {
  const angles=[]
  for(let side=-1;side<=1;side+=2) {
    const half=[]
    for(let i=0;i<25;i++) half.push(i*.032)
    for(let i=0;i<=19;i++) half.push(mix(.8,PI,i/19))
    if(side<0) angles.push(...half.slice(1).reverse().map(a=>-a))
    else angles.push(...half)
  }
  const mid=(angles.length-1)/2, width=17
  function skinPoint(i,j) {
    const [h,radius,front,rear,nose=0,nw=12,ala=0]=profile[j]
    const w=h>20 && h<80?77+10*smooth(21,75,h):radius
    const a=angles[i],f=cos(a),x=w*sin(a), l=abs(x)
    const mask=smooth(.24,.72,f)
    const lip=mask*smooth(37,12,l)
    const mouth=mask*smooth(39,9,l)
    const plane=mix(front,102+bell((h-27)/10)*1.5,(1-lip)*smooth(-18,0,h)*smooth(42,21,h))
    const c=f*(1+.24*sin(a)**2)
    const slope=smooth(28,68,l)*smooth(-6,24,h)*smooth(86,65,h)
    const cheekPlane=mix(plane,105.5-.0009*(h-2)**2,slope)
    const cheekBack=mix(rear,-32-1.23*h+.0051*h*h,slope)
    const z0=(cheekPlane+cheekBack)*.5+(cheekPlane-cheekBack)*.5*c
    const corner=mask*bell((l-32)/17)*bell((h-13)/22)
    const smile=corner*(6+x*.094)
    const gap=mouth*(j<=11? -1.9:1.9)*bell((h-12)/12)
    const philtrum=mask*bell((h-26)/9)*(bell((l-6)/3)-bell(l/4))
    const cheek=mask*bell((h-63)/19)*bell((l-48)/18)
    const fold=mask*bell((l-(44-h*.47))/3.8)*bell((h-31)/23)
    const hollow=mask*bell((l-55)/12)*bell((h-24)/17)
    const brow=mask*bell((h-116)/10)*bell((l-38)/22)
    const nasal=mask*(nose*bell(x/nw)+ala*bell((l-16)/6.5))
    const y=h+smile+gap+(j>=13?1:0)*philtrum
    const z=z0+nasal+philtrum*2+cheek*7+brow*6-fold*3-hollow*4
        -corner*5 - mask*bell((h+18)/8)*bell(x/4)*1.5
        -bell((l-34)/4)*bell((h-12)/9)*2*mask
    const color=rgb(0xc9805d)
    color.lerp(rgb(0x8b4543),smooth(.52,-.2,f)*.64)
    color.lerp(rgb(0xab4d43),clamp(cheek*.52+fold*.65+hollow*.57+nasal*.009))
    color.lerp(rgb(0x693d3b),mask*bell((h-90)/24)*.78)
    color.lerp(rgb(0xeab489),mask*bell((h-132)/17)*.5+cheek*.32)
    color.lerp(rgb(0x683633),clamp(mask*bell((h-44)/5)*bell(x/22)+corner*.52))
    color.lerp(rgb(0x753d36),mask*bell((h+2)/4)*bell(x/19)*.73)
    color.lerp(rgb(0x622e31),smooth(-20,-36,h)*.84)
    if(j>=8&&j<=15) {
      const red=[0xc56154,0xc65c56,0x9d433e,0x310f1c,0x310f1c,0x7e2c30,0x8c3532,0xbc5249][j-8]
      color.lerp(rgb(red),smooth(39,27,l)*mask)
    }
    // The mandible drops and retracts. The smile fades on receiving damage.
    const hinge=mix(.78*max(0,z)/104,smooth(.05,.94,f)*.78,smooth(-31,-6,h))
    const open=j<=11?mix(hinge,mouth,smooth(-11,11.5,h)):-mouth*smooth(31,12,h)*.11
    const grim=corner*(9+x*.11)
    const seal=-(gap+mouth*(j<=11?-.34:.34)*bell((h-12)/10))
    const round=mask*smooth(55,22,l)*bell((h-12)/14)
    return [x,y,z,color,[-x*.06*open,-16*open,-6*open],[0,-grim,corner*2.5],
      [.5+x/240,(h+40)/280],[0,seal,0],[-x*.38*round,0,5*round]]
  }
  skin.patch(angles.length-1,profile.length-1,(u,v,i,j)=>skinPoint(i,j),false,
    (i,j)=>j===12 && i>mid-width && i<=mid+width)
  // Each mouth row is cut from the inside edge of the lip surface so nothing
  // can protrude past the lips, even when the jaw drops or cheeks lift.
  const lining=[
    [0,0,0x310f1c],[.10,.06,0x582525],[.18,.09,0xb7957c],
    [.33,.13,0xf4e0c9],[.72,.26,0xfff1df],[.76,.28,0x371a22],
    [.81,.42,0x180714],[.88,.74,0x46202a],[1,1,0x310f1c]
  ]
  skin.patch(2*width,lining.length-1,(u,v,i,j)=>{
    const a=skinPoint(mid+i-width,12),b=skinPoint(mid+i-width,11)
    const l=abs(a[0]),edge=smooth(37,20,l)
    const [t,opened,c]=lining[j]
    const notch=pow(abs(cos(PI*a[0]/9)),10)*edge
    const n=j===4||j===5?notch*.075:0
    const p=[0,1,2].map(k=>mix(a[k],b[k],t-n))
    const jaw=[0,1,2].map(k=>mix(a[k]+a[4][k],b[k]+b[4][k],opened-n*.4)-p[k])
    const grim=[0,1,2].map(k=>mix(a[5][k],b[5][k],t-n))
    p[2]-=edge*sin(t*PI)*.9
    const color=rgb(0x310f1c).lerp(rgb(c).multiplyScalar(1-notch*.18),smooth(30,11,l))
    color.lerp(a[3],smooth(32,37,l))
    const seal=[0,1,2].map(k=>mix(a[7][k],b[7][k],t-n))
    const round=[0,1,2].map(k=>mix(a[8][k],b[8][k],t-n))
    return [...p,color,jaw,grim,[.5+p[0]/240,.19],seal,round]
  },true)
  for(const d of [-1,1]) {
    // Cavities under the nose.
    skin.patch(12,3,(u,v)=>{
      const a=2*PI*u
      return [d*12+v*cos(a)*5,46+sin(a)*v*2.1,116.5+v*(2*sin(a)-2*d*cos(a)),
        rgb(0x321921).lerp(rgb(0x844036),v*v)]
    })
    // Sculpted concha and continuous raised helix.
    const folds=[[.01,-1,0x7c3c39],[.37,1,0x9c493f],[.58,4,0xd17d5d],
      [.69,2,0xae5646],[.83,6,0xda9169],[.94,4,0xc8805c],[1,.5,0xb05d47],
      [.93,-4,0x873935],[.04,-5,0x6b3435]]
    skin.patch(22,folds.length-1,(u,v,i,j)=>{
      const [r,k,c]=folds[j],a=u*2*PI
      const x=cos(a)*r,y=sin(a)*r
      return [d*(89+x*(14+3*y)+3*y+.84*k),76+y*33,4-8*y-13*x+.83*k,rgb(c),null,null,[.81+u*.12,.52+v*.2]]
    },d<0)
  }
}


// Wraparound gilded glass. The lens follows a flattened torus section,
// with a raised bridge and a separate rolled bevel around its perimeter.
export function eyewear(head) {
  const glass=surface(),frame=surface()
  function lens(u,v,offset=0) {
    const a=mix(-1.30,1.30,u)
    const l=abs(sin(a)),nose=bell(a/.19)
    const bottom=68+31*nose+20*l*l+9*smooth(.84,.99,l)
    const top=118+12*l*l-10*smooth(.84,.99,l)
    const r=offset+3*sin(v*PI)+1.5*v
    return [(100+r)*sin(a),mix(bottom,top,v),(126+r)*cos(a)*(1+.24*l*l)]
  }
  glass.patch(68,9,(u,v)=>[...lens(u,v),rgb(0xffd27b)])
  const trim=[[0,-9,0x171326],[0,-2,0xa1692b],[.9,0,0xffd184],
              [1,2,0xfff7c4],[-.16,2.5,0xab6a2d],[-2.5,1.4,0x281c25],[-2.5,-2,0x19131c]]
  for(const d of [-1,1]) {
    const v=d===1?1:0
    frame.patch(68,trim.length-1,(u,_,i,j)=>{
      const [h,o,c]=trim[j],p=lens(u,v,o)
      return [p[0],p[1]+h*d,p[2],rgb(c)]
    })
    const hinge=[[.8,0],[1,.2],[1,.8],[.85,1],[.2,1],[0,.82],[0,.18],[.15,0],[.8,0]]
    frame.patch(12,hinge.length-1,(u,_,i,j)=>{
      const [w,h]=hinge[j]
      return [d*(91+11*w-8*u*u),95+25*h+(12-19*h)*u-12*u*u,53-82*u,
          rgb(j===3?0xffe9a7:j===1||j===2?0x1b1827:0x845925)]
    })
    // Three bars of polished brass set in the black temple enamel.
    for(let k=0;k<3;k++) frame.patch(5,1,(u,v)=>{
      return [d*103,100+16*v,44-6*k-3*u-6*v,rgb(0xffcc77)]
    })
  }
  const gold=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.72,roughness:.28,side:THREE.DoubleSide})
  frame.mount(head,'Sterling • bezel',gold)
  const mirror=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.9,roughness:.18,side:THREE.DoubleSide})
  const glint={value:0,power:new THREE.Vector2()}
  // Sunset across an office window wall, parallax-locked to the reflected view.
  mirror.onBeforeCompile=shader=>{
    shader.uniforms.uNotice=glint
    shader.uniforms.vossLensPower={value:glint.power}
    shader.vertexShader='varying vec2 lensCoord;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n lensCoord=uv;')
    shader.fragmentShader='uniform float uNotice; uniform vec2 vossLensPower; varying vec2 lensCoord;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float az=atan(R.x,R.z);
      float height=R.y;
      float pane=fract(az*2.8);
      float windowLight=smoothstep(.02,.06,pane)*(1.-smoothstep(.94,.995,pane));
      float ledge=smoothstep(-.10,-.07,height);
      float sky=exp(-abs(height-.03)*3.);
      float band=exp(-abs(height+.02)*32.);
      float sheen=exp(-abs(az-2.79+.16*height)*24.);
      vec3 tint=mix(vec3(.13,.038,.006),vec3(.93,.43,.08),ledge)*(.22+.78*sky);
      tint+=vec3(1.6,1.15,.44)*(band*.92+sheen);
      outgoingLight=outgoingLight*.47+tint*(.18+windowLight*1.22)+uNotice*vec3(3.,1.65,.35);
      // On defeat only, a fracture travels across the glass as it goes dark.
      // The reflection cools on the last call too, but the lens stays intact.
      float shutdown=vossLensPower.x;
      float fracture=vossLensPower.y;
      outgoingLight=mix(outgoingLight,vec3(.017,.018,.047)+.083*outgoingLight.bgr,shutdown);
      if(fracture>0.) {
        vec2 p=(lensCoord-vec2(.63,.47))*vec2(4.35,1.);
        float r=length(p);
        float k=abs(fract(3.2*r)-.5)*.098+abs(fract(7.1*r)-.5)*.034-.066;
        float nearLine=min(abs(p.x+.40*p.y+k),abs(.30*p.x-p.y+k));
        float fork=abs(.91*p.x-.69*p.y+k)+max(0.,r-.38);
        float width=min(nearLine,fork);
        float line=(1.-smoothstep(.002,.022,width))*(1.-smoothstep(fracture*2.,fracture*2.+.055,r));
        float halo=exp(-38.*width-3.*r);
        outgoingLight+=vec3(1.,.59,.21)*(line*(2.-1.24*shutdown)+halo*.49);
      }
      if(!gl_FrontFacing) outgoingLight=vec3(.04,.019,.028);
      #include <opaque_fragment>
      `)
  }
  glass.mount(head,'Sterling • gilded lens',mirror)
  return glint
}


// Hand-drawn cross sections, interpolated along the direction of the comb.
// A single continuous upsweep rolls over the crown and tapers to the nape.
function smoothRow(rows,t) {
  const n=t*(rows.length-1),i=Math.floor(n),f=n-i
  const a=rows[max(0,i-1)],b=rows[i],c=rows[min(rows.length-1,i+1)],d=rows[min(rows.length-1,i+2)]
  return b.map((v,j)=>v+.5*f*(c[j]-a[j]+f*(2*a[j]-5*v+4*c[j]-d[j]+f*(3*(v-c[j])+d[j]-a[j]))))
}

// Combed fibres. A seeded one-dimensional signal is drawn into a narrow atlas.
// Surface coordinates flow with each lock so a few hundred strokes read in a
// close-up and naturally average to polished silver in distant shots.
function strands() {
  const w=1024,h=128, data=new Uint8Array(w*h*4)
  let seed=632
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const grain=Array.from({length:w},()=>random())
  function signal(t) {
    const x=Math.floor(t)
    return mix(grain[x&(w-1)],grain[(x+1)&(w-1)],t-x)
  }
  for(let y=0;y<h;y++) for(let i=0;i<w;i++) {
    const v=y/h
    const p=i+sin(i*.033+v*6)*2+sin(i*.008+v*9)*3
    const lines=signal(p)*.44+signal(p*.36)*.26+signal(p*.112)*.3
    const shade=clamp(.25+lines*.99+(random()-.5)*.09)
    const ix=(y*w+i)*4
    data[ix]=shade*255
    data[ix+1]=shade*254
    data[ix+2]=shade*225+28
    data[ix+3]=255
  }
  const map=new THREE.DataTexture(data,w,h)
  map.wrapS=map.wrapT=THREE.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=THREE.LinearMipMapLinearFilter
  map.magFilter=THREE.LinearFilter
  map.needsUpdate=true
  return map
}

function pompadour(head) {
  const silver=surface(2)
  function lock(x,y,z,c,u,v) {
    const loose=smooth(145,275,y)
    return [x,y,z,c,[loose*10,-x*.025*loose,0],[0,-z*.039*loose,loose*10],[u,v]]
  }
  // A close cut along the temples. At the back the comb lines form a point
  // over the collar, framed by the two longer locks swept around the ears.
  silver.patch(84,18,(u,v)=>{
    const a=(u-.5)*2*PI, l=abs(a)
    const root=164-75*smooth(.78,1.38,l)-38*bell((l-1.31)/.12)-60*smooth(1.6,2.9,l)-10*smooth(2.75,PI,l)
    const h=mix(root,222,v)
    let i=1
    while(profile[i][0]<h) i++
    const A=profile[i-1],B=profile[i]
    const [_,w,front,rear]=A.map((n,k)=>mix(n,B[k],(h-A[0])/(B[0]-A[0])))
    const theta=(l-PI)*(6.5+v*1.7)+v*.4
    const nape=smooth(1.6,2.25,l)*smooth(.5,.17,v)
    const lock=pow(.5+.5*cos(theta*4),2)
    const r=1.5+v*7+nape*lock*3
    const x=sin(a)*(w+r),z=(front+rear)*.5+cos(a)*((front-rear)*.5+r)*(1+.24*sin(a)**2)
    const c=rgb(0x5c6278).lerp(rgb(0xc6c8ca),smooth(-.12,.32,v)).lerp(rgb(0x5b5768),smooth(.27,.54,v))
    // Short and dark behind the ears. A light band here looked like a hem.
    c.lerp(rgb(0x433f3b),.96*smooth(1.35,2.05,l))
    c.multiplyScalar(.84+lock*.22)
    return [x,h,z,c,null,null,[u*1.5+sin(2*a)*v*.18,v]]
  })
  // middle x, half width, side y, middle y, side z, middle z, asymmetry
  const rows=[
    [   0,61,139,155, 53, 85,-4],
    [   0,76,158,169, 57,105,-5],
    [ -12,81,175,211, 57,128, 6],
    [ -14,88,183,257, 42,116, 9],
    [  -7,91,183,282, 19, 70, 6],
    [   1,94,171,269,-22,  3,-4],
    [   2,92,161,254,-48,-58,-4],
    [   0,82,139,220,-76,-99, 0],
    [   0,61,108,163,-86,-125,0],
    [   0,24, 86, 96,-84, -99,0]
  ]
  function crest(u,v) {
    const [cx,w,ey,cy,ez,cz,tilt]=smoothRow(rows,v)
    const l=u*2-1,r=sqrt(max(0,1-l*l))
    const angle=2*PI*(u*11+sin(u*15+v*3)*.23+sin(v*4)*.12)
    const groove=pow(.5+.5*cos(angle),3)
    const highlight=.5+.5*sin(angle-.4)
    const flare=sin(v*PI)
    const delta=2+sin(29*u+v*4)*2.4+highlight*2.8-6*groove
    const turn=PI*(v*1.38-.30)
    const x=cx+w*l+delta*l*flare+4*r*sin(v*6+4)*sin(u*17)+9*bell((v-.25)/.19)*smooth(.62,1,l)
    const y=mix(ey,cy,r)+tilt*l+delta*sin(turn)*r
    const z=mix(ez,cz,r)+delta*cos(turn)*r
    // A bright quiff that greys towards the collar. The play camera only sees
    // the back, where one white tone looked like cloth instead of combed hair.
    const back=smooth(.30,.84,v)
    const c=rgb(0x55566a).lerp(rgb(0xfaf9ee),smooth(.01,.24,v)).lerp(rgb(0x8f8a82),back).lerp(rgb(0x5e5a54),smooth(.62,1.05,v))
    // Silver only on top. Behind the ears the sides are cropped and nearly flat.
    const short=.95*smooth(.93,.50,r)*smooth(.24,.48,v)
    c.lerp(rgb(0x46423e),short)
    c.multiplyScalar(mix(.79+.31*highlight-(.39+.26*back)*groove,.86,short)*(.54+.46*mix(r,1,short)))
    return lock(x,y,z,c,u+.009*sin(12*u+4*v),v)
  }
  silver.patch(96,32,crest)
  // Both side panels share the exact boundary vertices with the crest.
  // Their lower edges follow the temple, curve around the helix and curl
  // into the centre at the back of the head.
  for (const d of [-1,1]) {
    const panels=[
      [60,137,50, 0, 0],
      [72,126,52, 11, 6],
      [85,110,28,16, 9],
      [88,109, 2,16, 6],
      [86,101,-28,12,0],
      [77,83,-47,12,-3],
      [68,70,-63,12,-8],
      [48,58,-82,10,-15],
      [ 6,53,-98,6,-18],
      [ 0,54,-92,0,-9]
    ]
    silver.patch(18,32,(u,v)=>{
      const [xlo,lo,z0,bx,bz]=smoothRow(panels,v)
      const [xtop,hi,ztop,tipColor]=crest(d===1?1:0,v)
      const peak=sin(PI*u)
      const groove=pow(.5+.5*cos(2*PI*(4*u+sin(v*8)*.1)),3)
      const lift=peak*(1-.24*groove)
      const x=mix(d*xlo,xtop,u)+d*(bx+(d===1?2:0)*bell((v-.285)/.16))*lift
      const y=mix(lo,hi,u)+peak*4
      const z=mix(z0,ztop,u)+bz*lift
      const back=smooth(.20,.52,v)
      const c=rgb(0x5c6075).lerp(rgb(0xe9eced),smooth(-.05,.70,u)).lerp(rgb(0x4c4843),.97*back)
      c.multiplyScalar(mix(1.02-.48*groove,.62,back))
      c.lerp(tipColor,smooth(.76,1,u))
      return lock(x,y,z,c,u*.5+.012*sin(v*6),v)
    })
  }
  const map=strands()
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.49,metalness:.11,side:THREE.DoubleSide,map})
  mat.addEventListener('dispose',()=>map.dispose())
  return silver.mount(head,'Sterling • sterling silver',mat)
}

// Small follow-through in the upsweep. We model a pair of damped springs
// attached to the crown so a sudden stop has a different response from a roll.
function spring() {
  let x=0, velocity=0
  return (force,dt,reset)=>{
    if(reset) x=velocity=0
    force=min(1,max(-1,force))
    const steps=max(1,Math.ceil(dt*120))
    const h=dt/steps
    for(let i=0;i<steps;i++) {
      velocity+=((force-x)*390-velocity*22)*h
      x+=velocity*h
    }
    return x
  }
}

function followThrough(rig,hair) {
  const pitch=spring(),roll=spring()
  let previous,prevTurn=0,prevPitch=0,prevSide=0,prevSpeed=0
  return ({state,boss,dt})=>{
    const yaw=boss.yaw||0,rolling=state.mode==='fight'
    const angle=yaw+(rig.spin?.rotation.y||0)+rig.head.rotation.y
    const nod=rig.head.rotation.x+(rig.chest?.rotation.x||0)
    const vx=rolling?boss.vx||0:0,vz=rolling?boss.vz||0:0
    const side=vx*cos(angle)-vz*sin(angle)
    const speed=vz*cos(angle)+vx*sin(angle)
    const step=max(.01,dt)
    const reset=previous!==state.mode
    const spin=sin(angle-prevTurn)/step
    const turnRate=(nod-prevPitch)/step
    const lateral=min(1,max(-1,(side-prevSide)/step*.018))
    const forward=min(1,max(-1,(speed-prevSpeed)/step*.019))
    hair.morphTargetInfluences[0]=roll(reset?0:.08*side+.043*spin+lateral,dt,reset)
    hair.morphTargetInfluences[1]=pitch(reset?0:.1*speed+.13*turnRate+forward,dt,reset)
    prevSpeed=speed
    prevSide=side
    prevTurn=angle
    prevPitch=nod
    previous=state.mode
  }
}

export function build(rig) {
  const skin=surface(4)
  sculpture(skin)
  const motion=followThrough(rig,pompadour(rig.head))
  const glint=eyewear(rig.head)
  const map=complexion()
  const material=new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:.64,side:THREE.DoubleSide})
  material.addEventListener('dispose',()=>map.dispose())
  const face=skin.mount(rig.head,'Sterling • portrait',material)
  const expression=face.morphTargetInfluences
  return frame=>{
    const {state,boss,dt}=frame
    const mode=state.mode,t=state.modeTime
    motion(frame)
    const talking=state.talker?.id===-1
    const reaction=boss.flash||0
    const until=(boss.move?.windup||0)-(boss.actionTime||0)
    const progress=t/(state.modeDuration||5)
    glint.value=mode==='transform' ? .39*smooth(.19,.25,progress)*smooth(.31,.26,progress) :
      boss.action==='attack'?bell((until-.17)/.056):0

    const loss=mode==='defeat'
    glint.power.set(loss?smooth(.18,.83,t):mode==='win'?.48*smooth(3.7,6.31,t):0,
      loss?smooth(.10,.38,t):0)

    // The decoded microphone drives the jaw. Shape the lips on top of that,
    // including labial consonants in the opening line and the final lonely look.
    const level=talking?clamp(state.talker.level||0):reaction*.67
    const opening=mode==='intro'
    const alone=mode==='win'?smooth(3.15,5.13,t):0
    const strain=mode==='defeat'?1:max(reaction,alone,talking?.4:0)
    const seal=talking?1-smooth(.035,.26,level):max(alone,opening?smooth(5.98,5.12,t)*.7:0)
    const vowels=opening?max(bell((t-2.33)/.13),bell((t-2.9)/.12),
      bell((t-5.47)/.15),.55*bell((t-5.81)/.16)):talking?.22:0
    const stop=opening?max(bell((t-.80)/.091),bell((t-2.47)/.055),
      bell((t-4.22)/.054),bell((t-6.01)/.051)):0
    const speed=1-exp(-dt*42)
    expression[0]=mix(expression[0],level*(1-stop),speed)
    expression[1]=mix(expression[1],strain,1-exp(-dt*14))
    expression[2]=mix(expression[2],max(stop,seal,strain*.51),speed)
    expression[3]=mix(expression[3],vowels,1-exp(-dt*24))
  }
}
