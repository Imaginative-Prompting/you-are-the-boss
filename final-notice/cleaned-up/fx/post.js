import * as T from 'three';
import { ambient, bilateral } from './occlusion.js';

// One scene render in linear radiance. Cheap, progressively wider halation,
// optional defocus behind the subject and a single antialias + display pass.
const vertexShader = `
  varying vec2 coord;
  void main() {
    coord = position.xy * .5 + .5;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

// A single undefined normal on a degenerate triangle must not contaminate
// the whole blur pyramid. Treat non-finite samples as unlit.
const radiance = `
  vec3 clean(vec3 c) {
    return all(lessThan(abs(c), vec3(65000.))) ? max(c, 0.) : vec3(0.);
  }
`;

const downsample = radiance + `
  varying vec2 coord;
  uniform sampler2D image;
  uniform vec2 stepUV;
  uniform bool extract;
  vec3 sampleLight(vec2 offset) {
    vec3 c = clean(texture2D(image, coord + stepUV * offset).rgb);
    if (extract) {
      float peak = max(c.r, max(c.g, c.b));
      c *= smoothstep(1.1, 2.55, peak) * min(1., 8. / max(.01, peak));
    }
    return c;
  }
  void main() {
    vec3 c = sampleLight(vec2(-1.,-1.)) + sampleLight(vec2(1.,-1.))
           + sampleLight(vec2(-1., 1.)) + sampleLight(vec2(1., 1.));
    gl_FragColor = vec4(.25*c, 1.);
  }
`;

const upsample = `
  varying vec2 coord;
  uniform sampler2D image, fine;
  uniform vec2 stepUV;
  void main() {
    vec3 wide = texture2D(image, coord + stepUV * vec2(1.,1.)).rgb
              + texture2D(image, coord + stepUV * vec2(1.,-1.)).rgb
              + texture2D(image, coord + stepUV * vec2(-1.,1.)).rgb
              + texture2D(image, coord + stepUV * vec2(-1.,-1.)).rgb;
    gl_FragColor = vec4(mix(texture2D(fine, coord).rgb, .25*wide, .66), 1.);
  }
`;

const lens = radiance + `
  varying vec2 coord;
  uniform sampler2D image, depthTex;
  uniform vec2 pixel;
  uniform vec4 focus;
  float blurSize(vec2 uv) {
    float z = texture2D(depthTex, uv).x;
    float invDist = (1.-z) / focus.x + z / focus.y;
    return clamp((.91 - invDist * focus.z) * 1.66 * focus.w, 0., 1.5);
  }
`;

// Premultiplication keeps a foreground silhouette out of the bright background.
const defocusMask = lens + `
  vec4 sampleBackground(vec2 offset) {
    vec2 uv = coord + pixel*offset;
    float a = smoothstep(.04, .18, blurSize(uv));
    return vec4(clean(texture2D(image, uv).rgb) * a, a);
  }
  void main() {
    gl_FragColor = .25 * (
       sampleBackground(vec2(-1.,-1.)) + sampleBackground(vec2(-1., 1.))
     + sampleBackground(vec2( 1.,-1.)) + sampleBackground(vec2( 1., 1.)));
  }
`;

// A six-bladed iris approximated by three line convolutions, covering
// 343 sub-samples per blurred texel with 21 bilinear taps.
const defocus = `
  varying vec2 coord;
  uniform sampler2D image;
  uniform vec2 radius;
  void main() {
    vec4 c = texture2D(image, coord);
    for (int i=1; i<=3; i++) {
      c += texture2D(image, coord + float(i)*radius);
      c += texture2D(image, coord - float(i)*radius);
    }
    gl_FragColor = c / 7.;
  }
`;

const finish = lens + `
  uniform sampler2D glow, blurred, occlusion;
  uniform vec4 hit;
  uniform vec3 grade;
  uniform vec2 ending;
  uniform float seed, shade, backdrop;
  const vec3 weights = vec3(.2126, .7152, .0722);
  float luma(vec3 c) {
    float x = dot(clean(c), weights);
    return x / (.24+x);
  }

  // Follow the local edge tangent. Take longer samples only on silhouettes.
  vec3 antialias() {
    vec3 center = clean(texture2D(image, coord).rgb);
    vec2 o = pixel * .91;
    float a = luma(texture2D(image, coord - o).rgb);
    float b = luma(texture2D(image, coord + vec2(o.x,-o.y)).rgb);
    float c = luma(texture2D(image, coord + vec2(-o.x,o.y)).rgb);
    float d = luma(texture2D(image, coord + o).rgb);
    float middle = luma(center);
    float high = max(max(a,b), max(c,d));
    float low = min(min(a,b), min(c,d));
    if (max(high,middle)-min(low,middle) < max(.052, high*.135)) return center;
    vec2 dir = vec2(c+d-a-b, a+c-b-d);
    float norm = min(abs(dir.x),abs(dir.y)) + max(.014,(a+b+c+d)*.03125);
    vec2 delta = clamp(dir/norm, -8., 8.) * pixel;
    vec3 nearPair = .5 * (texture2D(image, coord + delta * .167).rgb
                        + texture2D(image, coord - delta * .167).rgb);
    vec3 fullPair = .5 * nearPair + .25 * (texture2D(image, coord + delta*.5).rgb
                                        + texture2D(image, coord - delta*.5).rgb);
    float check = luma(fullPair);
    return clean((check < min(low,middle) || check > max(high,middle)) ? nearPair : fullPair);
  }

  void main() {
    vec2 r = (coord-.5)*2.;
    float rim = smoothstep(.18,1.85,dot(r,r));
    vec3 color = max(antialias(), 0.);
    if (shade > 0.) {
      vec2 ao = texture2D(occlusion,coord).xy;
      float z = texture2D(depthTex,coord).x;
      float inv = (1.-z) / focus.x + z / focus.y;
      float keep = 1.-smoothstep(.017,.07,abs(1.-ao.y*inv));
      float amount = min(.55,shade*ao.x)*keep;
      color *= 1.-vec3(.92,1.,1.04)*amount;
    }
    if (focus.z > 0.) {
      float coc = blurSize(coord);
      vec4 soft = texture2D(blurred, coord);
      float amount = smoothstep(.0,.46,coc)*smoothstep(.0,.2,soft.a);
      vec3 defocused = soft.rgb/max(.001,soft.a);
      if (backdrop > 0.) {
        amount *= backdrop;
        defocused = defocused*.91 + vec3(.018,.018,.027);
      }
      color = mix(color, defocused, amount);
    }
    color += texture2D(glow, coord).rgb * grade.x;
    color *= (1. - .33 * rim) * (1. + .21 * hit.x + .055 * hit.y);
    gl_FragColor = vec4(color, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    color = gl_FragColor.rgb;

    // Lift deep ink slightly toward blue. Leave ivory nearly neutral.
    float light = dot(color, weights);
    // Keep the sunlit gold on the crown. Only the room loses its warmth
    // as the last person leaves. A defeat shifts the shadows toward ash.
    float mid = 1.-.78*smoothstep(.54,.93,light);
    color = mix(vec3(light), color, grade.y - dot(ending,vec2(.41,.29))*mid);
    color += mid * (ending.x*vec3(-.025,.003,.042)
                  + ending.y*vec3(.019,.003,-.009));
    color += vec3(.009,.014,.028) * (1.-smoothstep(.01,.32,light));
    color *= vec3(1.-.015*grade.z,1.,1.+.025*grade.z);
    color += vec3(.045,.024,.008) * hit.x;
    color = mix(color,vec3(.94,.068,.04),rim * (.45 * hit.y + hit.w));
    color = mix(color,vec3(1.,.966,.86),hit.z);
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy + seed, vec2(.067111,.005838))));
    color += (grain-.5)*.007;
    gl_FragColor = vec4(color,1.);
  }
`;

export function init(ctx) {
  const { renderer, scene, camera, state } = ctx;
  const query = new URLSearchParams(location.search);
  const hdr = renderer.extensions.has('EXT_color_buffer_float') ||
              renderer.extensions.has('EXT_color_buffer_half_float');
  if (!hdr || query.get('post') === '0') {
    return { target: null, render: () => renderer.render(scene, camera), update() {}, dispose() {} };
  }
  const buffers = [], materials = [];
  const viewport = new T.Vector2();
  const pixel = new T.Vector2();
  const focus = new T.Vector4();
  const hit = new T.Vector4();
  const grade = new T.Vector3(.16, 1.045, 0);
  const ending = new T.Vector2();
  const shade = query.has('ao') ? Number(query.get('ao')) : 1.35;
  function buffer(scale, depth = false) {
    const b = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter,
      depthBuffer: depth, stencilBuffer: false,
    });
    if (depth) b.depthTexture = new T.DepthTexture(1, 1);
    buffers.push([b, scale]);
    return b;
  }
  const target = buffer(1, true);
  const mips = [4, 8, 16, 32].map(s => buffer(s));
  const halos = [4, 8, 16].map(s => buffer(s));
  const mask = buffer(4);
  const soft = buffer(4);
  const rawAO = buffer(2);
  const contact = buffer(2);

  const triangle = new T.BufferGeometry();
  triangle.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0],3));
  const screenCamera = new T.Camera();
  function pass(name, fragmentShader, params, toneMapped = false) {
    const uniforms = {};
    for (const key in params) uniforms[key] = { value: params[key] };
    const material = new T.ShaderMaterial({
      name, vertexShader, fragmentShader, uniforms, toneMapped,
      depthTest:false, depthWrite:false,
    });
    materials.push(material);
    return material;
  }
  const source = { image:target.texture, depthTex:target.depthTexture, pixel, focus };
  const down = pass('BloomExtract', downsample, {image:null, stepUV:new T.Vector2(), extract:false});
  const up = pass('BloomSpread', upsample, {image:null, fine:null, stepUV:new T.Vector2()});
  const cut = pass('FocusMask', defocusMask, source);
  const disc = pass('FocusDisc', defocus, {image:mask.texture, radius:new T.Vector2()});
  const ao = pass('Contact', ambient, {...source, slope:new T.Vector2()});
  const denoise = pass('ContactDenoise', bilateral, {image:rawAO.texture, stepUV:new T.Vector2()});
  const output = pass('Display', finish, {
    ...source, glow:halos[0].texture, blurred:null, occlusion:null,
    shade, hit, grade, ending, seed:0, backdrop:0,
  }, true);
  const quad = new T.Mesh(triangle, output);
  quad.frustumCulled = false;
  function draw(material, dest) {
    quad.material = material;
    renderer.setRenderTarget(dest);
    renderer.render(quad, screenCamera);
  }

  let given = 0, taken = 0;
  const listeners = [
    ctx.on('hit', e => {
      const force = Math.min(1, .52 + (e.damage || 0) * .021);
      if (e.target === 'boss') taken = Math.max(taken, force);
      else given = Math.max(given, force);
    }),
    ctx.on('duel', () => { given = taken = 0; }),
  ];
  function update(dt) {
    given = Math.max(0, given - 5.35*dt);
    taken = Math.max(0, taken - 2.7*dt);
  }

  function render() {
    renderer.getDrawingBufferSize(viewport);
    const {x:w,y:h} = viewport;
    if (!w || !h) return;
    if (target.width !== w || target.height !== h) {
      for (const [b,scale] of buffers) b.setSize(Math.ceil(w/scale), Math.ceil(h/scale));
    }
    pixel.set(1/w,1/h);
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);

    let src = target;
    for (let i=0;i<mips.length;i++) {
      const u = down.uniforms;
      u.image.value = src.texture;
      u.extract.value = !i;
      const stride = i ? .75 : 1;
      u.stepUV.value.set(stride/src.width,stride/src.height);
      draw(down, mips[i]);
      src = mips[i];
    }
    for (let i=halos.length-1;i>=0;i--) {
      const u = up.uniforms;
      u.image.value = src.texture;
      u.fine.value = mips[i].texture;
      u.stepUV.value.set(.86/src.width,.86/src.height);
      draw(up, halos[i]);
      src = halos[i];
    }

    const aperture = Math.max(0,Math.min(3,ctx.aperture ?? 1));
    const distance = aperture && ctx.focusDistance > 0 ? ctx.focusDistance : 0;
    focus.set(camera.near,camera.far,distance,aperture);
    const activeAO = shade > 0 && (ctx.graphics?.mode !== 'Performance' || ctx.photo?.active);
    output.uniforms.shade.value = activeAO ? shade : 0;
    output.uniforms.occlusion.value = activeAO ? contact.texture : halos[0].texture;
    if (activeAO) {
      const proj = camera.projectionMatrix.elements;
      ao.uniforms.slope.value.set(1/proj[0], 1/proj[5]);
      denoise.uniforms.stepUV.value.set(1/rawAO.width, 1/rawAO.height);
      draw(ao,rawAO);
      draw(denoise,contact);
    }
    const battle = state.mode === 'fight' || state.mode === 'pause';
    const background = battle && ctx.focusDistance === 0 && state.enemy &&
      !ctx.photo?.active && ctx.graphics?.mode !== 'Performance';
    if (background) {
      // Keep the entire duel in focus. A single low-pass filter softens the
      // very fine gilded lattice only when it is well past both characters.
      const p = camera.position, e = state.enemy;
      const d = Math.hypot(e.x-p.x,1.05-p.y,e.z-p.z);
      focus.z = .91 * Math.max(14,d+2);
      focus.w = .48;
      draw(cut, mask);
    } else if (distance) {
      const r = Math.min(2,aperture) * .002;
      const x = r*h/w;
      draw(cut, mask);
      disc.uniforms.image.value = mask.texture;
      disc.uniforms.radius.value.set(x, 0);
      draw(disc, soft);
      disc.uniforms.image.value = soft.texture;
      disc.uniforms.radius.value.set(.5*x, .866*r);
      draw(disc, mask);
      disc.uniforms.image.value = mask.texture;
      disc.uniforms.radius.value.set(-.5*x, .866*r);
      draw(disc, soft);
    }
    output.uniforms.blurred.value = background ? mask.texture : distance ? soft.texture : halos[0].texture;
    output.uniforms.backdrop.value = background ? .78 : 0;
    output.uniforms.seed.value = Math.floor(state.time * 18) % 89;

    const health = state.boss.hp / Math.max(1,state.boss.maxHp);
    const danger = state.mode === 'fight' && health < .25 ?
      (1-health*4) * (.075 + .035 * Math.sin(state.time*7)) : 0;
    let flash = ctx.flash || 0;
    if (state.mode === 'transform') {
      const t = state.modeTime - .5 * state.modeDuration;
      const a = t < 0 ? t/.047 : t/.096;
      flash = Math.max(flash, .94*Math.max(0,1-a*a)**2);
    }
    grade.z = state.phase === 2 ? 1 : 0;
    const t = state.modeTime;
    ending.set(
      state.mode === 'win' ? T.MathUtils.smoothstep(t,.16,2.56) : 0,
      state.mode === 'defeat' && t < 1.4 ? T.MathUtils.smoothstep(t,.14,1.25) : 0
    );
    const reduce = state.reduceFX;
    hit.set(reduce ? 0 : given, reduce ? .38*taken : taken,
      Math.min(1,flash)*(reduce ? .2 : 1), danger);
    draw(output,null);
  }
  // Which passes run depends on the scene. Draw each of them once early.
  function rehearse() {
    for (const [material, dest, image] of [
      [down,mips[0],target], [up,halos[2],mips[3]], [ao,rawAO], [denoise,contact],
      [cut,mask], [disc,soft,mask], [output,null]
    ]) {
      if (image) material.uniforms.image.value = image.texture;
      draw(material, dest);
    }
  }
  function dispose() {
    for (const cancel of listeners) cancel?.();
    for (const [b] of buffers) b.dispose();
    for (const material of materials) material.dispose();
    triangle.dispose();
  }
  return {target, update, render, rehearse, dispose};
}
