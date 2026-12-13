import {DataTexture, LinearFilter, SRGBColorSpace} from 'three/webgpu';
import {SimplexNoise} from 'three/addons/math/SimplexNoise.js';

// Bake the cloud once. The fine grain and dust lanes share the same diagonal
// as the denser strip of distant stars, with no per-frame noise evaluation.
export function createDustMap(random: () => number) {
  const noise = new SimplexNoise({random});
  const w = 768,
    h = 448;
  const pixels = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) {
    const y = j / h - 0.5;
    // Leave a dark margin where the mobile canvas meets the toolbar.
    const edge = Math.max(0, Math.min(1, (0.43 - Math.abs(y)) * 10));
    for (let i = 0; i < w; i++) {
      const x = i / w - 0.5;
      const bend = noise.noise(3 * x, 2 * y + 7);
      const distance = y - 0.72 * x - 0.065 * bend;
      let cloud = 0;
      let amplitude = 0.5;
      for (let f = 5; f < 500; f *= 2.07) {
        cloud += amplitude * noise.noise(f * x, f * y * 0.8);
        amplitude *= 0.67;
      }
      const lane = distance + 0.065 * cloud;
      const band = Math.exp(-lane * lane * 32);
      const filaments =
        Math.exp(-Math.abs(lane) * 10) * Math.max(0, cloud + 0.46);
      const grain = Math.pow(random(), 16);
      const dust =
        edge *
        Math.min(
          2.25,
          Math.max(
            0,
            band * (0.24 + cloud * 0.17 + grain * 0.38) +
              filaments * (0.85 + 0.46 * random()),
          ),
        );
      const violet = 0.5 + noise.noise(4 * x + 2, 4 * y) * 0.5;
      const index = (j * w + i) * 4;
      pixels[index] = dust * (19 + violet * 42);
      pixels[index + 1] = dust * (57 - violet * 19);
      pixels[index + 2] = dust * 109;
      pixels[index + 3] = 255;
    }
  }
  const map = new DataTexture(pixels, w, h);
  map.colorSpace = SRGBColorSpace;
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
