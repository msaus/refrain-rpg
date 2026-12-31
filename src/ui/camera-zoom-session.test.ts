import { describe, expect, it } from 'vitest';
import { CameraZoomSession } from './camera-zoom-session';

describe('CameraZoomSession', () => {
  it('does not change zoom while only one pointer is active', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);

    expect(session.movePointer(1, 20, 0)).toBeNull();
  });

  it('reduces zoom when the distance between two pointers increases', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);
    session.beginPointer(2, 10, 0, 1);

    expect(session.movePointer(2, 20, 0)).toBe(0.5);
  });

  it('increases zoom when the distance between two pointers decreases', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);
    session.beginPointer(2, 10, 0, 1);

    expect(session.movePointer(2, 5, 0)).toBe(2);
  });

  it('clamps pinch zoom to the supported camera range', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);
    session.beginPointer(2, 10, 0, 1);

    expect(session.movePointer(2, 100, 0)).toBe(0.35);
    expect(session.movePointer(2, 1, 0)).toBe(2.5);
  });

  it('ignores movement from a pointer that is not active', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);
    session.beginPointer(2, 10, 0, 1);

    expect(session.movePointer(3, 20, 0)).toBeNull();
  });

  it('starts a fresh pinch baseline after a pointer ends', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);
    session.beginPointer(2, 10, 0, 1);
    expect(session.movePointer(2, 20, 0)).toBe(0.5);

    session.endPointer(2);
    session.beginPointer(3, 30, 0, 0.5);

    expect(session.movePointer(3, 40, 0)).toBe(0.375);
    session.endPointer(3);
    session.beginPointer(4, 50, 0, 0.375);
    expect(session.movePointer(4, 60, 0)).toBe(0.35);
  });

  it('clears all active pointers and the previous pinch baseline', () => {
    const session = new CameraZoomSession();
    session.beginPointer(1, 0, 0, 1);
    session.beginPointer(2, 10, 0, 1);
    session.clear();
    session.beginPointer(3, 0, 0, 1);

    expect(session.movePointer(3, 20, 0)).toBeNull();
  });
});
