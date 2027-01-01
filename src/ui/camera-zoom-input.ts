import { CameraZoomSession } from './camera-zoom-session';

type CameraZoomInputTarget = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

export function bindCameraZoomInput(
  target: CameraZoomInputTarget,
  session: CameraZoomSession,
  getZoom: () => number,
  setZoom: (value: number) => void,
  changeZoom: (amount: number) => void
): () => void {
  const onPointerDown = (event: Event) => {
    const pointer = event as PointerEvent;
    if (pointer.pointerType !== 'touch') return;
    session.beginPointer(pointer.pointerId, pointer.clientX, pointer.clientY, getZoom());
  };

  const onPointerMove = (event: Event) => {
    const pointer = event as PointerEvent;
    const nextZoom = session.movePointer(pointer.pointerId, pointer.clientX, pointer.clientY);
    if (nextZoom !== null) setZoom(nextZoom);
  };

  const onPointerEnd = (event: Event) => {
    session.endPointer((event as PointerEvent).pointerId);
  };

  const onWheel = (event: Event) => {
    const wheel = event as WheelEvent;
    wheel.preventDefault();
    changeZoom(wheel.deltaY < 0 ? 0.08 : -0.08);
  };

  target.addEventListener('pointerdown', onPointerDown);
  target.addEventListener('pointermove', onPointerMove);
  target.addEventListener('pointerup', onPointerEnd);
  target.addEventListener('pointercancel', onPointerEnd);
  target.addEventListener('lostpointercapture', onPointerEnd);
  target.addEventListener('wheel', onWheel, { passive: false });

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    target.removeEventListener('pointerdown', onPointerDown);
    target.removeEventListener('pointermove', onPointerMove);
    target.removeEventListener('pointerup', onPointerEnd);
    target.removeEventListener('pointercancel', onPointerEnd);
    target.removeEventListener('lostpointercapture', onPointerEnd);
    target.removeEventListener('wheel', onWheel);
    session.clear();
  };
}
