import { describe, expect, it } from 'vitest';
import { resolveHouseInteriorTransition } from './index';

describe('resolveHouseInteriorTransition', () => {
  it('does not enter when no doorway candidate is nearby', () => {
    expect(resolveHouseInteriorTransition(null, null, null)).toEqual({ type: 'none' });
  });

  it('enters a candidate interior from within its doorway bounds', () => {
    expect(resolveHouseInteriorTransition(null, null, {
      id: 'house-1',
      localPosition: { x: 0, z: 2 }
    })).toEqual({ type: 'enter', interiorId: 'house-1' });
  });

  it('rejects each exact doorway boundary', () => {
    const candidate = (x: number, z: number) => ({
      id: 'house-1',
      localPosition: { x, z }
    });

    expect(resolveHouseInteriorTransition(null, null, candidate(2.4, 2))).toEqual({ type: 'none' });
    expect(resolveHouseInteriorTransition(null, null, candidate(0, 1.2))).toEqual({ type: 'none' });
    expect(resolveHouseInteriorTransition(null, null, candidate(0, 4.4))).toEqual({ type: 'none' });
  });

  it('keeps the active interior while the player remains at the exact exit bounds', () => {
    expect(resolveHouseInteriorTransition('house-1', { x: 5.4, z: 5.0 }, null))
      .toEqual({ type: 'none' });
    expect(resolveHouseInteriorTransition('house-1', { x: -5.4, z: -5.0 }, null))
      .toEqual({ type: 'none' });
  });

  it('exits the active interior after crossing either local boundary', () => {
    expect(resolveHouseInteriorTransition('house-1', { x: 5.41, z: 0 }, null))
      .toEqual({ type: 'exit', interiorId: 'house-1' });
    expect(resolveHouseInteriorTransition('house-1', { x: 0, z: -5.01 }, null))
      .toEqual({ type: 'exit', interiorId: 'house-1' });
  });

  it('prioritizes the active interior state over a nearby entry candidate', () => {
    expect(resolveHouseInteriorTransition(
      'house-1',
      { x: 0, z: 0 },
      { id: 'house-2', localPosition: { x: 0, z: 2 } }
    )).toEqual({ type: 'none' });
  });
});
