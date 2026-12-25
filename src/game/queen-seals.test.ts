import { describe, expect, it } from 'vitest';
import { activateQueenSeal } from './queen-seals';

describe('Queen-era oath seal activation', () => {
  it('activates all three seals and unlocks the Queen memory', () => {
    const first = activateQueenSeal(0, 1);
    const second = activateQueenSeal(first.progress, 2);
    const third = activateQueenSeal(second.progress, 4);
    expect(first).toEqual({ progress: 1, changed: true, complete: false });
    expect(second).toEqual({ progress: 3, changed: true, complete: false });
    expect(third).toEqual({ progress: 7, changed: true, complete: true });
  });

  it('does not count a seal twice', () => {
    expect(activateQueenSeal(2, 2)).toEqual({ progress: 2, changed: false, complete: false });
  });

  it('rejects invalid seal bits and normalizes corrupt masks', () => {
    expect(activateQueenSeal(0, 6)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activateQueenSeal(15, 4)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
