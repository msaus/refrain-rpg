import { describe, expect, it } from 'vitest';
import { activateConvergenceFragment } from './convergence-fragments';

describe('convergence fragment activation', () => {
  it('activates three unique fragments and opens the core', () => {
    const first = activateConvergenceFragment(0, 1);
    const second = activateConvergenceFragment(first.progress, 2);
    const third = activateConvergenceFragment(second.progress, 4);
    expect(first).toEqual({ progress: 1, changed: true, complete: false });
    expect(second).toEqual({ progress: 3, changed: true, complete: false });
    expect(third).toEqual({ progress: 7, changed: true, complete: true });
  });

  it('does not count a fragment twice', () => {
    expect(activateConvergenceFragment(4, 4)).toEqual({ progress: 4, changed: false, complete: false });
  });

  it('rejects invalid fragment bits and normalizes corrupt masks', () => {
    expect(activateConvergenceFragment(0, 3)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activateConvergenceFragment(15, 2)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
