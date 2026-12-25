import { describe, expect, it } from 'vitest';
import { activateFutureData } from './future-data';

describe('ultra-future data shard activation', () => {
  it('activates three unique shards and restores ORA memory', () => {
    const first = activateFutureData(0, 1);
    const second = activateFutureData(first.progress, 2);
    const third = activateFutureData(second.progress, 4);
    expect(first).toEqual({ progress: 1, changed: true, complete: false });
    expect(second).toEqual({ progress: 3, changed: true, complete: false });
    expect(third).toEqual({ progress: 7, changed: true, complete: true });
  });

  it('does not count a data shard twice', () => {
    expect(activateFutureData(2, 2)).toEqual({ progress: 2, changed: false, complete: false });
  });

  it('rejects invalid shard bits and normalizes corrupt masks', () => {
    expect(activateFutureData(0, 5)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activateFutureData(15, 4)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
