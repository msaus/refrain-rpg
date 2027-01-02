export interface CollisionCircle {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

const PLAYER_COLLISION_RADIUS = 0.42;

/**
 * Returns whether a player-sized circle overlaps any world obstacle in the X/Z plane.
 * Exact tangency remains passable to preserve the current strict boundary.
 */
export function isPlayerBlockedByCircles(
  worldX: number,
  worldZ: number,
  obstacles: readonly CollisionCircle[]
): boolean {
  return obstacles.some((obstacle) => {
    const dx = worldX - obstacle.x;
    const dz = worldZ - obstacle.z;
    const minDistance = obstacle.radius + PLAYER_COLLISION_RADIUS;
    return dx * dx + dz * dz < minDistance * minDistance;
  });
}
