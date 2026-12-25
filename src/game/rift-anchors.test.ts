import { describe, expect, it } from 'vitest';
import { activateRiftAnchor } from './rift-anchors';

describe('temporal rift anchor activation', () => {
  it('activates three unique anchors and stabilizes the rift', () => {
    const first = activateRiftAnchor(0, 1);
    const second = activateRiftAnchor(first.progress, 2);
    const third = activateRiftAnchor(second.progress, 4);
    expect(first).toEqual({ progress: 1, changed: true, complete: false });
    expect(second).toEqual({ progress: 3, changed: true, complete: false });
    expect(third).toEqual({ progress: 7, changed: true, complete: true });
  });

  it('does not count an anchor twice', () => {
    expect(activateRiftAnchor(4, 4)).toEqual({ progress: 4, changed: false, complete: false });
  });

  it('rejects invalid anchor bits and normalizes corrupt masks', () => {
    expect(activateRiftAnchor(0, 6)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activateRiftAnchor(15, 2)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
