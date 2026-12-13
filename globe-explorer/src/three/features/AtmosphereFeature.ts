import {Mesh, SphereGeometry} from 'three/webgpu';
import {Object3DFeature} from '@vladkrutenyuk/three-kvy-core';
import {GLOBE_RADIUS} from '../../lib/constants.ts';
import {createRimGlowMaterial} from '../shaders/atmosphereShader.ts';
import type {CoreContext} from '@vladkrutenyuk/three-kvy-core';
import type {GlobeModules} from '../types.ts';

export class AtmosphereFeature extends Object3DFeature<GlobeModules> {
  protected useCtx(_ctx: CoreContext<GlobeModules>) {
    const geometry = new SphereGeometry(GLOBE_RADIUS * 1.2, 128, 96);
    const material = createRimGlowMaterial();

    const mesh = new Mesh(geometry, material);
    mesh.renderOrder = -1;
    this.object.add(mesh);

    return () => {
      this.object.remove(mesh);
      geometry.dispose();
      material.dispose();
    };
  }
}
