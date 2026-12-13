import {
  AdditiveBlending,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshBasicNodeMaterial,
  PlaneGeometry,
  Vector2,
  Vector3,
} from 'three/webgpu';
import {
  attribute,
  exp,
  positionGeometry,
  sin,
  time,
  uniform,
  uv,
  varying,
  vec4,
} from 'three/tsl';
import {Object3DFeature} from '@vladkrutenyuk/three-kvy-core';
import {CAMERA_FOV, DEG2RAD} from '../../lib/constants.ts';
import {createDustMap} from './galacticDust.ts';
import type {CoreContext} from '@vladkrutenyuk/three-kvy-core';
import type {GlobeModules} from '../types.ts';

const STARFIELD_SEED = 0x51a7f1d;
const MAX_STARS = 9600;
// Sample depths vary the frequency of the glimmer.
const NEAR_STARS = 345;
const FAR_STARS = 385;
const HALF_HEIGHT = Math.tan((CAMERA_FOV * DEG2RAD) / 2);
const OVERSCAN = 1.14;

export function visibleStarCount(width: number, height: number) {
  return Math.min(
    MAX_STARS,
    Math.max(1050, Math.round((width * height) / 215)),
  );
}

export interface StarfieldAttributes {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
}

export function buildStarfieldAttributes(
  count: number,
  radius: number,
  radiusVariance: number,
  seed: number = STARFIELD_SEED,
): StarfieldAttributes {
  const random = createRng(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const cool = new Color(0x85b4ff);
  const neutral = new Color(0xf0f6ff);
  const warm = new Color(0xffd6ad);
  const color = new Color();
  const ray = new Vector3();

  for (let i = 0; i < count; i++) {
    // Sample the camera's visible cone instead of scattering stars across 4π.
    // Pixel offsets keep individual stars round on wide and narrow screens.
    const x = random() * 2 - 1;
    const clustered = random() < 0.3;
    const y = clustered
      ? x * 0.72 + (random() + random() - 1) * 0.45
      : random() * 2 - 1;
    const depth = random();
    ray
      .set(x * HALF_HEIGHT * OVERSCAN, y * HALF_HEIGHT * OVERSCAN, -1)
      .setLength(radius + depth * radiusVariance)
      .toArray(positions, 3 * i);

    const shine = Math.pow(random(), 5) * (clustered ? 0.53 : 1);
    const tint = random();
    color.copy(cool).lerp(neutral, Math.min(1, tint * 1.5));
    if (tint > 0.9) color.lerp(warm, (tint - 0.9) * 10);
    color.multiplyScalar(0.032 + 0.95 * shine).toArray(colors, 3 * i);
    sizes[i] = 0.46 + 0.38 * shine + 0.89 * Math.pow(shine, 16);
  }
  return {positions, colors, sizes};
}

export class StarfieldFeature extends Object3DFeature<GlobeModules> {
  protected useCtx(ctx: CoreContext<GlobeModules>) {
    const sky = new Group();
    this.object.add(sky);
    const map = createDustMap(createRng(STARFIELD_SEED));
    const plane = new PlaneGeometry();
    const cloud = new Mesh(
      plane,
      new MeshBasicNodeMaterial({
        map,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    // Draw both layers at the far clip plane. Camera motion cannot shift
    // the sky, and the globe still occludes it through the depth buffer.
    cloud.material.vertexNode = vec4(
      positionGeometry.xy.mul(2 * OVERSCAN),
      1,
      1,
    );
    cloud.frustumCulled = false;
    cloud.renderOrder = -21;
    sky.add(cloud);

    const {positions, colors, sizes} = buildStarfieldAttributes(
      MAX_STARS,
      NEAR_STARS,
      FAR_STARS - NEAR_STARS,
    );
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(plane.index);
    geometry.setAttribute('position', plane.attributes.position);
    geometry.setAttribute('uv', plane.attributes.uv);
    geometry.setAttribute('centre', new InstancedBufferAttribute(positions, 3));
    geometry.setAttribute('tint', new InstancedBufferAttribute(colors, 3));
    geometry.setAttribute('radius', new InstancedBufferAttribute(sizes, 1));

    const material = new MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const centre = attribute<'vec3'>('centre', 'vec3');
    const tint = attribute<'vec3'>('tint', 'vec3');
    const radius = attribute<'float'>('radius', 'float');
    const pixel = uniform(new Vector2());
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const shimmer = uniform(0);
    const depth = centre.z
      .add(FAR_STARS)
      .div(FAR_STARS - NEAR_STARS)
      .clamp(0, 1);
    const xy = centre.xy.div(centre.z.negate().mul(HALF_HEIGHT));
    const offset = positionGeometry.xy.mul(radius).mul(16).mul(pixel);
    material.vertexNode = vec4(xy.add(offset), 1, 1);
    const p = uv().sub(0.5).mul(16);
    const r2 = p.dot(p);
    const core = exp(r2.mul(-1.7));
    const brightness = radius.smoothstep(0.72, 1.55);
    const phase = centre.x.mul(2).add(time.mul(depth.add(0.6)));
    const pulse = sin(phase).mul(shimmer).mul(brightness).add(1);
    const bright = varying(brightness);
    const halo = exp(r2.mul(-0.085)).mul(0.11);
    const rays = exp(p.x.mul(p.y).abs().mul(-3).sub(r2.mul(0.11))).mul(0.25);
    material.colorNode = varying(tint.mul(pulse)).mul(
      core.add(halo.add(rays).mul(bright)),
    );
    const stars = new Mesh(geometry, material);
    stars.frustumCulled = false;
    stars.renderOrder = -20;
    sky.add(stars);

    const {three} = ctx;
    const resize = () => {
      const w = three.container?.clientWidth || 1;
      const h = three.container?.clientHeight || 1;
      pixel.value.set(2 / w, 2 / h);
      geometry.instanceCount = visibleStarCount(w, h);
    };
    const updateMotion = () => {
      shimmer.value = motion.matches ? 0 : 0.18;
    };
    resize();
    updateMotion();
    motion.addEventListener('change', updateMotion);
    three.on('mount', resize);
    three.on('resize', resize);
    return () => {
      three.off('mount', resize);
      three.off('resize', resize);
      motion.removeEventListener('change', updateMotion);
      this.object.remove(sky);
      geometry.dispose();
      material.dispose();
      cloud.material.dispose();
      plane.dispose();
      map.dispose();
    };
  }
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
