const MIN_CAMERA_ZOOM = 0.35;
const MAX_CAMERA_ZOOM = 2.5;

interface PointerPosition {
  x: number;
  y: number;
}

export class CameraZoomSession {
  private readonly pointers = new Map<number, PointerPosition>();
  private firstPinchPointer: PointerPosition | null = null;
  private secondPinchPointer: PointerPosition | null = null;
  private pinchStartDistance = 0;
  private pinchStartZoom = 1;

  beginPointer(pointerId: number, x: number, y: number, currentZoom: number): void {
    this.pointers.set(pointerId, { x, y });

    if (this.pointers.size === 2) {
      this.refreshPinchPointers();
      if (!this.firstPinchPointer || !this.secondPinchPointer) return;

      this.pinchStartDistance = this.distanceBetween(this.firstPinchPointer, this.secondPinchPointer);
      this.pinchStartZoom = currentZoom;
    }
  }

  movePointer(pointerId: number, x: number, y: number): number | null {
    const pointer = this.pointers.get(pointerId);
    if (!pointer) return null;

    pointer.x = x;
    pointer.y = y;

    if (!this.firstPinchPointer || !this.secondPinchPointer || this.pinchStartDistance <= 0) return null;

    const distance = this.distanceBetween(this.firstPinchPointer, this.secondPinchPointer);
    const nextZoom = distance === 0
      ? MAX_CAMERA_ZOOM
      : this.pinchStartZoom * this.pinchStartDistance / distance;

    return Math.min(MAX_CAMERA_ZOOM, Math.max(MIN_CAMERA_ZOOM, nextZoom));
  }

  endPointer(pointerId: number): void {
    this.pointers.delete(pointerId);

    if (this.pointers.size < 2) {
      this.resetPinch();
      return;
    }

    this.refreshPinchPointers();
  }

  clear(): void {
    this.pointers.clear();
    this.resetPinch();
  }

  private refreshPinchPointers(): void {
    const iterator = this.pointers.values();
    this.firstPinchPointer = iterator.next().value ?? null;
    this.secondPinchPointer = iterator.next().value ?? null;
  }

  private resetPinch(): void {
    this.firstPinchPointer = null;
    this.secondPinchPointer = null;
    this.pinchStartDistance = 0;
  }

  private distanceBetween(first: PointerPosition, second: PointerPosition): number {
    const deltaX = first.x - second.x;
    const deltaY = first.y - second.y;
    return Math.hypot(deltaX, deltaY);
  }
}
