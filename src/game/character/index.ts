export { CHARACTER_DESIGNS, PLAYABLE_CHARACTER_ORDER } from './designs';
export { RIGGED_CHARACTER_ASSETS, STATIC_CHARACTER_ASSETS, isBundledCharacterAsset, isStaticCharacterAsset } from './assets.generated';
export type { CharacterDesign, CharacterDesignId } from './designs';
export { VILLAGER_APPEARANCES } from './villager-appearances';
export type { VillagerAppearance, VillagerProp } from './villager-appearances';
export { updateCharacterLocomotion } from './motion';
export { CharacterComponent } from './component';
export { createLeonProtagonist } from './leon-protagonist';
export type { CharacterLifecycleState, CharacterComponentOptions } from './component';
export { getCharacterModelBounds, normalizeCharacterModel } from './model-bounds';
export type { CharacterNormalizationResult } from './model-bounds';
export {
  filterAnimationClipForRig,
  classifyCharacterMotion,
  selectLocomotionMotion,
  CharacterAnimationController
} from './animation-runtime';
export {
  releaseLateCharacterAssetIfDisposed,
  disposeCharacterSourceAssets,
  disposeCharacterSourceAsset,
  registerCharacterImageSourceCleanup,
  configureCharacterSceneLifecycle,
  CHARACTER_ASSETS_CONFIGURED,
  configureCharacterAssetLoaders,
  configureSharedCharacterKTX2Loader,
  cloneCharacterMeshResources,
  cloneCharacterScene,
  disposeCharacterResources,
  disposeCharacter,
  getCharacterComponent,
  failCharacterLoading,
  loadPartyCharacters,
  AnimationMixerOwner,
  disposeUncommittedCharacterModel,
  CharacterBuildScope
} from './external-runtime';
export type { PartyCharacterId } from './external-runtime';
export type { CharacterMotion } from './animation-runtime';
export { loadCharacterIntoGroup, loadStaticCharacterIntoGroup } from './external-runtime';

export { ResidentMovementSpeedTracker } from './resident-movement-speed';
export type { ResidentPosition } from './resident-movement-speed';
