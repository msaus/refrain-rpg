import { describe, expect, it } from 'vitest';
import { ResidentMovementSpeedTracker } from './resident-movement-speed';

describe('ResidentMovementSpeedTracker', () => {
  it('uses the frame duration associated with the measured position interval', () => {
    const tracker = new ResidentMovementSpeedTracker({ x: 0, z: 0 });

    expect(tracker.update({ x: 0, z: 0 }, 0.05)).toBe(0);
    expect(tracker.update({ x: 1, z: 0 }, 0.5)).toBe(20);
  });

  it('returns zero until a finite positive previous frame duration exists', () => {
    const tracker = new ResidentMovementSpeedTracker({ x: 0, z: 0 });

    expect(tracker.update({ x: 0, z: 0 }, Number.NaN)).toBe(0);
    expect(tracker.update({ x: 1, z: 0 }, 0.05)).toBe(0);
    expect(tracker.update({ x: 2, z: 0 }, 0.1)).toBe(20);
  });

  it('stores scalar position values rather than a mutable input reference', () => {
    const position = { x: 0, z: 0 };
    const tracker = new ResidentMovementSpeedTracker(position);

    expect(tracker.update(position, 0.05)).toBe(0);
    position.x = 50;

    expect(tracker.update({ x: 1, z: 0 }, 0.1)).toBe(20);
  });

  it('returns zero for stationary movement', () => {
    const tracker = new ResidentMovementSpeedTracker({ x: 2, z: -3 });

    tracker.update({ x: 2, z: -3 }, 0.05);
    expect(tracker.update({ x: 2, z: -3 }, 0.1)).toBe(0);
  });
});
