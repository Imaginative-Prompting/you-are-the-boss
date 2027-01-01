import * as THREE from 'three';

// An analytic, linear HDR panorama. Tall breaks in the curtain wall, luminous
// ceiling coves and the horizon should remain legible in tiny polished bevels.
export function gildedInterior() {
  const width = 512, height = width / 2;
  const pixels = new Float32Array(width * height * 4);
  for (let i = 0; i < width; i++) {
    const a = ((i + 0.5) / width - 0.5) * Math.PI * 2;
    const sun = -Math.cos(a) * 0.355 - Math.sin(a) * 0.935;
    const ribs = Math.abs(Math.cos(8 * a));
    const gold = Math.abs(Math.sin(24 * a)) > 0.995;
    const panes = ribs < 0.12 ? 0.035 : ribs < 0.18 ? 0.28 : 1;
    for (let j = 0; j < height; j++) {
      const h = Math.sin(((j + 0.5) / height - 0.5) * Math.PI);
      const idx = (j * width + i) * 4;
      let warm = 0, cool = 0;
      if (h > 0.55) {
        // White skylight with warm annular accents.
        cool = h > 0.86 ? 1.22 : 0.068;
        warm = Math.abs(h - 0.75) < 0.014 || Math.abs(h - 0.92) < 0.007 ? 5.7 : 0.04;
      } else if (h > -0.1) {
        cool = panes * (0.74 + h) * (1.2 - sun * .45);
        warm = panes * Math.max(.04, 1 - h * 1.65) * (1 + 0.73 * sun);
        if (ribs < 0.02) warm = 3.5;
        if (Math.abs(h - .51) < .01) warm = 2.8;
        const d = Math.max(0, 1 - sun) + (h - .15) ** 2;
        warm += 22.0 / (1 + 1250 * d) * panes;
      } else {
        warm = .055 + (gold && h > -.88 ? .7 : 0);
        cool = .065 - h * .04;
      }
      pixels[idx] = warm + cool * .31;
      pixels[idx+1] = warm * .56 + cool * .57;
      pixels[idx+2] = warm * .24 + cool;
      pixels[idx+3] = 1;
    }
  }
  const texture = new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat,THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.name = 'Sunset and ceiling coves';
  texture.needsUpdate = true;
  return texture;
}

// The source above is convolved once by notes/pmrem.mjs. Its roughness levels
// are stored in Three's exact CubeUV layout. Horizontal
// differences and separate byte planes let gzip compress the smooth gradients.
async function prefiltered() {
  const response = await fetch(new URL('./env.bin',import.meta.url));
  if (!response.ok) throw Error('Missing light field');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const packed = new Uint8Array(await new Response(stream).arrayBuffer());
  const w = 384, h = 512, size = w*h;
  if (packed.length !== size*6) throw Error('Invalid light field');
  const pixels = new Uint16Array(size*4);
  for (let k=0;k<3;k++) {
    const low = 2*k*size, high = low+size;
    let previous = 0;
    for (let i=0;i<size;i++) {
      if (i%w===0) previous = 0;
      const difference = packed[i+low] | (packed[i+high]<<8);
      previous = (previous+difference)&65535;
      pixels[4*i+k] = previous;
    }
  }
  for (let i=3;i<pixels.length;i+=4) pixels[i] = 0x3c00;
  const result = new THREE.DataTexture(pixels,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
  result.name = 'Prefiltered sunset and ceiling coves';
  result.mapping = THREE.CubeUVReflectionMapping;
  result.colorSpace = THREE.LinearSRGBColorSpace;
  result.minFilter = result.magFilter = THREE.LinearFilter;
  result.needsUpdate = true;
  return result;
}

export async function lightField() {
  if (typeof DecompressionStream === 'function') {
    try { return await prefiltered(); }
    catch { /* Rebuild from the analytic light field if the cache is missing. */ }
  }
  return gildedInterior();
}
