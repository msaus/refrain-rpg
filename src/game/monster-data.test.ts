import { describe, expect, it } from 'vitest';
import {
  MONSTER_CATALOG,
  calculateMonsterDamage,
  getElementMultiplier,
  getMonster,
  selectMonsterAction
} from './monster-data';

describe('monster catalog', () => {
  it('contains distinct monsters across all planned eras', () => {
    const eras = new Set(Object.values(MONSTER_CATALOG).map((monster) => monster.era));
    expect(eras).toEqual(new Set(['prehistoric', 'medieval', 'civilization', 'collapse', 'future', 'time']));
    expect(Object.keys(MONSTER_CATALOG).length).toBeGreaterThanOrEqual(10);
  });

  it('reuses the existing Meshy crawler model without requiring a new generation', () => {\n    expect(getMonster('mechanical-crawler').modelPath).toBe('/assets/monsters/civilization/mechanical-crawler.glb');\n  });\n\n  it('keeps monster stats and drop chances within valid ranges', () => {
    for (const monster of Object.values(MONSTER_CATALOG)) {
      expect(monster.stats.hp).toBeGreaterThan(0);
      expect(monster.stats.speed).toBeGreaterThanOrEqual(0);
      expect(monster.drops.every((drop) => drop.chance >= 0 && drop.chance <= 1)).toBe(true);
      expect(monster.actions.length).toBeGreaterThan(0);
    }
  });

  it('selects a monster action deterministically from its behavior cycle', () => {
    const wolf = getMonster('forest-wolf');
    expect(selectMonsterAction(wolf, 0).action.id).toBe('bite');
    expect(selectMonsterAction(wolf, 1).action.id).toBe('pounce');
    expect(selectMonsterAction(wolf, 2).action.id).toBe('bite');
    expect(selectMonsterAction(wolf, 3).action.id).toBe('howl');
  });

  it('switches a boss to more dangerous action cycles as HP falls', () => {
    const boss = getMonster('time-guardian');
    expect(selectMonsterAction(boss, 0, 0.9)).toMatchObject({ phaseId: 'default', action: { id: 'rift-claw' } });
    expect(selectMonsterAction(boss, 0, 0.6)).toMatchObject({ phaseId: 'awakened', action: { id: 'time-pulse' } });
    expect(selectMonsterAction(boss, 0, 0.2)).toMatchObject({ phaseId: 'fracture', action: { id: 'chronal-collapse' } });
  });

  it('applies weakness, resistance, immunity and neutral element multipliers', () => {
    const wolf = getMonster('forest-wolf');
    expect(getElementMultiplier(wolf, 'fire')).toBe(1.5);
    expect(getElementMultiplier(wolf, 'wind')).toBe(0.5);
    expect(getElementMultiplier(getMonster('rock-giant'), 'earth')).toBe(0);
    expect(getElementMultiplier(wolf, 'water')).toBe(1);
  });

  it('uses the design damage formula and preserves immunity as zero damage', () => {
    expect(calculateMonsterDamage(30, 10, 1.5, 1.5)).toBe(45);
    expect(calculateMonsterDamage(30, 10, 1, 0)).toBe(0);
    expect(calculateMonsterDamage(5, 20, 1, 1)).toBe(1);
  });

  it('does not mutate action cycles while selecting actions', () => {
    const wolf = getMonster('forest-wolf');
    selectMonsterAction(wolf, 2);
    selectMonsterAction(wolf, 3);
    expect(wolf.ai.actionCycle).toEqual(['bite', 'pounce', 'bite', 'howl']);
  });
});
