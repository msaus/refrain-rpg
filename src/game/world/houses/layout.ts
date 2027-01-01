export interface HouseLayout {
  readonly interiorId: string;
  readonly x: number;
  readonly z: number;
  readonly rotation: number;
  readonly wallColor: string;
  readonly roofColor: string;
}

export interface HouseBlockerCircle {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

type LocalBlockerCircle = readonly [x: number, z: number, radius: number];

const HOUSE_BLOCKER_SCALE = 1.55;

const HOUSE_WALL_BLOCKERS: readonly LocalBlockerCircle[] = [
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

const HOUSE_INTERIOR_FURNITURE_BLOCKERS: readonly LocalBlockerCircle[] = [
  [-1.65, -1.55, 0.92],
  [1.25, -0.35, 0.78],
  [2.45, -1.7, 0.48],
  [-2.55, 1.5, 0.52],
  [2.55, 1.55, 0.35]
];

export const HOUSE_LAYOUTS: readonly HouseLayout[] = [
  { interiorId: '0', x: -10, z: -2, rotation: -0.12, wallColor: '#d7bc94', roofColor: '#765047' },
  { interiorId: '1', x: 10, z: -5, rotation: 0.18, wallColor: '#b8c4ad', roofColor: '#526d65' },
  { interiorId: '2', x: -11, z: 9, rotation: 0.1, wallColor: '#c99f7d', roofColor: '#76534b' },
  { interiorId: '3', x: 12, z: 10, rotation: -0.2, wallColor: '#d8c8a6', roofColor: '#8a6848' }
];

function transformBlockers(
  layout: HouseLayout,
  blockers: readonly LocalBlockerCircle[],
  scale: number
): HouseBlockerCircle[] {
  const cosine = Math.cos(layout.rotation);
  const sine = Math.sin(layout.rotation);

  return blockers.map(([localX, localZ, localRadius]) => {
    const x = localX * scale;
    const z = localZ * scale;
    return {
      x: layout.x + x * cosine + z * sine,
      z: layout.z - x * sine + z * cosine,
      radius: localRadius * scale
    };
  });
}

/** World-space collision circles for the nine wall blockers on an authored house. */
export function getHouseWallBlockerCircles(layout: HouseLayout): HouseBlockerCircle[] {
  return transformBlockers(layout, HOUSE_WALL_BLOCKERS, HOUSE_BLOCKER_SCALE);
}

/** World-space collision circles for furniture inside an authored house. */
export function getHouseInteriorBlockerCircles(layout: HouseLayout): HouseBlockerCircle[] {
  return transformBlockers(layout, HOUSE_INTERIOR_FURNITURE_BLOCKERS, 1);
}
