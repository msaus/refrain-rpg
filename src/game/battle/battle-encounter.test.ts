import { describe, expect, it } from 'vitest';
import {
  applyBattleEncounterTurn,
  createBattleEncounterState,
  endBattleEncounter,
  startBattleEncounter,
  type BattleEncounterPurpose,
  type BattleEncounterState,
  type BattleEncounterTurnResult
} from './index';

describe('Game Battle encounter state', () => {
  it('starts inactive with a clean encounter state', () => {
    const state: BattleEncounterState = createBattleEncounterState();
    expect(state).toEqual({
      active: false,
      purpose: 'forest',
      turn: 0,
      enemyHp: 0,
      enemyMaxHp: 0
    });
  });

  it('starts an encounter with a fresh turn and full enemy health', () => {
    const purpose: BattleEncounterPurpose = 'party-trial';
    expect(startBattleEncounter(createBattleEncounterState(), purpose, 150)).toEqual({
      active: true,
      purpose: 'party-trial',
      turn: 0,
      enemyHp: 150,
      enemyMaxHp: 150
    });
  });

  it('rejects invalid enemy maximum health', () => {
    expect(() => startBattleEncounter(createBattleEncounterState(), 'forest', 0))
      .toThrow('Enemy max HP must be positive');
    expect(() => startBattleEncounter(createBattleEncounterState(), 'forest', Number.NaN))
      .toThrow('Enemy max HP must be positive');
  });

  it('applies accepted turn results', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    const result: BattleEncounterTurnResult = { accepted: true, enemyHp: 38, turn: 1 };
    expect(applyBattleEncounterTurn(active, result)).toEqual({
      ...active,
      enemyHp: 38,
      turn: 1
    });
  });

  it('keeps the encounter unchanged when an action is rejected', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    const rejectedResult: BattleEncounterTurnResult = { accepted: false, enemyHp: 80, turn: 0 };
    expect(applyBattleEncounterTurn(active, rejectedResult)).toBe(active);
  });

  it('does not apply results after the encounter has ended', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    const ended = endBattleEncounter(active);
    expect(applyBattleEncounterTurn(ended, {
      accepted: true,
      enemyHp: 0,
      turn: 1
    })).toBe(ended);
  });

  it('ends only an active encounter', () => {
    const active = startBattleEncounter(createBattleEncounterState(), 'forest', 80);
    expect(endBattleEncounter(active)).toEqual({ ...active, active: false });
    const inactive = createBattleEncounterState();
    expect(endBattleEncounter(inactive)).toBe(inactive);
  });
});
