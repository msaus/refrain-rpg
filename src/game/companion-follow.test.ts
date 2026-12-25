import { describe, expect, it } from 'vitest';
import { getFollowerTarget } from './companion-follow';

describe('companion follow transform', () => {
  it('keeps the companion behind the hero when facing each cardinal direction', () => {
    const hero = { x: 10, y: 0, z: 20 };
    const offset = [0, 0, -2] as const;
    const cases = [
      { yaw: 0, expected: [10, 0, 18] },
      { yaw: Math.PI / 2, expected: [8, 0, 20] },
      { yaw: Math.PI, expected: [10, 0, 22] },
      { yaw: -Math.PI / 2, expected: [12, 0, 20] }
    ];
    for (const entry of cases) {
      const target = getFollowerTarget(hero, entry.yaw, offset);
      expect(target.x).toBeCloseTo(entry.expected[0]);
      expect(target.y).toBeCloseTo(entry.expected[1]);
      expect(target.z).toBeCloseTo(entry.expected[2]);
    }
  });

  it('preserves lateral spacing while rotating the trailing offset', () => {
    const target = getFollowerTarget({ x: 0, y: 0, z: 0 }, Math.PI / 2, [1, 0, -2]);
    expect(target.x).toBeCloseTo(-2);
    expect(target.z).toBeCloseTo(-1);
  });
});
