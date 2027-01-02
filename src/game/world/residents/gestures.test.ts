import { describe, expect, it } from 'vitest';
import { calculateVillageResidentArmGesture } from './index';

describe('calculateVillageResidentArmGesture', () => {
  it('keeps the herbalist staff-hand gesture asymmetric', () => {
    expect(calculateVillageResidentArmGesture({
      index: 1, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: -0.1, z: 0.06 });
    expect(calculateVillageResidentArmGesture({
      index: 1, armIndex: 0, phase: 0, time: 0
    })).toEqual({ x: 0, z: 0 });
  });

  it('keeps the tinkerer tool-adjustment movement on both arm sides', () => {
    expect(calculateVillageResidentArmGesture({
      index: 2, armIndex: 0, phase: 0, time: 0
    })).toEqual({ x: -0.08, z: -0.045 });
    expect(calculateVillageResidentArmGesture({
      index: 2, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: -0.08, z: 0.045 });
  });

  it('keeps the apothecary vial-check gesture on the staff hand', () => {
    expect(calculateVillageResidentArmGesture({
      index: 3, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: -0.12, z: 0.08 });
    expect(calculateVillageResidentArmGesture({
      index: 3, armIndex: 0, phase: 0, time: 0
    })).toEqual({ x: 0, z: 0 });
  });

  it('preserves the blacksmith hammering amplitude and sine phase', () => {
    expect(calculateVillageResidentArmGesture({
      index: 4, armIndex: 0, phase: Math.PI / 2, time: 0
    })).toEqual({
      x: expect.closeTo(0.24, 10),
      z: 0
    });
    expect(calculateVillageResidentArmGesture({
      index: 4, armIndex: 0, phase: -Math.PI / 2, time: 0
    })).toEqual({ x: -0.18, z: 0 });
    expect(calculateVillageResidentArmGesture({
      index: 4, armIndex: 0, phase: 0, time: Math.PI / 4.4
    })).toEqual({ x: 0.24, z: 0 });
  });

  it('keeps the farmer carrying gesture mirrored by arm side', () => {
    expect(calculateVillageResidentArmGesture({
      index: 5, armIndex: 0, phase: 0, time: 0
    })).toEqual({ x: -0.1, z: -0.055 });
    expect(calculateVillageResidentArmGesture({
      index: 5, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: -0.1, z: 0.055 });
  });

  it('keeps the scholar reading gesture on the first arm only', () => {
    expect(calculateVillageResidentArmGesture({
      index: 6, armIndex: 0, phase: 0, time: 0
    })).toEqual({ x: -0.22, z: 0 });
    expect(calculateVillageResidentArmGesture({
      index: 6, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: 0, z: 0 });
  });

  it('keeps the guard hand near the spear and shield', () => {
    expect(calculateVillageResidentArmGesture({
      index: 7, armIndex: 0, phase: 0, time: 0
    })).toEqual({ x: -0.16, z: -0.06 });
    expect(calculateVillageResidentArmGesture({
      index: 7, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: 0, z: 0 });
  });

  it('returns neutral offsets for the protagonist and unknown resident indexes', () => {
    expect(calculateVillageResidentArmGesture({
      index: 0, armIndex: 0, phase: 2, time: 5
    })).toEqual({ x: 0, z: 0 });
    expect(calculateVillageResidentArmGesture({
      index: 8, armIndex: 1, phase: 0, time: 0
    })).toEqual({ x: 0, z: 0 });
  });
});
