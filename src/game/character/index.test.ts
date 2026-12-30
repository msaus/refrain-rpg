import { describe, expect, it } from 'vitest';
import { CharacterComponent, createPartyModel, type CharacterLifecycleState, type CharacterComponentOptions } from './index';
import {
  CHARACTER_DESIGNS,
  updateCharacterLocomotion,
  ResidentMovementSpeedTracker,
  PLAYABLE_CHARACTER_ORDER,
  VILLAGER_APPEARANCES,
  type CharacterDesign,
  type CharacterDesignId,
  type VillagerAppearance,
  type VillagerProp
} from './index';

const expectedPlayableIds: CharacterDesignId[] = [
  'leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'
];
const expectedVillagerIds = [
  'merchant', 'herbalist', 'tinkerer', 'apothecary',
  'blacksmith', 'farmer', 'scholar', 'guard'
];

describe('Character definition catalogue public contract', () => {
  it('exposes the character locomotion runtime through the feature entry point', () => {
    expect(updateCharacterLocomotion).toBeTypeOf('function');
  });

  it('exposes resident movement speed tracking through the feature entry point', () => {
    expect(new ResidentMovementSpeedTracker({ x: 0, z: 0 }).update({ x: 0, z: 0 }, 0.05)).toBe(0);
  });

  it('preserves all seven playable character IDs and their authored order', () => {
    expect(PLAYABLE_CHARACTER_ORDER).toEqual(expectedPlayableIds);
    expect(Object.keys(CHARACTER_DESIGNS)).toEqual(expectedPlayableIds);
  });

  it('preserves all eight villager IDs and their authored order', () => {
    expect(VILLAGER_APPEARANCES.map(({ id }) => id)).toEqual(expectedVillagerIds);
  });


  it('exposes the character visual lifecycle component through the feature entry point', () => {
    expect(CharacterComponent).toBeTypeOf('function');
  });

  it('exposes the character visual lifecycle types through the feature entry point', () => {
    const state: CharacterLifecycleState = 'ready';
    const options: CharacterComponentOptions = {};
    expect(state).toBe('ready');
    expect(options).toEqual({});
  });


  it('exposes the seven party presentation models through the Character feature entry point', () => {
    const partyIds: CharacterDesignId[] = [...expectedPlayableIds];
    expect(partyIds.map((id) => createPartyModel(id).userData.characterId)).toEqual(expectedPlayableIds);
  });

  it('exposes the existing catalogue types through the feature entry point', () => {
    const leon: CharacterDesign = CHARACTER_DESIGNS.leon;
    const villagers: readonly VillagerAppearance[] = VILLAGER_APPEARANCES;
    const firstProp: VillagerProp = villagers[0].prop;
    expect(leon.id).toBe('leon');
    expect(firstProp).toBe('satchel');
  });
});
