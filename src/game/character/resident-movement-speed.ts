export interface ResidentPosition {
  readonly x: number;
  readonly z: number;
}

/**
 * Pairs each position displacement with the frame duration during which that
 * displacement occurred. The current sample's duration belongs to the next
 * displacement, because resident positions are updated later in the frame.
 */
export class ResidentMovementSpeedTracker {
  private previousPosition: ResidentPosition;
  private previousFrameDelta = 0;

  constructor(initialPosition: ResidentPosition) {
    this.previousPosition = { x: initialPosition.x, z: initialPosition.z };
  }

  update(position: ResidentPosition, frameDelta: number): number {
    const dx = position.x - this.previousPosition.x;
    const dz = position.z - this.previousPosition.z;
    const distance = Math.hypot(dx, dz);
    const speed = this.previousFrameDelta > 0 && Number.isFinite(distance)
      ? distance / this.previousFrameDelta
      : 0;

    this.previousPosition = { x: position.x, z: position.z };
    this.previousFrameDelta = Number.isFinite(frameDelta) && frameDelta > 0
      ? frameDelta
      : 0;

    return Number.isFinite(speed) ? speed : 0;
  }
}
