export { addVillageProps, VILLAGE_PROP_LAYOUT } from './props';
export type { VillagePropPlacement } from './props';
export { addRoyalTownStreetProps, ROYAL_TOWN_PROP_LAYOUT } from './props';
export type { RoyalTownPropPlacement } from './props';

export {
  HOUSE_LAYOUTS,
  getHouseWallBlockerCircles,
  getHouseInteriorBlockerCircles
} from './houses';
export type { HouseLayout, HouseBlockerCircle } from './houses';

export { addEpicWorldBackdrop } from './backdrop';
export {
  createFoliageCanopy,
  createProceduralTreeMaterials,
  hasRenderableFoliageCanopy,
  normalizeTreeModel
} from './trees';
export type { FoliageCanopyOptions, ProceduralTreeMaterials } from './trees';
