import { describe, expect, it } from 'vitest';
import { resolvePlayerMovementCollision } from './index';

describe('resolvePlayerMovementCollision', () => {
  it('accepts the proposed position when there are no obstacles', () => {
    expect(resolvePlayerMovementCollision(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      []
    )).toEqual({
      position: { x: 1, z: 1 },
      blockedX: false,
      blockedZ: false
    });
  });

  it('slides along Z when the X movement is blocked', () => {
    expect(resolvePlayerMovementCollision(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      [{ x: 1, z: 0, radius: 0.5 }]
    )).toEqual({
      position: { x: 0, z: 1 },
      blockedX: true,
      blockedZ: false
    });
  });

  it('slides along X when the Z movement is blocked', () => {
    expect(resolvePlayerMovementCollision(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      [{ x: 1, z: 1, radius: 0.5 }]
    )).toEqual({
      position: { x: 1, z: 0 },
      blockedX: false,
      blockedZ: true
    });
  });

  it('keeps the current position when both axes are blocked', () => {
    expect(resolvePlayerMovementCollision(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      [
        { x: 1, z: 0, radius: 0.5 },
        { x: 0, z: 1, radius: 0.5 }
      ]
    )).toEqual({
      position: { x: 0, z: 0 },
      blockedX: true,
      blockedZ: true
    });
  });

  it('checks Z using the accepted X coordinate after X is blocked', () => {
    expect(resolvePlayerMovementCollision(
      { x: 0, z: 0 },
      { x: 1, z: 1 },
      [
        { x: 1, z: 0, radius: 0.5 },
        { x: 1, z: 1, radius: 0.5 }
      ]
    )).toEqual({
      position: { x: 0, z: 1 },
      blockedX: true,
      blockedZ: false
    });
  });
});
