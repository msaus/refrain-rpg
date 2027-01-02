import { describe, expect, it } from 'vitest';
import { selectVillageResidentAnimationMode } from './animation-mode';

describe('selectVillageResidentAnimationMode', () => {
  it('keeps residents idle at and below the movement threshold', () => {
    expect(selectVillageResidentAnimationMode({
      residentId: 'merchant',
      speed: 0.035,
      time: 1,
      hasRun: true,
      hasWalk: true
    })).toBe('idle');
    expect(selectVillageResidentAnimationMode({
      residentId: 'merchant',
      speed: 0.034,
      time: 1,
      hasRun: true,
      hasWalk: true
    })).toBe('idle');
  });

  it('selects walk below the non-Leon run threshold and run above it when available', () => {
    const input = {
      residentId: 'blacksmith',
      time: 1,
      hasRun: true,
      hasWalk: true
    };

    expect(selectVillageResidentAnimationMode({ ...input, speed: 0.85 })).toBe('walk');
    expect(selectVillageResidentAnimationMode({ ...input, speed: 0.851 })).toBe('run');
  });

  it('uses Leon’s deterministic showcase cadence while moving, independent of measured speed', () => {
    const input = {
      residentId: 'leon-villager',
      speed: 0.04,
      hasRun: true,
      hasWalk: true
    };

    expect(selectVillageResidentAnimationMode({ ...input, time: 1 })).toBe('run');
    expect(selectVillageResidentAnimationMode({ ...input, speed: 4, time: 0 })).toBe('walk');
  });

  it('falls back from an unavailable run clip to walk, then to idle', () => {
    const input = {
      residentId: 'merchant',
      speed: 0.9,
      time: 1,
      hasRun: false
    };

    expect(selectVillageResidentAnimationMode({ ...input, hasWalk: true })).toBe('walk');
    expect(selectVillageResidentAnimationMode({ ...input, hasWalk: false })).toBe('idle');
  });

  it('treats a non-finite measured speed as not moving', () => {
    expect(selectVillageResidentAnimationMode({
      residentId: 'merchant',
      speed: Number.NaN,
      time: 1,
      hasRun: true,
      hasWalk: true
    })).toBe('idle');
  });
});
