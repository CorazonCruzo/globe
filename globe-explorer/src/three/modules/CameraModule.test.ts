import {describe, expect, it} from 'vitest';
import {CAMERA_FOV, CAMERA_INITIAL_DISTANCE} from '../../lib/constants.ts';
import {
  CameraModule,
  getFitDistanceForViewport,
  nearestAzimuth,
} from './CameraModule.ts';

describe('CameraModule', () => {
  it('travels across the date line without spinning a full turn', () => {
    const angle = (170 * Math.PI) / 180;
    expect(nearestAzimuth(angle, -angle)).toBeCloseTo(2 * Math.PI - angle);
    expect(nearestAzimuth(-angle, angle)).toBeCloseTo(angle - 2 * Math.PI);
    expect(nearestAzimuth(0.1, 1)).toBe(1);
  });

  it('can be instantiated', () => {
    const module = new CameraModule();
    expect(module).toBeDefined();
    expect(module.isCoreContextModule).toBe(true);
  });

  it('has flyTo method', () => {
    const module = new CameraModule();
    expect(typeof module.flyTo).toBe('function');
  });

  it('flyTo is safe to call without context (no-op)', () => {
    const module = new CameraModule();
    // Should not throw when controls are null
    expect(() => module.flyTo(40, -74)).not.toThrow();
  });

  it('computes a larger fit distance for narrow portrait screens', () => {
    const desktop = getFitDistanceForViewport(1440, 900, CAMERA_FOV);
    const mobile = getFitDistanceForViewport(390, 844, CAMERA_FOV);

    expect(desktop).toBeGreaterThanOrEqual(CAMERA_INITIAL_DISTANCE);
    expect(mobile).toBeGreaterThan(desktop);
  });
});
