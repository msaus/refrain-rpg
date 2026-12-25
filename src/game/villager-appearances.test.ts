import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { applyVillagerTint, VILLAGER_APPEARANCES } from './villager-appearances';

describe('villager appearance profiles', () => {
  it('defines eight distinct residents with individual outfit colours', () => {
    expect(VILLAGER_APPEARANCES).toHaveLength(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.outfitTint)).size).toBe(8);
  });

  it('uses hair assets that match each resident model gender', () => {
    for (const person of VILLAGER_APPEARANCES) {
      const hairNames = person.hairStyles.join(' ');
      if (person.isFemale) {
        expect(hairNames).toMatch(/Hair_Woman|Hair_Buns|Hair_SidePart/);
      } else {
        expect(hairNames).not.toMatch(/Hair_Woman/);
      }
    }
  });

  it('reserves ranger equipment for the guard and distinct headwear for the scholar', () => {
    expect(VILLAGER_APPEARANCES.filter((person) => person.isGuard)).toHaveLength(1);
    expect(VILLAGER_APPEARANCES[7].headgear?.name).toBe('Iron_Helm');
    expect(VILLAGER_APPEARANCES[6].headgear?.name).toBe('Circlet');
  });
});

  it('applies accessory tint to single standard materials', () => {
    const material = new THREE.MeshStandardMaterial({ color: '#808080' });
    applyVillagerTint(material, new THREE.Color('#ff0000'));
    expect(material.color.r).toBeCloseTo(0.216);
    expect(material.color.g).toBe(0);
    expect(material.color.b).toBe(0);
  });
