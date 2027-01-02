import { describe, expect, it } from 'vitest';
import { calculateVillageResidentPatrolPosition } from './index';

describe('calculateVillageResidentPatrolPosition', () => {
  it('preserves Leon’s wider time-modulated patrol', () => {
    expect(calculateVillageResidentPatrolPosition({
      index: 0,
      homeX: 12,
      homeZ: -3,
      phase: 0.4,
      time: 2.5
    })).toEqual({
      x: expect.closeTo(11.909582334379214, 10),
      z: expect.closeTo(-3.6076675416450628, 10)
    });
  });

  it('preserves the guard’s wider steady patrol', () => {
    expect(calculateVillageResidentPatrolPosition({
      index: 7,
      homeX: -4,
      homeZ: 8,
      phase: -0.25,
      time: 1.75
    })).toEqual({
      x: expect.closeTo(-3.195021533834388, 10),
      z: expect.closeTo(8.070323118507925, 10)
    });
  });

  it('preserves the shorter patrol for ordinary residents', () => {
    expect(calculateVillageResidentPatrolPosition({
      index: 3,
      homeX: 1.5,
      homeZ: 2.25,
      phase: 0.8,
      time: 4.2
    })).toEqual({
      x: expect.closeTo(1.721677012395091, 10),
      z: expect.closeTo(2.1563817222539114, 10)
    });
  });

  it('is deterministic for equal inputs and responds to elapsed time', () => {
    const input = { index: 0, homeX: 12, homeZ: -3, phase: 0.4, time: 2.5 };
    const first = calculateVillageResidentPatrolPosition(input);
    expect(calculateVillageResidentPatrolPosition(input)).toEqual(first);
    expect(calculateVillageResidentPatrolPosition({ ...input, time: 3.2 })).not.toEqual(first);
  });
});
