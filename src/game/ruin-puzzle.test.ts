import { describe, expect, it } from 'vitest';
import { advanceRuinPuzzle } from './ruin-puzzle';

describe('Queen’s underground seal puzzle', () => {
  it('accepts the Moon → Sun → Star sequence', () => {
    const moon = advanceRuinPuzzle(0, 'moon');
    const sun = advanceRuinPuzzle(moon.progress, 'sun');
    const star = advanceRuinPuzzle(sun.progress, 'star');
    expect([moon.progress, sun.progress, star.progress]).toEqual([1, 2, 3]);
    expect(star.complete).toBe(true);
  });

  it('resets progress when a seal is activated out of order', () => {
    expect(advanceRuinPuzzle(1, 'star')).toMatchObject({ progress: 0, complete: false, correct: false });
  });

  it('keeps the completed sequence locked at three', () => {
    expect(advanceRuinPuzzle(3, 'moon')).toMatchObject({ progress: 3, complete: true, correct: true });
  });
});
