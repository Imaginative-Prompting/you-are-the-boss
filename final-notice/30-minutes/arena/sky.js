import * as THREE from 'three';
import airship from './airship.js';

export const SUN = new THREE.Vector3(-0.38, 0.16, -1).normalize();

const panorama = new URL('./sundown.jpg', import.meta.url).href;

// Rotational sky. Works for the reflected camera and the call's independent feed.
export default function build(ctx) {
  const {scene} = ctx;
  const survey = airship(ctx,SUN);
  const uniforms = {
    uSun: {value: SUN},
    uSky: {value: null},
    uReady: {value: false},
    uEclipse: {value: 0},
    uClock: {value: 0},
    uWind: {value: 0}
  };
  let disposed = false;
  const ready = new Promise(resolve => {
    const map = new THREE.TextureLoader().load(panorama, () => {
      if (disposed) map.dispose();
      else uniforms.uReady.value = true;
      resolve();
    }, undefined, () => resolve());
    // Procedural volumetric light field from notes/sky.py. The warped vertical
    // coordinate gives the narrow visible band along the horizon extra detail.
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    map.name = 'Above the cloud sea';
    uniforms.uSky.value = map;
  });
  const paint = new THREE.ShaderMaterial({
    name: 'Halcyon • Apricot sundown',
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms,
    vertexShader: /*glsl*/`
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        vec4 clip = projectionMatrix * viewMatrix * vec4(position,0.);
        gl_Position = clip.xyww;
      }
    `,
    fragmentShader: /*glsl*/`
      varying vec3 vDirection;
      uniform vec3 uSun;
      uniform sampler2D uSky;
      uniform bool uReady;
      uniform float uEclipse, uClock, uWind;
      float band(float x,float width,float aa) {
        return 1.-smoothstep(width,width+aa,abs(x));
      }
      void main(){
        vec3 d = normalize(vDirection);
        float radius = length(d-uSun);
        float glow = 1./(1.+radius*radius*260.);
        float h = d.y;
        vec3 color;
        if (uReady) {
          float u = atan(d.x,-d.z)*.159154943+.5;
          float v = .5+.5*h*inversesqrt(.22+.78*h*h);
          u += uWind*(1.34-smoothstep(-.25,.25,h))*smoothstep(.08,.55,radius);
          // Keep the azimuth seam from throwing away several mip levels.
          vec2 uv = vec2(u,v);
          vec2 dx = dFdx(uv), dy = dFdy(uv);
          dx.x -= floor(dx.x+.5);
          dy.x -= floor(dy.x+.5);
          // Two 3040 x 1008 strips stacked in a 3072 x 2048 atlas.
          vec2 scale = vec2(3040./3072.,1008./2048.);
          vec2 tile = vec2(fract(2.*u),v)*scale + vec2(16./3072.,8./2048.);
          tile.y += .5*step(.5,fract(u));
          vec2 grad = scale*vec2(2.,1.);
          color = textureGrad(uSky,tile,dx*grad,dy*grad).rgb;
        } else {
          vec3 haze = mix(vec3(.85,.33,.42),vec3(1.,.66,.38),1./(1.+5.*radius*radius));
          color = mix(haze,vec3(.030,.072,.19),smoothstep(.03,.66,h));
          color = mix(color,vec3(.16,.13,.27),1.-exp(-6.*max(0.,-h)));
        }
        // The sky closes like an iris when the executive ascends.
        float e = uEclipse;
        color *= mix(vec3(1.),vec3(.53,.41,.75),e);
        color += vec3(.34,.16,.024)*glow;
        float aa = max(.00064,fwidth(radius)*.8);
        float disk = 1.-smoothstep(.044-aa,.044+aa,radius);
        vec3 corona = vec3(1.,.44,.085);
        vec3 star = vec3(3.1,2.6,1.7) - vec3(.7,.9,.97)*smoothstep(.032,.045,radius);
        color = mix(color,star,disk);
        if (e>.001 && radius<.18) {
          vec3 across = normalize(cross(uSun,vec3(0.,1.,0.)));
          vec3 up = cross(across,uSun);
          float a = atan(dot(d,up),dot(d,across));
          float flame = .5+.3*sin(a*21.-uClock*1.6)+.2*sin(a*45.+uClock*2.);
          float r = radius-.044;
          float fire = exp(-max(0.,r)*(100.-flame*48.));
          color += corona*e*fire*(.45+flame);
          float iris = length(d-uSun+across*((1.-e)*.09));
          vec3 ink = vec3(.013,.006,.033)+.065*corona*smoothstep(.027,.043,iris);
          color = mix(color,ink,1.-smoothstep(.041-aa,.041+aa,iris));
          float ring = band(r-.012,.00035,aa)+.55*band(r-.015,.0003,aa);
          ring += band(r-.029,.00042,aa)*smoothstep(.15,.25,abs(sin(a*3.+uClock*.25)));
          color += ring*e*vec3(1.8,1.,.30);
        }
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1,24,12), paint);
  sky.name = 'The last sunset';
  sky.frustumCulled = false;
  sky.renderOrder = 900;
  sky.matrixAutoUpdate = false;
  scene.add(sky);
  return {
    ready,
    update(state,dt) {
      survey.update(state,dt);
      const target = state.phase === 2 ? 1 : 0;
      uniforms.uEclipse.value = THREE.MathUtils.damp(uniforms.uEclipse.value,target,6.5,dt);
      if (!(state.reduceFX ?? state.reducedMotion)) uniforms.uClock.value += dt;
      const time = uniforms.uClock.value;
      uniforms.uWind.value = .0045*Math.sin(time*.033)+.002*uniforms.uEclipse.value;
    },
    dispose() {
      survey.dispose();
      disposed = true;
      sky.removeFromParent();
      sky.geometry.dispose();
      paint.dispose();
      uniforms.uSky.value.dispose();
    }
  };
}
