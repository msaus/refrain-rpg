const MIN_CAMERA_ZOOM = 0.35;
const MAX_CAMERA_ZOOM = 2.5;

interface PointerPosition {
  x: number;
  y: number;
}

export class CameraZoomSession {
  private readonly pointers = new Map<number, PointerPosition>();
  private pinchStartDistance = 0;
  private pinchStartZoom = 1;

  beginPointer(pointerId: number, x: number, y: number, currentZoom: number): void {
    this.pointers.set(pointerId, { x, y });

    if (this.pointers.size === 2) {
      const [first, second] = this.getFirstTwoPointers();
      if (!first || !second) return;

      this.pinchStartDistance = this.distanceBetween(first, second);
      this.pinchStartZoom = currentZoom;
    }
  }

  movePointer(pointerId: number, x: number, y: number): number | null {
    const pointer = this.pointers.get(pointerId);
    if (!pointer) return null;

    pointer.x = x;
    pointer.y = y;

    if (this.pointers.size < 2 || this.pinchStartDistance <= 0) return null;

    const [first, second] = this.getFirstTwoPointers();
    if (!first || !second) return null;

    const distance = this.distanceBetween(first, second);
    const nextZoom = distance === 0
      ? MAX_CAMERA_ZOOM
      : this.pinchStartZoom * this.pinchStartDistance / distance;

    return Math.min(MAX_CAMERA_ZOOM, Math.max(MIN_CAMERA_ZOOM, nextZoom));
  }

  endPointer(pointerId: number): void {
    this.pointers.delete(pointerId);
    if (this.pointers.size < 2) this.pinchStartDistance = 0;
  }

  clear(): void {
    this.pointers.clear();
    this.pinchStartDistance = 0;
  }

  private getFirstTwoPointers(): [PointerPosition | undefined, PointerPosition | undefined] {
    const iterator = this.pointers.values();
    return [iterator.next().value, iterator.next().value];
  }

  private distanceBetween(first: PointerPosition, second: PointerPosition): number {
    const deltaX = first.x - second.x;
    const deltaY = first.y - second.y;
    return Math.hypot(deltaX, deltaY);
  }
}
