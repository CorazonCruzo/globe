import {describe, expect, it} from 'vitest';
import {CAMERA_FOV, DEG2RAD} from '../../lib/constants.ts';
import {
  buildStarfieldAttributes,
  visibleStarCount,
} from './StarfieldFeature.ts';

describe('buildStarfieldAttributes', () => {
  it('builds deterministic star positions and colors for a given seed', () => {
    const a = buildStarfieldAttributes(12, 80, 10, 12345);
    const b = buildStarfieldAttributes(12, 80, 10, 12345);

    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.colors)).toEqual(Array.from(b.colors));
    expect(Array.from(a.sizes)).toEqual(Array.from(b.sizes));
  });

  it('keeps stars within the configured shell radius', () => {
    const radius = 80;
    const variance = 10;
    const {positions} = buildStarfieldAttributes(24, radius, variance, 7);

    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const z = positions[i + 2];
      const length = Math.sqrt(x * x + y * y + z * z);
      expect(length).toBeGreaterThanOrEqual(radius);
      expect(length).toBeLessThanOrEqual(radius + variance);
    }
  });

  it('generates non-black subtle star colors', () => {
    const {colors} = buildStarfieldAttributes(10, 80, 10, 99);

    for (let i = 0; i < colors.length; i += 3) {
      expect(colors[i]).toBeGreaterThan(0);
      expect(colors[i + 1]).toBeGreaterThan(0);
      expect(colors[i + 2]).toBeGreaterThan(0);
      expect(colors[i]).toBeLessThanOrEqual(1);
      expect(colors[i + 1]).toBeLessThanOrEqual(1);
      expect(colors[i + 2]).toBeLessThanOrEqual(1);
    }
  });
});

describe('sky coverage', () => {
  it('keeps most stars inside the narrow globe camera view', () => {
    const count = visibleStarCount(390, 464);
    const {positions, sizes} = buildStarfieldAttributes(count, 345, 40);
    const halfAngle = Math.tan((CAMERA_FOV * DEG2RAD) / 2);
    let visible = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const extent = -positions[i + 2] * halfAngle;
      if (
        Math.abs(positions[i]) < extent &&
        Math.abs(positions[i + 1]) < extent
      )
        visible++;
    }
    expect(visible).toBeGreaterThan(count * 0.7);
    expect(Math.min(...sizes)).toBeLessThan(0.5);
    expect(Math.max(...sizes)).toBeGreaterThan(1.3);
  });

  it('scales star density with the canvas and caps large screens', () => {
    const desktop = visibleStarCount(1440, 900);
    expect(desktop).toBeGreaterThan(visibleStarCount(390, 464));
    expect(visibleStarCount(3840, 2160)).toBe(visibleStarCount(7680, 4320));
  });
});
