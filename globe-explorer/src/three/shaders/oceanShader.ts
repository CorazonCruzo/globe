import {
  asin,
  atan,
  cameraPosition,
  color,
  float,
  fwidth,
  mix,
  normalView,
  normalize,
  positionWorld,
  vec2,
  vec3,
} from 'three/tsl';
import {sunDirUniform} from './sunUniform.ts';

const direction = normalize(positionWorld);
const viewDir = normalize(cameraPosition.sub(positionWorld));
const sunFacing = direction.dot(sunDirUniform);
const facing = direction.dot(viewDir).clamp(0, 1);
const geo = vec2(
  atan(direction.x, direction.z)
    .div(2 * Math.PI)
    .add(0.5),
  asin(direction.y.clamp(-1, 1)).div(Math.PI).add(0.5),
);
function graticule() {
  const lines = geo.mul(vec2(24, 12));
  const distance = lines.add(0.5).fract().sub(0.5).abs();
  const pixels = distance.div(fwidth(lines).max(0.00001));
  return pixels.x
    .min(pixels.y)
    .smoothstep(0.0, 1.1)
    .oneMinus()
    .mul(facing.smoothstep(0.03, 0.25));
}

export function createOceanColorNode() {
  const radius = float(1).sub(facing.mul(facing)).sqrt();
  const lift = normalView
    .dot(vec3(-0.7, 0.75, 0))
    .add(0.88)
    .clamp(0.1, 1);
  const day = sunFacing.smoothstep(-0.12, 0.16);
  const centre = mix(color(0x111b3e), color(0x12204d), day);
  const sea = mix(centre, color(0x193878), radius.mul(radius).mul(0.91));
  const lit = mix(color(0x0e1831), sea, lift);
  const haze = color(0x2855c5).mul(radius.smoothstep(0.969, 1)).mul(lift);
  const edge = color(0x79b3ff).mul(radius.smoothstep(0.993, 1)).mul(lift);
  return lit
    .add(haze)
    .add(edge)
    .add(color(0x5475bd).mul(graticule()).mul(0.16));
}
