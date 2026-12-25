import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createPartyModel, type PartyCharacterId } from './party-models';

const partyIds: PartyCharacterId[] = ['leon', 'seria', 'rize', 'gran', 'gear', 'asha', 'zelevan'];

describe('external party character roots', () => {
  it('creates an independent, empty gameplay transform for every party member', () => {
    const models = partyIds.map((id) => createPartyModel(id));
    expect(models).toHaveLength(7);
    expect(new Set(models).size).toBe(7);
    models.forEach((model, index) => {
      expect(model).toBeInstanceOf(THREE.Group);
      expect(model.name).toBe(`Party_${partyIds[index]}`);
      expect(model.userData.characterId).toBe(partyIds[index]);
      // Character geometry and rigs are supplied by the corresponding R2 GLB.
      expect(model.children).toHaveLength(0);
    });
  });

  it('keeps every supported character id distinct and stable', () => {
    const names = partyIds.map((id) => createPartyModel(id).name);
    expect(new Set(names).size).toBe(partyIds.length);
    expect(names).toEqual(partyIds.map((id) => `Party_${id}`));
  });

  it('does not create a humanoid rig for the mechanical Gear character', () => {
    const gear = createPartyModel('gear');
    expect(gear.userData.walkArms).toBeUndefined();
    expect(gear.userData.walkLegs).toBeUndefined();
    expect(gear.getObjectByName('Torso')).toBeUndefined();
  });
});
