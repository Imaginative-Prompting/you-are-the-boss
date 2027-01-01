/**
 * Same picture, less work per pixel: changes to three.js' own shader chunks. Must load before the first
 * material is built.
 *
 * The soft shadow of the key light reads the shadow map 16 times for every lit pixel on screen, although
 * nearly all of them are either fully lit or fully in shadow. The four inner and the four outermost of those
 * reads settle that. Only where they disagree, at the edge of a shadow, are the other eight read too, and
 * then the sum is the same one three.js makes.
 */
import * as THREE from 'three';

const chunk = THREE.ShaderChunk.shadowmap_pars_fragment;
const FROM = /(uv -= f \* texelSize;)\s*shadow = \([\s\S]*?\) \* \( 1\.0 \/ 9\.0 \);/;

const at = (x, y) => `texture2DCompare( shadowMap, uv + vec2( ${x}, ${y} ), shadowCoord.z )`;

if (chunk && !chunk.includes('edgeSum') && FROM.test(chunk)) {
  THREE.ShaderChunk.shadowmap_pars_fragment = chunk.replace(
    FROM,
    (_, head) => `${head}
      float inner = texture2DCompare( shadowMap, uv, shadowCoord.z ) + ${at('dx', '0.0')} + ${at('0.0', 'dy')} + ${at('dx', 'dy')};
      float c00 = ${at('-dx', '-dy')};
      float c10 = ${at('2.0 * dx', '-dy')};
      float c01 = ${at('-dx', '2.0 * dy')};
      float c11 = ${at('2.0 * dx', '2.0 * dy')};
      float edgeSum = inner + c00 + c10 + c01 + c11;
      if ( edgeSum < 0.5 ) {
        shadow = 0.0;
      } else if ( edgeSum > 7.5 ) {
        shadow = 1.0;
      } else {
        shadow = (
          inner +
          mix( ${at('-dx', '0.0')}, ${at('2.0 * dx', '0.0')}, f.x ) +
          mix( ${at('-dx', 'dy')}, ${at('2.0 * dx', 'dy')}, f.x ) +
          mix( ${at('0.0', '-dy')}, ${at('0.0', '2.0 * dy')}, f.y ) +
          mix( ${at('dx', '-dy')}, ${at('dx', '2.0 * dy')}, f.y ) +
          mix( mix( c00, c10, f.x ), mix( c01, c11, f.x ), f.y )
        ) * ( 1.0 / 9.0 );
      }`
  );
}

/*
 * Lights that are off, out of reach, behind the surface or in full shadow add exactly nothing: every term of the
 * lighting formula is multiplied by the light's color and by its angle to the surface. So the formula (the most
 * expensive part of a lit pixel) isn't run for them.
 */
const lights = THREE.ShaderChunk.lights_fragment_begin;
if (lights && !lights.includes('directLight.color != vec3')) {
  THREE.ShaderChunk.lights_fragment_begin = lights.replace(
    /(\n[ \t]*)RE_Direct\( directLight,/g,
    '$1if ( directLight.color != vec3( 0.0 ) ) RE_Direct( directLight,'
  );
}
const physical = THREE.ShaderChunk.lights_physical_pars_fragment;
const IRRADIANCE = 'vec3 irradiance = dotNL * directLight.color;';
if (physical && physical.split(IRRADIANCE).length === 2) {
  THREE.ShaderChunk.lights_physical_pars_fragment = physical.replace(
    IRRADIANCE,
    `${IRRADIANCE}
	#ifndef USE_CLEARCOAT
		if ( irradiance == vec3( 0.0 ) ) return;
	#endif`
  );
}
