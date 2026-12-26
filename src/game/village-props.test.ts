import { describe, expect, it } from 'vitest';
import { VILLAGE_PROP_LAYOUT } from './village-props';

describe('village prop layout', () => {
  it('adds varied market and plaza dressing with stable unique identities', () => {
    expect(VILLAGE_PROP_LAYOUT.length).toBeGreaterThanOrEqual(8);
    expect(new Set(VILLAGE_PROP_LAYOUT.map((item) => item.id)).size).toBe(VILLAGE_PROP_LAYOUT.length);
    expect(new Set(VILLAGE_PROP_LAYOUT.map((item) => item.kind)).size).toBeGreaterThanOrEqual(5);
    for (const item of VILLAGE_PROP_LAYOUT) {
      expect(Number.isFinite(item.x)).toBe(true);
      expect(Number.isFinite(item.z)).toBe(true);
      expect(item.radius).toBeGreaterThan(0);
    }
  });

  it('keeps stalls and benches to the sides of the central road', () => {
    const stalls = VILLAGE_PROP_LAYOUT.filter((item) => item.kind === 'stall');
    const benches = VILLAGE_PROP_LAYOUT.filter((item) => item.kind === 'bench');
    expect(stalls).toHaveLength(2);
    expect(benches).toHaveLength(2);
    expect(stalls.every((item) => Math.abs(item.x) > 5)).toBe(true);
    expect(benches.every((item) => Math.abs(item.x) > 6)).toBe(true);
  });
});
