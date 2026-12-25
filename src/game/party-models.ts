import * as THREE from 'three';
import type { PartyCharacterId } from './external-character-runtime';

export type { PartyCharacterId } from './external-character-runtime';

/** Gameplay transform only; all character geometry is loaded from external GLB assets. */
export function createPartyModel(id: PartyCharacterId): THREE.Group {
  const root = new THREE.Group();
  root.name = `Party_${id}`;
  root.userData.characterId = id;
  return root;
}
