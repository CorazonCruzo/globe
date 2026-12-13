import {
  AdditiveBlending,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  SpriteNodeMaterial,
} from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  cameraViewMatrix,
  exp,
  float,
  mix,
  normalize,
  uniform,
  uv,
  varying,
  vec3,
  vec4,
} from 'three/tsl';
import {Object3DFeature} from '@vladkrutenyuk/three-kvy-core';
import {COUNTRY_RADIUS} from '../../lib/constants.ts';
import {buildLandSamples} from '../data/land.ts';
import type {CoreContext} from '@vladkrutenyuk/three-kvy-core';
import type {GlobeModules} from '../types.ts';

// One camera-facing quad per sample. Overlapping dots accumulate light along
// the limb, where a texture painted on a sphere would shrink to a sliver.
export class LandDotsFeature extends Object3DFeature<GlobeModules> {
  protected useCtx(ctx: CoreContext<GlobeModules>) {
    const {positions, powers, regions, ids} = buildLandSamples();
    const quad = new PlaneGeometry();
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(quad.index);
    geometry.setAttribute('position', quad.attributes.position);
    geometry.setAttribute('uv', quad.attributes.uv);
    geometry.setAttribute(
      'centre',
      new InstancedBufferAttribute(new Float32Array(positions), 3),
    );
    geometry.setAttribute(
      'power',
      new InstancedBufferAttribute(new Float32Array(powers), 1),
    );
    geometry.setAttribute(
      'region',
      new InstancedBufferAttribute(new Float32Array(regions), 1),
    );
    geometry.instanceCount = powers.length;
    const material = new SpriteNodeMaterial({
      blending: AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      transparent: true,
    });
    const centre = attribute<'vec3'>('centre', 'vec3');
    const power = attribute<'float'>('power', 'float');
    const region = attribute<'float'>('region', 'float');
    const selected = uniform(0);
    const hovered = uniform(0);
    const active = region.equal(selected);
    const normal = normalize(centre);
    const view = cameraViewMatrix.mul(vec4(normal, 0)).xyz;
    const depth = normal.dot(normalize(cameraPosition.sub(centre)));
    const light = view
      .dot(vec3(-0.34, 0.33, 0.2))
      .add(0.66)
      .max(0.14);
    const lighting = active.select(
      1.35,
      region.equal(hovered).select(1.12, light),
    );
    const brightness = power.mul(depth.mul(0.38).add(0.62)).mul(lighting);
    const tint = mix(
      vec3(167, 219, 368),
      vec3(83, 305, 240),
      float(active),
    ).div(255);
    material.positionNode = centre;
    material.scaleNode = depth
      .greaterThanEqual(0)
      .select(COUNTRY_RADIUS * 0.0135, 0);
    const offset = uv().mul(2).sub(1);
    // A soft tail keeps the tiny highlights visible between pixels on
    // low-density screens. Linear blending needs squared sRGB intensities.
    const profile = exp(offset.dot(offset).mul(-7.35));
    const intensity = tint.mul(brightness);
    material.colorNode = varying(intensity.mul(intensity)).mul(profile);
    const dots = new Mesh(geometry, material);
    dots.frustumCulled = false;
    dots.renderOrder = 3;
    this.object.add(dots);
    const state = ctx.modules.countryState;
    const update = () => {
      selected.value = ids.get(state.selectedCode ?? '') ?? 0;
      hovered.value = ids.get(state.hoveredCode ?? '') ?? 0;
    };
    ctx.three.on('renderbefore', update);
    return () => {
      ctx.three.off('renderbefore', update);
      this.object.remove(dots);
      geometry.dispose();
      material.dispose();
    };
  }
}
