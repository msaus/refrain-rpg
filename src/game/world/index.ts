export { addVillageProps, VILLAGE_PROP_LAYOUT } from './props';
export type { VillagePropPlacement } from './props';
export { addRoyalTownStreetProps, ROYAL_TOWN_PROP_LAYOUT } from './props';
export type { RoyalTownPropPlacement } from './props';
export { createStoryMarkerVisual } from './props';
export type { StoryMarkerVisual, StoryMarkerVisualInput } from './props';

export {
  VILLAGE_RESIDENT_INTERACTIONS,
  findNearestVillageResidentIndex,
  calculateVillageResidentPatrolPosition,
  calculateVillageResidentArmGesture,
  selectVillageResidentAnimationMode
} from './residents';
export type {
  ResidentWorldPosition,
  VillageResidentInteraction,
  VillageResidentPatrolInput,
  VillageResidentPatrolPosition,
  VillageResidentArmGesture,
  VillageResidentArmGestureInput,
  VillageResidentAnimationMode,
  VillageResidentAnimationModeInput
} from './residents';

export { getTerrainHeightAt } from './terrain';

export { addEpicWorldBackdrop } from './backdrop';
export {
  createFoliageCanopy,
  createProceduralTreeMaterials,
  createProceduralTreeVisual,
  hasRenderableFoliageCanopy,
  normalizeTreeModel
} from './trees';
export type {
  FoliageCanopyOptions,
  ProceduralTreeMaterials,
  ProceduralTreeScenePrimitives,
  ProceduralTreeVisual
} from './trees';
export { resolveHouseInteriorTransition } from './buildings';
export type { HouseInteriorCandidate, HouseInteriorTransition, InteriorLocalPosition } from './buildings';
export {
  VILLAGE_HOUSE_LAYOUT,
  createVillageHouseShellCollisionCircles,
  createVillageHouseInteriorCollisionCircles,
  createVillageHouseVisual,
  createVillageHouseInteriorVisual,
  getVillageHouseLocalPosition
} from './buildings';
export type { VillageHousePlacement, WorldCollisionCircle, WorldPosition, VillageHouseScenePrimitives } from './buildings';


export { isPlayerBlockedByCircles, resolvePlayerMovementCollision } from './collision';
export type { CollisionCircle, CollisionPosition, PlayerMovementCollisionResolution } from './collision';
