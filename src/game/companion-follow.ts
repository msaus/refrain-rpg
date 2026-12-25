export type FollowerOffset = readonly [number, number, number];

export interface FollowerTarget {
  x: number;
  y: number;
  z: number;
}

/**
 * Resolve a companion offset in the hero's local facing space.
 * Positive local Z is in front of the hero, so a negative Z offset trails
 * behind regardless of whether the hero is travelling north, south, east or west.
 */
export function getFollowerTarget(
  hero: FollowerTarget,
  heroYaw: number,
  localOffset: FollowerOffset
): FollowerTarget {
  const [localX, localY, localZ] = localOffset;
  const sin = Math.sin(heroYaw);
  const cos = Math.cos(heroYaw);
  return {
    x: hero.x + localX * cos + localZ * sin,
    y: hero.y + localY,
    z: hero.z - localX * sin + localZ * cos
  };
}
