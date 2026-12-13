import {AdditiveBlending, BackSide, MeshBasicNodeMaterial} from 'three/webgpu';
import {
  cameraPosition,
  color,
  exp,
  normalView,
  normalize,
  positionWorld,
  vec3,
} from 'three/tsl';
import {COUNTRY_RADIUS} from '../../lib/constants.ts';

export function createRimGlowMaterial() {
  const material = new MeshBasicNodeMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  // Distance from the globe centre to the viewing ray. The halo follows the
  // silhouette through zoom and camera offsets, including the mobile view.
  const ray = normalize(positionWorld.sub(cameraPosition));
  const height = cameraPosition
    .cross(ray)
    .length()
    .div(COUNTRY_RADIUS)
    .sub(1)
    .max(0);
  const lift = normalView
    .dot(vec3(0.55, -0.7, 0))
    .add(0.5)
    .clamp(0.14, 0.93);
  const halo = color(0x234698).mul(exp(height.mul(-22)));
  const rim = color(0x91c3ff).mul(exp(height.mul(-390)));
  material.colorNode = halo
    .add(rim)
    .mul(lift)
    .mul(height.smoothstep(0.12, 0.196).oneMinus());
  return material;
}
