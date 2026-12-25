export interface VillagerAppearance {
  readonly isFemale: boolean;
  readonly isGuard: boolean;
  readonly scale: number;
  readonly hairStyles: readonly string[];
  readonly hairTint: string;
  readonly outfitTint: string;
  readonly headgear?: { readonly name: string; readonly tint: string };
}

/**
 * Eight village residents are intentionally not palette-only variants.
 * Gender-matched hair assets, profession-specific headwear and outfit tints
 * make their silhouettes readable even when viewed at gameplay camera distance.
 */
export const VILLAGER_APPEARANCES: readonly VillagerAppearance[] = [
  { isFemale: false, isGuard: false, scale: 0.98, hairStyles: ['Hair_SimpleParted'], hairTint: '#4a3027', outfitTint: '#a64f42' },
  { isFemale: true, isGuard: false, scale: 1.02, hairStyles: ['Hair_Woman_Long'], hairTint: '#9a6844', outfitTint: '#477b68' },
  { isFemale: false, isGuard: false, scale: 0.94, hairStyles: ['Hair_Man_TiedUp'], hairTint: '#302b35', outfitTint: '#c18a42' },
  { isFemale: true, isGuard: false, scale: 1.0, hairStyles: ['Hair_Buns'], hairTint: '#6c4a38', outfitTint: '#526b9a' },
  { isFemale: false, isGuard: false, scale: 0.96, hairStyles: ['Hair_Man_SidePart', 'Beard_Stubble'], hairTint: '#514039', outfitTint: '#8b5b86' },
  { isFemale: false, isGuard: false, scale: 1.04, hairStyles: ['Hair_SimpleParted'], hairTint: '#d0a45e', outfitTint: '#b5a06b' },
  { isFemale: true, isGuard: false, scale: 0.98, hairStyles: ['Hair_SidePart'], hairTint: '#382b2a', outfitTint: '#527d91', headgear: { name: 'Circlet', tint: '#c4a35e' } },
  { isFemale: false, isGuard: true, scale: 1.08, hairStyles: ['Hair_Buzzed', 'Beard_Short'], hairTint: '#4a3027', outfitTint: '#52635b', headgear: { name: 'Iron_Helm', tint: '#9ba8b2' } }
] as const;

import * as THREE from 'three';

/** Apply a colour multiplier to standard materials used by villager accessories. */
export function applyVillagerTint(material: THREE.Material, tint: THREE.Color): void {
  if (material instanceof THREE.MeshStandardMaterial) {
    material.color.multiply(tint);
  }
}
