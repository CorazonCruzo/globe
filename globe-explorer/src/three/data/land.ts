import {lonLatToVec3} from '../utils/geoProjection.ts';
import {COUNTRY_RADIUS} from '../../lib/constants.ts';
import land from './land.json';

type Row = [number, number, Array<[number, number, string]>];

// The portfolio's Natural Earth 50m scanlines, with ISO alpha-3 keys.
// Each run contains its first longitude cell and exclusive end index.
export function buildLandSamples() {
  const positions: Array<number> = [];
  const powers: Array<number> = [];
  const regions: Array<number> = [];
  const ids = new Map<string, number>();
  let seed = 12345;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function add(lat: number, lon: number, code: string, power: number) {
    const point = lonLatToVec3(lon, lat, COUNTRY_RADIUS);
    positions.push(point.x, point.y, point.z);
    powers.push(power);
    const id = ids.get(code) ?? ids.size + 1;
    ids.set(code, id);
    regions.push(id);
  }
  for (const [lat, total, runs] of land.rows as Array<Row>) {
    for (const [start, stop, region] of runs) {
      for (let k = start; k < stop; k++) {
        const lon = (360 * (k + 0.15 + 0.7 * noise())) / total - 180;
        const latitude = lat + 0.35 * (noise() - 0.5);
        const edge = k === start || k === stop - 1;
        add(latitude, lon, region, 0.45 + 0.74 * noise() + (edge ? 0.64 : 0));
      }
    }
  }
  for (const [code, [lat, lon]] of Object.entries(land.islands)) {
    add(lat, lon, code, 1.7);
  }
  return {positions, powers, regions, ids};
}
