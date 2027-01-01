export interface VillageHousePlacement {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly rotation: number;
  readonly wallColor: string;
  readonly roofColor: string;
}

export interface WorldPosition {
  readonly x: number;
  readonly z: number;
}

export interface WorldCollisionCircle extends WorldPosition {
  readonly radius: number;
}

type LocalCollisionBlocker = readonly [localX: number, localZ: number, radius: number];

const HOUSE_HORIZONTAL_SCALE = 1.55;

const SHELL_BLOCKERS: readonly LocalCollisionBlocker[] = [
  [-2.15, -1.75, 0.72],
  [2.15, -1.75, 0.72],
  [-2.15, 1.75, 0.72],
  [2.15, 1.75, 0.72],
  [-2.35, 0, 0.72],
  [2.35, 0, 0.72],
  [0, -2.05, 0.75],
  [-1.45, 2.05, 0.62],
  [1.45, 2.05, 0.62]
];

const INTERIOR_BLOCKERS: readonly LocalCollisionBlocker[] = [
  [-1.65, -1.55, 0.92],
  [1.25, -0.35, 0.78],
  [2.45, -1.7, 0.48],
  [-2.55, 1.5, 0.52],
  [2.55, 1.55, 0.35]
];

export const VILLAGE_HOUSE_LAYOUT: readonly VillageHousePlacement[] = [
  { id: '0', x: -10, z: -2, rotation: -0.12, wallColor: '#d7bc94', roofColor: '#765047' },
  { id: '1', x: 10, z: -5, rotation: 0.18, wallColor: '#b8c4ad', roofColor: '#526d65' },
  { id: '2', x: -11, z: 9, rotation: 0.1, wallColor: '#c99f7d', roofColor: '#76534b' },
  { id: '3', x: 12, z: 10, rotation: -0.2, wallColor: '#d8c8a6', roofColor: '#8a6848' }
];

function transformLocalBlockers(
  placement: VillageHousePlacement,
  blockers: readonly LocalCollisionBlocker[],
  scale: number
): WorldCollisionCircle[] {
  const cos = Math.cos(placement.rotation);
  const sin = Math.sin(placement.rotation);
  return blockers.map(([localX, localZ, radius]) => {
    const scaledX = localX * scale;
    const scaledZ = localZ * scale;
    return {
      x: placement.x + cos * scaledX + sin * scaledZ,
      z: placement.z - sin * scaledX + cos * scaledZ,
      radius: radius * scale
    };
  });
}

/** Returns the authored shell collision circles in world-space coordinates. */
export function createVillageHouseShellCollisionCircles(
  placement: VillageHousePlacement
): WorldCollisionCircle[] {
  return transformLocalBlockers(placement, SHELL_BLOCKERS, HOUSE_HORIZONTAL_SCALE);
}

/** Returns the authored furniture collision circles in world-space coordinates. */
export function createVillageHouseInteriorCollisionCircles(
  placement: VillageHousePlacement
): WorldCollisionCircle[] {
  return transformLocalBlockers(placement, INTERIOR_BLOCKERS, 1);
}

/** Converts a world-space point into the house's local X/Z coordinate frame. */
export function getVillageHouseLocalPosition(
  placement: Pick<VillageHousePlacement, 'x' | 'z' | 'rotation'>,
  worldPosition: WorldPosition
): WorldPosition {
  const deltaX = worldPosition.x - placement.x;
  const deltaZ = worldPosition.z - placement.z;
  const cos = Math.cos(placement.rotation);
  const sin = Math.sin(placement.rotation);
  return {
    x: cos * deltaX - sin * deltaZ,
    z: sin * deltaX + cos * deltaZ
  };
}
