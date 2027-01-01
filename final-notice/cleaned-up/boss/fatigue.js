import * as T from 'three';

// Heat shows through hairline fractures when The Cloud is close to collapse.
// Sample in part space so the cuts stay attached as the plating articulates.
const fracture = /* glsl */`
  if (vossDamage.x>0.) {
    vec3 p=vossPlate;
    vec2 along=vec2(dot(p,vec3(1.12,.46,.67)),dot(p,vec3(-.62,.94,.82)));
    vec2 ridge=abs(fract(along*4.1)*2.-1.)*.065;
    ridge-=abs(fract(along*9.46+.273)*2.-1.)*.021;
    ridge+=abs(fract(along*18.4+.64)*2.-1.)*.008;
    vec2 fault=along.yx+ridge+vec2(.21,.083);
    vec2 gap=abs(fract(fault*2.3+.5)-.5)/2.3;
    float w=min(gap.x,gap.y+.0025);
    float edge=max(.001,min(.014,fwidth(w)*.67));
    float core=1.-smoothstep(.003-edge,.007+edge,w);
    float split=1.-smoothstep(.008-edge,.011+edge,w);
    float reach=1.-smoothstep(.41,.66,abs(along.x*.8+along.y*.3));
    float gold=smoothstep(.055,.32,diffuseColor.r-diffuseColor.b);
    float mask=gold*reach*vossDamage.x;
    outgoingLight *= 1.-.89*mask*split;
    outgoingLight += vec3(2.65,.42,.016)*core*mask*vossDamage.y;
    outgoingLight += vec3(.31,.048,.005)*mask*(1.-smoothstep(.01,.037,w))*vossDamage.y;
  }
`;

export function plateFatigue(rig) {
  const shell=rig.torso.children.find(o=>o.isMesh && o.material.isMeshStandardMaterial);
  if(!shell) return ()=>{};
  const material=shell.material;
  const damage={value:new T.Vector2()};
  const key=material.customProgramCacheKey()+'|fatigue';
  const old=material.onBeforeCompile;
  material.customProgramCacheKey=()=>key;
  material.onBeforeCompile=function(shader,renderer){
    old.call(this,shader,renderer);
    shader.uniforms.vossDamage=damage;
    shader.vertexShader='varying vec3 vossPlate;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vossPlate=position;'
    );
    shader.fragmentShader='varying vec3 vossPlate;\nuniform vec2 vossDamage;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',fracture+'\n#include <opaque_fragment>');
  };
  return state=>{
    const b=state.boss;
    const active=state.phase===2 && !state.reduceFX &&
      (state.mode==='fight' || state.mode==='defeat' || state.mode==='victory');
    const severity=active ? 1-T.MathUtils.smoothstep(b.hp,0,26) : 0;
    const heat=state.mode==='defeat' ? 1-T.MathUtils.smoothstep(state.modeTime,.14,.87) :
      .67+.19*Math.sin(state.time*5.3)+(b.flash||0)*.93;
    damage.value.set(Math.sqrt(severity),heat);
  };
}
