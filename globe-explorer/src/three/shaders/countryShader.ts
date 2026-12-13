import {MeshBasicNodeMaterial} from 'three/webgpu';
import {color, uniform} from 'three/tsl';

// The polygons handle picking and a faint animated highlight between dots.
export function createCountryMaterial() {
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  });
  const hoverFactor = uniform(0);
  const selectFactor = uniform(0);
  material.colorNode = color(0x65ffe1);
  material.opacityNode = hoverFactor.mul(0.045).add(selectFactor.mul(0.04));
  return {material, hoverFactor, selectFactor};
}
