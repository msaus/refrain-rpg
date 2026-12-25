import { describe, expect, it } from 'vitest';
import { VILLAGER_APPEARANCES } from './villager-appearances';

describe('villager appearance profiles', () => {
  it('defines eight residents with unique identities, silhouettes, proportions and props', () => {
    expect(VILLAGER_APPEARANCES).toHaveLength(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.outfitTint)).size).toBe(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.id)).size).toBe(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.role)).size).toBe(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.prop)).size).toBe(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.silhouette)).size).toBe(8);
    expect(new Set(VILLAGER_APPEARANCES.map((person) => person.bodyScale.join(','))).size).toBe(8);
    for (const person of VILLAGER_APPEARANCES) {
      expect(person.silhouette.length).toBeGreaterThan(0);
      expect(person.bodyScale).toHaveLength(3);
      expect(person.bodyScale.every((axis) => axis >= 0.85 && axis <= 1.15)).toBe(true);
    }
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
