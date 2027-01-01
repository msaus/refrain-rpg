import { describe, expect, it, vi } from 'vitest';
import { CameraZoomSession } from './camera-zoom-session';
import { bindCameraZoomInput } from './camera-zoom-input';

function pointerEvent(
  type: string,
  pointerId: number,
  x: number,
  y: number,
  pointerType = 'touch'
): Event {
  return Object.assign(new Event(type, { cancelable: true }), {
    pointerId,
    clientX: x,
    clientY: y,
    pointerType
  });
}

describe('bindCameraZoomInput', () => {
  it('only begins a pinch session for touch pointers', () => {
    const target = new EventTarget();
    const session = new CameraZoomSession();
    const setZoom = vi.fn();
    const cleanup = bindCameraZoomInput(target, session, () => 1, setZoom, vi.fn());

    target.dispatchEvent(pointerEvent('pointerdown', 1, 0, 0, 'mouse'));
    target.dispatchEvent(pointerEvent('pointerdown', 2, 0, 0, 'touch'));
    target.dispatchEvent(pointerEvent('pointermove', 1, 20, 0, 'mouse'));

    expect(setZoom).not.toHaveBeenCalled();
    cleanup();
  });

  it('delegates two-touch pinch zoom updates to the supplied setter', () => {
    const target = new EventTarget();
    const session = new CameraZoomSession();
    const setZoom = vi.fn();
    const cleanup = bindCameraZoomInput(target, session, () => 1, setZoom, vi.fn());

    target.dispatchEvent(pointerEvent('pointerdown', 1, 0, 0));
    target.dispatchEvent(pointerEvent('pointerdown', 2, 10, 0));
    target.dispatchEvent(pointerEvent('pointermove', 2, 20, 0));

    expect(setZoom).toHaveBeenCalledWith(0.5);
    cleanup();
  });

  it('prevents wheel scrolling and delegates the existing zoom step', () => {
    const target = new EventTarget();
    const changeZoom = vi.fn();
    const cleanup = bindCameraZoomInput(target, new CameraZoomSession(), () => 1, vi.fn(), changeZoom);
    const zoomIn = Object.assign(new Event('wheel', { cancelable: true }), { deltaY: -1 });

    target.dispatchEvent(zoomIn);

    expect(zoomIn.defaultPrevented).toBe(true);
    expect(changeZoom).toHaveBeenCalledWith(0.08 * -1);
    cleanup();
  });

  it('removes all listeners and clears active pointers on cleanup', () => {
    const target = new EventTarget();
    const session = new CameraZoomSession();
    const setZoom = vi.fn();
    const cleanup = bindCameraZoomInput(target, session, () => 1, setZoom, vi.fn());

    target.dispatchEvent(pointerEvent('pointerdown', 1, 0, 0));
    target.dispatchEvent(pointerEvent('pointerdown', 2, 10, 0));
    cleanup();
    cleanup();
    target.dispatchEvent(pointerEvent('pointermove', 2, 20, 0));
    target.dispatchEvent(Object.assign(new Event('wheel', { cancelable: true }), { deltaY: -1 }));

    expect(setZoom).not.toHaveBeenCalled();
    expect(session.movePointer(1, 10, 0)).toBeNull();
  });
});
