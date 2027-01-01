import { describe, expect, it } from 'vitest';
import { getTerrainHeightAt } from './index';

describe('world terrain height', () => {
  it('preserves representative ground samples across the authored world', () => {
    expect(getTerrainHeightAt(0, 0)).toBeCloseTo(0.032561808328868624, 12);
    expect(getTerrainHeightAt(4, -1)).toBeCloseTo(0.0661034558389151, 12);
    expect(getTerrainHeightAt(-9, -13)).toBeCloseTo(-0.21415498099352828, 12);
    expect(getTerrainHeightAt(18, -12.2)).toBeCloseTo(-0.017034219283822764, 12);
    expect(getTerrainHeightAt(0, -48)).toBeCloseTo(-0.11805355924144584, 12);
  });

  it('returns the same sample for repeated world coordinates', () => {
    const first = getTerrainHeightAt(34, -34);
    const second = getTerrainHeightAt(34, -34);
    expect(second).toBe(first);
  });

  it('retains the world-Z sign convention used by the rotated terrain plane', () => {
    expect(getTerrainHeightAt(4, -1)).not.toBeCloseTo(getTerrainHeightAt(4, 1), 8);
  });
});
