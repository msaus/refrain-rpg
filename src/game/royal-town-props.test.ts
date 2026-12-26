import { describe, expect, it } from 'vitest';
import { ROYAL_TOWN_PROP_LAYOUT } from './royal-town-props';

describe('royal town street dressing', () => {
  it('provides varied props with unique stable identities', () => {
    expect(ROYAL_TOWN_PROP_LAYOUT.length).toBeGreaterThanOrEqual(10);
    expect(new Set(ROYAL_TOWN_PROP_LAYOUT.map((prop) => prop.id)).size).toBe(ROYAL_TOWN_PROP_LAYOUT.length);
    expect(new Set(ROYAL_TOWN_PROP_LAYOUT.map((prop) => prop.kind)).size).toBeGreaterThanOrEqual(6);
    for (const prop of ROYAL_TOWN_PROP_LAYOUT) {
      expect(Number.isFinite(prop.x)).toBe(true);
      expect(Number.isFinite(prop.z)).toBe(true);
      expect(prop.radius).toBeGreaterThan(0);
    }
  });

  it('keeps street furniture outside the three shop footprints', () => {
    for (const prop of ROYAL_TOWN_PROP_LAYOUT.filter((item) => item.kind !== 'cart')) {
      expect(Math.abs(prop.x)).toBeGreaterThan(5.5);
    }
    const cart = ROYAL_TOWN_PROP_LAYOUT.find((item) => item.kind === 'cart');
    expect(cart?.z).toBeGreaterThan(3);
  });

  it('places matching street furniture on both sides of the market lane', () => {
    const lanterns = ROYAL_TOWN_PROP_LAYOUT.filter((prop) => prop.kind === 'lantern');
    const planters = ROYAL_TOWN_PROP_LAYOUT.filter((prop) => prop.kind === 'planter');
    expect(lanterns).toHaveLength(2);
    expect(planters).toHaveLength(2);
    expect(lanterns[0].x).toBeLessThan(0);
    expect(lanterns[1].x).toBeGreaterThan(0);
    expect(planters[0].x).toBeLessThan(0);
    expect(planters[1].x).toBeGreaterThan(0);
  });
});
