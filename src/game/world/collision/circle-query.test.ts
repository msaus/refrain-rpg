import { describe, expect, it } from 'vitest';
import { isPlayerBlockedByCircles } from './index';

describe('World Collision circle query', () => {
  it('blocks a player whose point is inside an obstacle plus the player radius', () => {
    expect(isPlayerBlockedByCircles(0, 0, [
      { x: 0.8, z: 0, radius: 0.5 }
    ])).toBe(true);
  });

  it('keeps exact tangency passable using the strict boundary', () => {
    expect(isPlayerBlockedByCircles(0, 0, [
      { x: 0.92, z: 0, radius: 0.5 }
    ])).toBe(false);
  });

  it('keeps points just outside the combined radius passable', () => {
    expect(isPlayerBlockedByCircles(0, 0, [
      { x: 0.9201, z: 0, radius: 0.5 }
    ])).toBe(false);
  });

  it('uses both X and Z when evaluating diagonal overlap', () => {
    expect(isPlayerBlockedByCircles(0, 0, [
      { x: 0.6, z: 0.6, radius: 0.5 }
    ])).toBe(true);
  });

  it('blocks when any one of multiple obstacle circles overlaps', () => {
    expect(isPlayerBlockedByCircles(0, 0, [
      { x: 4, z: 0, radius: 1 },
      { x: 0, z: 0.9, radius: 0.6 },
      { x: -5, z: 3, radius: 0.2 }
    ])).toBe(true);
  });

  it('returns false when there are no obstacle circles', () => {
    expect(isPlayerBlockedByCircles(0, 0, [])).toBe(false);
  });
});
