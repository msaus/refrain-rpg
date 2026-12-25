import { describe, expect, it } from 'vitest';
import { activateArchiveRelay } from './archive-relays';

describe('civilization archive relay activation', () => {
  it('activates each unique relay and completes when all three are active', () => {
    const first = activateArchiveRelay(0, 1);
    expect(first).toEqual({ progress: 1, changed: true, complete: false });
    const second = activateArchiveRelay(first.progress, 2);
    expect(second).toEqual({ progress: 3, changed: true, complete: false });
    expect(activateArchiveRelay(second.progress, 4)).toEqual({ progress: 7, changed: true, complete: true });
  });

  it('does not count a relay twice', () => {
    expect(activateArchiveRelay(1, 1)).toEqual({ progress: 1, changed: false, complete: false });
  });

  it('rejects invalid relay bits and normalizes invalid progress', () => {
    expect(activateArchiveRelay(0, 3)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activateArchiveRelay(-5, 2)).toEqual({ progress: 2, changed: true, complete: false });
    expect(activateArchiveRelay(99, 1)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
