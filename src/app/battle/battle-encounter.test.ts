import { describe, expect, it } from 'vitest';
import { applyBattleEncounterTurn, createBattleEncounterState, endBattleEncounter, startBattleEncounter } from './battle-encounter';

describe('battle encounter state', () => {
  it('starts inactive with a clean encounter state', () => {
    expect(createBattleEncounterState()).toEqual({ active: false, purpose: 'forest', turn: 0, enemyHp: 0, enemyMaxHp: 0 });
  });
  it('starts an encounter with a fresh turn and full enemy health', () => {
    expect(startBattleEncounter(createBattleEncounterState(), 'party-trial', 150)).toEqual({
      active: true, purpose: 'party-trial', turn: 0, enemyHp: 150, enemyMaxHp: 150
    });
  });
  it('rejects invalid enemy maximum health', () => {
    expect(() => startBattleEncounter(createBattleEncounterState(), 'forest', 0)).toThrow('Enemy max HP must be positive');
    expect(() => startBattleEncounter(createBattleEncounterState(), 'forest', Number.NaN)).toThrow('Enemy max HP must be positive');
  });
  it('applies accepted turn results', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    expect(applyBattleEncounterTurn(active, { accepted: true, enemyHp: 38, turn: 1 })).toEqual({ ...active, enemyHp: 38, turn: 1 });
  });
  it('keeps the encounter unchanged when an action is rejected', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    expect(applyBattleEncounterTurn(active, { accepted: false, enemyHp: 80, turn: 0 })).toEqual(active);
  });
  it('does not apply results after the encounter has ended', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    const ended = endBattleEncounter(active);
    expect(applyBattleEncounterTurn(ended, { accepted: true, enemyHp: 0, turn: 1 })).toEqual(ended);
  });
  it('ends only an active encounter', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    expect(endBattleEncounter(active)).toEqual({ ...active, active: false });
    expect(endBattleEncounter(createBattleEncounterState())).toEqual(createBattleEncounterState());
  });
});
