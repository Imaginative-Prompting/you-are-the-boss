// Employee access badges. The active pass spins out of the slow-motion blow.
// Old passes remain on this run's floor, in one draw with the new one.
import * as T from 'three';
import { drawEmblem } from '../arena/emblem.js';
import { drawAvatar, portraitsReady } from '../meeting/portraits.js';
import { makeRoster } from '../roster.js';

const { sin, cos, PI } = Math;
const width = .247, height = .154, depth = .005;

// Eight portraits, a shared reverse and a transparent termination stamp.
function printBadges() {
  const sheet = document.createElement('canvas');
  sheet.width=768;
  sheet.height=1200;
  const pen = sheet.getContext('2d');
  const ink='#111626', gilt='#ebbf74', paper='#fff3d8';
  const avatar = document.createElement('canvas');
  avatar.width=avatar.height=148;
  function text(s,x,y,size,color,limit=364) {
    pen.fillStyle=color;
    pen.font='800 '+size+'px sans-serif';
    pen.fillText(s,x,y,limit);
  }
  function rect(x,y,w,h,tone) {
    pen.fillStyle=tone;
    pen.fillRect(x,y,w,h);
  }
  function barcode(x,y,n) {
    // Printed security foil broken by five access tiers.
    for (let i=0; i<41; i++) {
      if ((i*13+n*5)%7>2) rect(x+i*4,y,i%3===0?3:2,22,ink);
    }
  }
  for (const staff of makeRoster()) {
    const i=staff.id;
    pen.setTransform(1,0,0,1,384*(i%2),240*Math.floor(i/2));
    rect(0,0,384,240,gilt);
    rect(7,7,370,226,ink);
    rect(12,58,360,170,paper);
    pen.fillStyle=gilt;
    drawEmblem(pen,45,33,50);
    text('H A L C Y O N',82,42,25,gilt);
    text('0'+(8-i),323,43,28,paper);
    drawAvatar(avatar.getContext('2d'),i);
    pen.drawImage(avatar,22,69);
    text(staff.name.split(' ')[0].toUpperCase(),180,113,48,ink,179);
    text(staff.job.toUpperCase(),181,144,20,ink,178);
    rect(181,152,175,7,staff.color);
    barcode(181,169,i);
    text('E M P L O Y E E',182,212,15,ink);
  }
  pen.setTransform(1,0,0,1,0,960);
  rect(0,0,384,240,gilt);
  rect(7,7,370,226,ink);
  rect(7,25,370,36,'#03050c');
  pen.fillStyle=gilt;
  drawEmblem(pen,192,123,145);
  text('H A L C Y O N',101,198,25,gilt);
  pen.translate(576,120);
  pen.rotate(-.19);
  rect(-178,-46,356,92,paper);
  rect(-174,-42,348,84,'#cf1929');
  text('REVOKED',-155,26,70,'#ffffff',310);
  const atlas = new T.CanvasTexture(sheet);
  atlas.name='Access pass foil';
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=2;
  return atlas;
}

function cardGeometry() {
  const outline=new T.Shape();
  const x=width*.5-.014, y=height*.5-.014;
  outline.absarc(x,y,.012,0,PI*.5,false);
  outline.absarc(-x,y,.012,PI*.5,PI,false);
  outline.absarc(-x,-y,.012,PI,PI*1.5,false);
  outline.absarc(x,-y,.012,PI*1.5,2*PI,false);
  return new T.ExtrudeGeometry(outline,{
    depth, bevelSize:.002, bevelThickness:.001, bevelSegments:1, curveSegments:3
  }).translate(0,0,-depth*.5);
}

function makeCards(scene) {
  const g=cardGeometry();
  // ID, revocation, scene prominence and glow of the badge reader.
  const data=new T.InstancedBufferAttribute(new Float32Array(8*4),4);
  g.setAttribute('badge',data);
  const atlas=printBadges();
  const mat=new T.ShaderMaterial({
    name:'Halcyon security passes',
    uniforms:{cards:{value:atlas}},
    vertexShader:`
      attribute vec4 badge;
      varying vec4 record;
      varying vec2 face;
      varying vec3 n;
      varying vec3 towards;
      varying float panel;
      void main() {
        record=badge;
        vec4 p=instanceMatrix*vec4(position,1.);
        face=position.xy/vec2(.247,.154)+.5;
        n=mat3(instanceMatrix)*normal;
        towards=cameraPosition-p.xyz;
        panel=normal.z;
        gl_Position=projectionMatrix*viewMatrix*p;
      }
    `,
    fragmentShader:`
      uniform sampler2D cards;
      varying vec4 record;
      varying vec2 face;
      varying vec3 n;
      varying vec3 towards;
      varying float panel;
      vec4 stamp(float id,vec2 coord) {
        vec2 cell=vec2(mod(id,2.),4.-floor(id*.5));
        return texture2D(cards,(cell+clamp(coord,.009,.991))*vec2(.5,.2));
      }
      void main(){
        vec3 view=normalize(towards), normal=normalize(n);
        bool front=panel>.9;
        vec3 base=front ? stamp(record.x,face).rgb : stamp(8.,vec2(1.-face.x,face.y)).rgb;
        vec3 edge=vec3(1.,.52,.11);
        if(front) {
          vec4 mark=stamp(9.,face);
          base=mix(base,mark.rgb,mark.a*record.y);
          float led=1.-smoothstep(.017,.031,length((face-vec2(.762,.862))*vec2(1.6,1.)));
          vec3 status=mix(vec3(.02,1.5,.88),vec3(1.8,.01,.02),record.y);
          base+=status*led;
          edge=mix(edge,status*2.,record.w);
        }
        float rim=1.-step(.9,abs(panel));
        vec3 r=reflect(-view,normal);
        vec3 sun=normalize(vec3(-.38,.16,-1.));
        float glint=pow(max(0.,dot(r,sun)),23.);
        vec3 color=mix(base,edge,rim);
        color*=.82+.35*max(0.,dot(normal,sun));
        color+=(.23+rim*1.8)*glint*vec3(1.,.81,.62);
        color*=record.z;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  const mesh=new T.InstancedMesh(g,mat,8);
  mesh.name='Deactivated staff passes';
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count=0;
  scene.add(mesh);
  return {mesh,data,dispose(){
    mesh.removeFromParent();
    mesh.dispose();
    g.dispose();
    mat.dispose();
    atlas.dispose();
  }};
}

export function badges(ctx) {
  const s=ctx.state;
  let rack=null, active=null, run=0, disposed=false;
  // Reuse the portrait painter once its staff atlas is decoded. Keep setup
  // off the critical path of both the opening frame and first knockout.
  if (typeof document!=='undefined') portraitsReady.then(()=>{
    if (!disposed && !rack) rack=makeCards(ctx.scene);
  });
  const pose=new T.Object3D();
  pose.scale.setScalar(.88);
  function place(t) {
    if (!active) return;
    const {id,x,z,yaw,slot}=active;
    const {mesh,data}=rack;
    const m=pose.matrix;
    const u=T.MathUtils.clamp((t-.08)/1.04,0,1);
    const smooth=T.MathUtils.smoothstep;
    // A flat laminated badge tumbles about its long axis, checks on one
    // edge and slaps down. Aim the loose corner over the raised forearm.
    // Select the spin once at the orbit cut. The unarmed-side closeup
    // otherwise sees only the thin edge instead of the employee's face.
    if (active.side===undefined && t>=.14 && ctx.camera?.position) {
      const eye=ctx.camera.position;
      active.side=Math.sign((eye.x-x)*cos(yaw)-(eye.z-z)*sin(yaw))||1;
    }
    const side=active.side??1;
    const tumble=smooth(u,.195,.945);
    const bounce=t>1.12 ? Math.abs(sin((t-1.12)*29))*Math.exp(-16*(t-1.12)) : 0;
    const lean=1-smooth(u,.56,1);
    pose.rotation.set(
      -.23-(2.5*PI-.23)*tumble+.34*bounce,
      yaw+PI-side*(.63+.57*u)+.14*sin(id*2),
      (.23-.42*sin(PI*u))*lean-.29*bounce, 'YXZ'
    );
    const across=.13+.289*u+.405*sin(PI*u);
    const back=-.215+1.22*u+.14*sin(PI*u)-.185*sin(2*PI*u);
    const lift=(1.33+3.44*u)*(1-u)+.059*bounce;
    pose.position.set(x+cos(yaw)*across+sin(yaw)*back,0,z+cos(yaw)*back-sin(yaw)*across);
    pose.updateMatrix();
    const M=m.elements;
    const support=(Math.abs(M[1])*width+Math.abs(M[5])*height+Math.abs(M[9])*depth)*.5;
    M[13]=Math.max(support,lift)+.005+.00018*slot;
    mesh.setMatrixAt(slot,m);
    mesh.instanceMatrix.needsUpdate=true;
    const stamp=smooth(t,.804,.889);
    const light=(1-.857*smooth(t,1.32,1.44))*(1+.26*lean);
    const red=stamp*(1-smooth(t,.92,1.15));
    data.setXYZW(slot,id,stamp,light,red);
    data.needsUpdate=true;
    if (t>=1.44) active=null;
  }
  function clear() {
    active=null;
    if (rack) rack.mesh.count=0;
  }
  const offDuel=ctx.on('duel',()=>{
    if (s.practice || s.index===0 || s.run!==run) clear();
    else place(2);
  });
  const offMode=ctx.on('mode',({mode})=>{
    if(mode==='menu' || mode==='intro') clear();
    if(mode==='win') place(2);
    if(mode!=='victory' || !s.enemy || typeof document==='undefined') return;
    const id=s.roster?.[s.index]?.id;
    if (!Number.isInteger(id) || id<0 || id>7) return;
    rack??=makeCards(ctx.scene);
    const slot=Math.min(7,rack.mesh.count);
    rack.mesh.count=slot+1;
    run=s.run;
    active={id,slot,x:s.enemy.x,z:s.enemy.z,yaw:s.enemy.yaw};
    place(0);
  });
  return {
    rehearse() { if (typeof document!=='undefined') rack??=makeCards(ctx.scene); },
    update() { if(active && s.mode==='victory') place(s.modeTime); },
    dispose() {
      disposed=true;
      offMode?.();
      offDuel?.();
      rack?.dispose();
    }
  };
}
