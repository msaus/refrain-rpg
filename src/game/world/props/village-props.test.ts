import { describe, expect, it } from 'vitest';
import { VILLAGE_PROP_LAYOUT } from './index';
import type { VillagePropPlacement } from './index';

describe('village prop layout', () => {
  it('adds varied market and plaza dressing with stable unique identities', () => {
    const layout: readonly VillagePropPlacement[] = VILLAGE_PROP_LAYOUT;
    expect(layout.length).toBeGreaterThanOrEqual(8);
    expect(new Set(layout.map((item) => item.id)).size).toBe(layout.length);
    expect(new Set(layout.map((item) => item.kind)).size).toBeGreaterThanOrEqual(5);
    for (const item of layout) {
      expect(Number.isFinite(item.x)).toBe(true);
      expect(Number.isFinite(item.z)).toBe(true);
      expect(item.radius).toBeGreaterThan(0);
    }
  });

  it('keeps stalls and benches to the sides of the central road', () => {
    const stalls = layout.filter((item) => item.kind === 'stall');
    const benches = layout.filter((item) => item.kind === 'bench');
    expect(stalls).toHaveLength(2);
    expect(benches).toHaveLength(2);
    expect(stalls.every((item) => Math.abs(item.x) > 5)).toBe(true);
    expect(benches.every((item) => Math.abs(item.x) > 6)).toBe(true);
  });

  it('preserves every public placement and collision radius', () => {
    expect(layout.map(({ id, kind, x, z, rotation, radius }) => ({
      id, kind, x, z, rotation, radius
    }))).toEqual([
      { id: 'west-market-stall', kind: 'stall', x: -6.4, z: -8.4, rotation: 0.12, radius: 1.55 },
      { id: 'east-market-stall', kind: 'stall', x: 6.4, z: -8.4, rotation: -0.12, radius: 1.55 },
      { id: 'west-market-barrel', kind: 'barrel', x: -7.7, z: -5.2, rotation: 0.2, radius: 0.48 },
      { id: 'east-market-crate', kind: 'crate', x: 7.7, z: -5.2, rotation: -0.18, radius: 0.52 },
      { id: 'west-plaza-bench', kind: 'bench', x: -7.1, z: 3.5, rotation: Math.PI / 2, radius: 0.9 },
      { id: 'east-plaza-bench', kind: 'bench', x: 7.1, z: 3.5, rotation: -Math.PI / 2, radius: 0.9 },
      { id: 'west-flower-planter', kind: 'planter', x: -5.5, z: 8.2, rotation: 0, radius: 0.55 },
      { id: 'east-flower-planter', kind: 'planter', x: 5.5, z: 8.2, rotation: 0, radius: 0.55 },
      { id: 'road-signpost', kind: 'sign', x: 0, z: -16.2, rotation: 0, radius: 0.42 }
    ]);
  });
});
