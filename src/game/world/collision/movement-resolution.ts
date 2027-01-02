import { isPlayerBlockedByCircles, type CollisionCircle } from './circle-query';

export interface CollisionPosition {
  readonly x: number;
  readonly z: number;
}

export interface PlayerMovementCollisionResolution {
  readonly position: CollisionPosition;
  readonly blockedX: boolean;
  readonly blockedZ: boolean;
}

/**
 * Resolves movement one axis at a time, checking X before Z.
 * The Z check uses the accepted X coordinate so wall sliding remains possible.
 */
export function resolvePlayerMovementCollision(
  currentPosition: CollisionPosition,
  proposedPosition: CollisionPosition,
  obstacles: readonly CollisionCircle[]
): PlayerMovementCollisionResolution {
  const blockedX = isPlayerBlockedByCircles(proposedPosition.x, currentPosition.z, obstacles);
  const acceptedX = blockedX ? currentPosition.x : proposedPosition.x;
  const blockedZ = isPlayerBlockedByCircles(acceptedX, proposedPosition.z, obstacles);
  const acceptedZ = blockedZ ? currentPosition.z : proposedPosition.z;

  return {
    position: { x: acceptedX, z: acceptedZ },
    blockedX,
    blockedZ
  };
}
