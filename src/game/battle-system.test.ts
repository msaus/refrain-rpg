import { describe, expect, it } from 'vitest';
import { resolvePartyBattleTurn, type PartyBattleSnapshot } from './battle-system';

const initial: PartyBattleSnapshot = {
  playerHp: 70, playerMp: 30, enemyHp: 80, enemyMaxHp: 80, turn: 0
};

describe('party battle turn resolution', () => {
  it('applies Leon damage, spends MP, and resolves the enemy response', () => {
    const result = resolvePartyBattleTurn(initial, 'leon');
    expect(result.accepted).toBe(true);
    expect(result.state).toMatchObject({ playerHp: 62, playerMp: 22, enemyHp: 38, turn: 1 });
    expect(result.damage).toBe(42);
    expect(result.enemyDamage).toBe(8);
    expect(result.victory).toBe(false);
  });

  it('heals without exceeding the HP cap and still resolves the enemy turn', () => {
    const result = resolvePartyBattleTurn({ ...initial, playerHp: 95 }, 'seria');
    expect(result.state).toMatchObject({ playerHp: 100, playerMp: 20, enemyHp: 80, turn: 1 });
    expect(result.damage).toBe(0);
  });

  it('reduces enemy damage when Gran guards', () => {
    const result = resolvePartyBattleTurn(initial, 'gran');
    expect(result.state).toMatchObject({ playerHp: 68, playerMp: 22, enemyHp: 55, turn: 1 });
    expect(result.enemyDamage).toBe(2);
  });

  it('lets the three-person combo interrupt the enemy response', () => {
    const result = resolvePartyBattleTurn(initial, 'combo');
    expect(result.state).toMatchObject({ playerHp: 70, playerMp: 16, enemyHp: 0, turn: 0 });
    expect(result.enemyDamage).toBe(0);
    expect(result.victory).toBe(true);
  });

  it('does not consume a turn or mutate resources when MP is insufficient', () => {
    const result = resolvePartyBattleTurn({ ...initial, playerMp: 7 }, 'leon');
    expect(result.accepted).toBe(false);
    expect(result.state).toEqual({ ...initial, playerMp: 7 });
    expect(result.enemyDamage).toBe(0);
    expect(result.victory).toBe(false);
  });

  it('does not let the enemy retaliate after a lethal party action', () => {
    const result = resolvePartyBattleTurn({ ...initial, enemyHp: 20 }, 'leon');
    expect(result.victory).toBe(true);
    expect(result.state.enemyHp).toBe(0);
    expect(result.enemyDamage).toBe(0);
    expect(result.state.turn).toBe(0);
  });

  it('does not mutate the input snapshot', () => {
    const snapshot = { ...initial };
    resolvePartyBattleTurn(snapshot, 'leon');
    expect(snapshot).toEqual(initial);
  });
});
