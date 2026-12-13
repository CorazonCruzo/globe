import {describe, expect, it} from 'vitest';
import {COUNTRY_RADIUS} from '../../lib/constants.ts';
import {buildLandSamples} from './land.ts';

describe('portfolio globe samples', () => {
  it('keeps the same dots and brightness after rebuilding the scene', () => {
    const {positions, powers, regions, ids} = buildLandSamples();
    const next = buildLandSamples();
    expect(powers.length).toBe(47491);
    expect(positions.length).toBe(3 * powers.length);
    expect(regions.length).toBe(powers.length);
    expect(positions.every((v, i) => v === next.positions[i])).toBe(true);
    expect(powers.every((v, i) => v === next.powers[i] && v > 0)).toBe(true);
    expect(regions.every((id) => id > 0 && id <= ids.size)).toBe(true);
  });

  it('places both continental and island samples on the picking sphere', () => {
    const {positions, regions, ids} = buildLandSamples();
    for (const code of ['DZA', 'EGY', 'SGP', 'MCO']) {
      const id = ids.get(code);
      expect(id).toBeDefined();
      const index = regions.findIndex((region) => region === id);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(
        Math.hypot(...positions.slice(index * 3, index * 3 + 3)),
      ).toBeCloseTo(COUNTRY_RADIUS);
    }
  });
});
