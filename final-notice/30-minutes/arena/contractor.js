import * as THREE from 'three';
import { contains } from '../combat/zones.js';

// The one worker exempt from the layoffs. Lives outside the building, so it
// never enters the arena, draws aggro or interferes with a strike.
const brass=0xd49545, bright=0xf9ce83, bronze=0x855125, ink=0x181d29, led=0xffe097;

function droneBody(motor) {
  const positions=[], colors=[], mechanics=[];
  function part(geo,x,y,z,finish,control=0) {
    geo.translate(x,y,z);
    const v=geo.attributes.position,idx=geo.index;
    const color=new THREE.Color(finish);
    for(let i=0;i<(idx?.count??v.count);i++) {
      const j=idx?idx.getX(i):i;
      positions.push(v.getX(j),v.getY(j),v.getZ(j));
      colors.push(color.r,color.g,color.b);
      mechanics.push(control);
    }
    geo.dispose();
  }
  function box(x,y,z,w,h,d,col,roll=0) {
    part(new THREE.BoxGeometry(w,h,d).rotateZ(roll),x,y,z,col);
  }
  function socket(r1,r2,length,z,col,cap=false,control=0) {
    const shell=new THREE.CylinderGeometry(r1,r2,length,12,1,!cap);
    part(shell.rotateX(Math.PI/2),0,0,z,col,control);
  }
  // Armoured central inspection lamp and focusing iris.
  socket(.415,.312,.22,-.16,ink,true);
  socket(.43,.415,.21,.055,brass);
  socket(.365,.435,.094,.202,bright);
  socket(.335,.37,.046,.27,ink,true);
  socket(.25,.25,.064,.304,bronze,true);
  socket(.211,.25,.036,.357,brass,true);
  socket(.17,.17,.033,.386,ink,true);
  socket(.108,.117,.025,.412,led,true,2);
  for(const side of [-1,1]) {
    // Twin shielded lift fans on short, reinforced booms.
    const x=.774*side;
    box(.47*side,.075,-.035,.46,.136,.18,ink,.28*side);
    box(.44*side,.093,.074,.255,.048,.037,bright,.28*side);
    function duct(r1,r2,h,y,col,cap=false,segments=10) {
      part(new THREE.CylinderGeometry(r1,r2,h,segments,1,!cap),x,y,0,col);
    }
    duct(.353,.287,.17,.08,ink,true);
    duct(.36,.35,.058,.176,brass);
    duct(.339,.36,.035,.217,bright);
    duct(.302,.334,.096,.26,ink,true);
    duct(.08,.1,.2,.328,bronze,true,6);
    for(let i=0;i<3;i++) {
      const blade=new THREE.BoxGeometry(.285,.014,.056);
      blade.translate(.151,0,0).rotateY(i*2*Math.PI/3);
      part(blade,x,.388,0,brass,side);
    }
    box(.334*side,-.308,.023,.093,.38,.13,brass,.61*side);
    box(.45*side,-.468,.064,.126,.128,.134,ink);
  }
  box(0,.426,-.08,.032,.187,.032,ink);
  box(0,.553,-.08,.122,.089,.122,led);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setAttribute('actuator',new THREE.Float32BufferAttribute(mechanics,1));
  g.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.64,roughness:.34});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.motor=motor;
    shader.vertexShader='attribute float actuator;\nuniform float motor;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        if(abs(actuator)==1.) {
          float s=sin(motor)*actuator,c=cos(motor);
          vec2 center=vec2(.774*actuator,0.);
          transformed.xz=center+mat2(c,s,-s,c)*(position.xz-center);
        } else if(actuator==2.) {
          vColor.rgb*=4.+.8*sin(motor*.19);
        }
      `);
  };
  const mesh=new THREE.Mesh(g,mat);
  mesh.name='Contractor • Inspection camera';
  return mesh;
}

function placard() {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const pen=canvas.getContext('2d');
  function print(y,top,bottom){
    pen.save();pen.translate(0,y);
    const foil=pen.createLinearGradient(0,0,458,256);
    for(const [t,c] of [[0,'#865136'],[.18,'#ffdda2'],[.57,'#b07a3a'],[.84,'#ffdf92'],[1,'#87502f']]) foil.addColorStop(t,c);
    pen.fillStyle=foil;pen.fillRect(0,0,512,256);
    pen.fillStyle='#141525';pen.fillRect(11,11,490,234);
    pen.strokeStyle='#ad7f50';pen.lineWidth=2;pen.strokeRect(19,19,474,218);
    pen.textAlign='center';
    pen.font='900 96px sans-serif';
    pen.fillStyle='#f0b95d';pen.fillText(top,256,113,446);
    pen.fillStyle='#fff0cf';pen.fillText(bottom,256,214,449);
    pen.restore();
  }
  print(0,'STILL ON','CONTRACT');
  print(256,'OUT OF','SCOPE');
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.y=.5;
  map.offset.y=.5;
  const g=new THREE.PlaneGeometry(1.78,.89);
  g.translate(0,-.44,.13);
  const m=new THREE.MeshBasicMaterial({map,toneMapped:false});
  const panel=new THREE.Mesh(g,m);
  panel.name='Contractor • Work order';
  panel.position.y=-.465;
  return panel;
}

export default function contractor(ctx,root) {
  let seen=false, showTime=-1, announced=false, interrupted=false;
  let bearing=0, target=4.5, exitAt=6;
  const robot=new THREE.Group();
  robot.name='Facilities • Outsourced';
  robot.visible=false;
  const motor={value:0};
  const body=droneBody(motor),sign=placard();
  robot.add(body,sign);root.add(robot);
  const opening=new THREE.Vector3();
  const {smoothstep}=THREE.MathUtils;

  function reset({index,practice}={}) {
    if(index>0&&!practice) return;
    seen=robot.visible=false;showTime=-1;
  }
  function dispatch({x,y,z,severity}) {
    if(severity!==2||seen) return;
    seen=true;showTime=0;announced=interrupted=false;
    exitAt=6.25;
    sign.material.map.offset.y=.5;
    bearing=Math.atan2(x,z);
    // Avoid arriving behind the lift or the executive desk.
    if(Math.abs(x)<5.25) bearing=Math.round(bearing/Math.PI)*Math.PI+.393;
    target=Math.max(4.3,y+1.12);
    opening.set(19*Math.sin(bearing),target,19*Math.cos(bearing));
  }
  function duck({zones}) {
    if(!announced||showTime<1.85||showTime>exitAt-.65||interrupted) return;
    if(!zones?.some(zone=>contains(zone,opening.x,opening.z,3.25))) return;
    interrupted=true;
    sign.material.map.offset.y=0;
    exitAt=showTime+1.58;
  }
  const off=[ctx.on('duel',reset),ctx.on('glass',dispatch),ctx.on('strike',duck)];
  return {
    update(state,dt) {
      if(showTime<0) return;
      if(state.mode==='menu'||state.mode==='intro') {reset();return;}
      if(state.mode==='pause') return;
      if(state.mode!=='fight') {robot.visible=false;return;}
      showTime+=dt;
      const t=showTime;
      if(t>exitAt+1.36) {robot.visible=false;showTime=-1;return;}
      const arrive=smoothstep(t,.17,1.42);
      const depart=smoothstep(t,exitAt,exitAt+1.36);
      const settle=Math.max(0,t-1.4);
      const arc=bearing+.008*Math.sin(t*1.6)+.18*depart;
      const r=20.46+(1-arrive)*6+depart*6;
      const drift=Math.sin(t*3.05)*.095-.18*Math.sin(settle*7)*Math.exp(-settle*2);
      const y=target+(1-arrive)*7.8+drift-depart*4.7;
      robot.position.set(r*Math.sin(arc),y,r*Math.cos(arc));
      robot.rotation.set(.04+.07*Math.sin(t*4),arc+Math.PI,.06*Math.sin(t*2.2)+depart*.51,'YXZ');
      const camera=ctx.camera.position;
      robot.visible=t>.17 && Math.hypot(camera.x-robot.position.x,camera.z-robot.position.z)>7.8;
      sign.rotation.x=-1.56*(1-smoothstep(t,1.12,1.51))+.11*Math.sin(t*5)+depart*1.33;
      motor.value=t*38.7;
      if(!announced&&t>1.52) {
        announced=true;
        ctx.emit('contractor',{x:opening.x,y:opening.y,z:opening.z});
      }
    },
    dispose(){
      for(const unsub of off) unsub?.();
      sign.material.map.dispose();
      for(const mesh of robot.children) {mesh.geometry.dispose();mesh.material.dispose();}
      robot.removeFromParent();
    }
  };
}
