export { addVillageProps, VILLAGE_PROP_LAYOUT } from './props/village-props';
export type { VillagePropPlacement } from './props/village-props';
export { addRoyalTownStreetProps, ROYAL_TOWN_PROP_LAYOUT } from './props/royal-town-props';
export type { RoyalTownPropPlacement } from './props/royal-town-props';

export { addEpicWorldBackdrop } from './backdrop';
export {
  createFoliageCanopy,
  createProceduralTreeMaterials,
  hasRenderableFoliageCanopy,
  normalizeTreeModel
} from './trees/tree-asset-runtime';
export type { FoliageCanopyOptions, ProceduralTreeMaterials } from './trees/tree-asset-runtime';
