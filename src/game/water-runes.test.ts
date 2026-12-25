import { describe, expect, it } from 'vitest';
import { activateWaterRune, WATER_RUNE_COMPLETE_MASK } from './water-runes';

describe('primitive water rune sequence', () => {
  it('activates each unique rune once and completes after all three', () => {
    const river = activateWaterRune(0, 1);
    expect(river).toEqual({ progress: 1, changed: true, complete: false });
    const rain = activateWaterRune(river.progress, 2);
    expect(rain).toEqual({ progress: 3, changed: true, complete: false });
    const spring = activateWaterRune(rain.progress, 4);
    expect(spring).toEqual({ progress: WATER_RUNE_COMPLETE_MASK, changed: true, complete: true });
  });

  it('does not count the same rune twice', () => {
    expect(activateWaterRune(1, 1)).toEqual({ progress: 1, changed: false, complete: false });
  });

  it('ignores invalid multi-bit or out-of-range rune identifiers', () => {
    expect(activateWaterRune(0, 3)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activateWaterRune(0, 8)).toEqual({ progress: 0, changed: false, complete: false });
  });

  it('normalizes corrupt progress bits before applying a rune', () => {
    expect(activateWaterRune(15, 1)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
