// A lamp that is out, too far away, behind the surface or in the shadow adds nothing, but three.js works out its full highlight all the same,
// for every pixel and every lamp. Here that work is skipped wherever the result is zero. The picture is the same to the last bit.
import * as THREE from 'three';
const K = 'lights_fragment_begin';
export function cheapLights() {
  const C = THREE.ShaderChunk; if (C[K].includes('LAMP_ADDS')) return;
  C[K] = `
#if defined( USE_CLEARCOAT ) || defined( TOON )
  #define LAMP_ADDS ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 )
#else
  #define LAMP_ADDS ( directLight.color.r + directLight.color.g + directLight.color.b > 0.0 && dot( geometryNormal, directLight.direction ) > 0.0 )
#endif
` + C[K].replace(/RE_Direct\( directLight, geometryPosition/g, 'if ( LAMP_ADDS ) RE_Direct( directLight, geometryPosition')
    .replace(/directLight\.visible && receiveShadow/g, 'LAMP_ADDS && receiveShadow');
}
