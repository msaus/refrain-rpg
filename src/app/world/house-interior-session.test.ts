import { describe, expect, it } from 'vitest';
import { resolveHouseInteriorTransition } from './house-interior-session';

describe('resolveHouseInteriorTransition', () => {
  it('does not enter when no doorway candidate is nearby', () => {
    expect(resolveHouseInteriorTransition(null, null, null)).toEqual({ type: 'none' });
  });

  it('enters a candidate interior from its doorway bounds', () => {
    expect(resolveHouseInteriorTransition(null, null, {
      id: 'house-1',
      localPosition: { x: 0, z: 2 }
    })).toEqual({ type: 'enter', interiorId: 'house-1' });
  });

  it('does not enter outside the doorway bounds', () => {
    expect(resolveHouseInteriorTransition(null, null, {
      id: 'house-1',
      localPosition: { x: 2.4, z: 2 }
    })).toEqual({ type: 'none' });
  });

  it('keeps the active interior while the player remains inside', () => {
    expect(resolveHouseInteriorTransition('house-1', { x: 5.4, z: 5 }, null))
      .toEqual({ type: 'none' });
  });

  it('exits the active interior after crossing either local boundary', () => {
    expect(resolveHouseInteriorTransition('house-1', { x: 5.41, z: 0 }, null))
      .toEqual({ type: 'exit', interiorId: 'house-1' });
    expect(resolveHouseInteriorTransition('house-1', { x: 0, z: -5.01 }, null))
      .toEqual({ type: 'exit', interiorId: 'house-1' });
  });
});
