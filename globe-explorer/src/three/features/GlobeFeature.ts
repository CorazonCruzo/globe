import {Mesh, MeshBasicNodeMaterial, SphereGeometry} from 'three/webgpu';
import {Object3DFeature} from '@vladkrutenyuk/three-kvy-core';
import {GLOBE_RADIUS} from '../../lib/constants.ts';
import {createOceanColorNode} from '../shaders/oceanShader.ts';
import {updateSunDirection} from '../shaders/sunUniform.ts';
import type {CoreContext} from '@vladkrutenyuk/three-kvy-core';
import type {GlobeModules} from '../types.ts';

export class GlobeFeature extends Object3DFeature<GlobeModules> {
  protected useCtx(ctx: CoreContext<GlobeModules>) {
    const geometry = new SphereGeometry(GLOBE_RADIUS, 128, 96);
    const material = new MeshBasicNodeMaterial();
    material.colorNode = createOceanColorNode();
    const sphere = new Mesh(geometry, material);
    this.object.add(sphere);
    ctx.three.on('renderbefore', updateSunDirection);
    return () => {
      ctx.three.off('renderbefore', updateSunDirection);
      this.object.remove(sphere);
      geometry.dispose();
      material.dispose();
    };
  }
}
