// Contact shading from linear depth. Nearest-sided plane derivatives keep
// the normal of a finger separate from a distant window directly behind it.
export const ambient = `
  varying vec2 coord;
  uniform sampler2D depthTex;
  uniform vec4 focus;
  uniform vec2 pixel, slope;
  vec3 viewAt(vec2 uv) {
    float t = texture2D(depthTex, uv).x;
    float d = focus.x * focus.y / mix(focus.y, focus.x, t);
    return d * vec3((uv*2.-1.)*slope, -1.);
  }
  vec3 tangent(vec3 p, vec2 uv, vec2 axis) {
    vec3 a = viewAt(uv + axis) - p;
    vec3 b = p - viewAt(uv - axis);
    return abs(a.z) < abs(b.z) ? a : b;
  }
  void main() {
    vec2 uv = (floor(coord/pixel)+.5)*pixel;
    vec3 p = viewAt(uv);
    float dist = -p.z;
    if (dist > 30.) {
      gl_FragColor = vec4(0., dist, 0., 1.);
      return;
    }
    vec3 u = tangent(p, uv, vec2(pixel.x, 0.));
    vec3 v = tangent(p, uv, vec2(0., pixel.y));
    vec3 n = normalize(cross(u,v));
    float radius = min(.47, .094+.029*dist);
    float falloff = 1./(radius*radius);
    vec2 scale = min(radius/dist, .24*slope.y)*.5/slope;
    float seed = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.067111,.005838))));
    float angle = seed * 6.2831853;
    vec2 dir = vec2(cos(angle),sin(angle));
    float shadow = 0.;
    for (int i=0; i<12; ++i) {
      float q = (float(i) + .5) / 12.;
      vec2 offset = dir * scale * (.012 + q*(.25+.73*q));
      vec2 tap = uv + floor(offset/pixel+.5)*pixel;
      vec3 s = viewAt(tap) - p;
      float d = dot(s,s);
      float mask = max(0.,1.-d*falloff);
      shadow += max(0.,dot(s,n)*inversesqrt(d+.000007)-.10)*mask;
      dir = mat2(-.737369, .67549, -.67549, -.737369)*dir;
    }
    gl_FragColor = vec4(shadow/12., dist, 0., 1.);
  }
`;

// Preserve occlusion at a local depth, suppress grain and discard the back
// plane of a silhouette. The green channel carries view distance for upsampling.
export const bilateral = `
  varying vec2 coord;
  uniform sampler2D image;
  uniform vec2 stepUV;
  void main() {
    vec2 center = texture2D(image,coord).xy;
    float falloff = 1./(.018 + center.y*.0095);
    float acc = 0.;
    float support = 0.;
    for (int y=-1; y<=1; ++y) {
      for (int x=-1; x<=1; ++x) {
        vec2 offset = vec2(float(x),float(y));
        vec2 neighbor = texture2D(image,coord+stepUV*offset).xy;
        float delta = (neighbor.y-center.y)*falloff;
        float weight = (1.-dot(offset,offset)*.208)/(1.+delta*delta);
        acc += neighbor.x*weight;
        support += weight;
      }
    }
    gl_FragColor = vec4(acc/support,center.y,0.,1.);
  }
`;
