export {
  VILLAGE_HOUSE_LAYOUT,
  createVillageHouseShellCollisionCircles,
  createVillageHouseInteriorCollisionCircles,
  getVillageHouseLocalPosition
} from './layout';
export type { VillageHousePlacement, WorldCollisionCircle, WorldPosition } from './layout';

export { createVillageHouseVisual, createVillageHouseInteriorVisual } from './scene';
export type { VillageHouseScenePrimitives } from './scene';
export { resolveHouseInteriorTransition } from './interior-transition';
export type {
  HouseInteriorCandidate,
  HouseInteriorTransition,
  InteriorLocalPosition
} from './interior-transition';
