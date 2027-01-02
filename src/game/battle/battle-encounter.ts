export type BattleEncounterPurpose = 'forest' | 'party-trial';

export interface BattleEncounterState {
  active: boolean;
  purpose: BattleEncounterPurpose;
  turn: number;
  enemyHp: number;
  enemyMaxHp: number;
}

export interface BattleEncounterTurnResult {
  accepted: boolean;
  enemyHp: number;
  turn: number;
}

export function createBattleEncounterState(): BattleEncounterState {
  return { active: false, purpose: 'forest', turn: 0, enemyHp: 0, enemyMaxHp: 0 };
}

export function startBattleEncounter(
  _current: BattleEncounterState,
  purpose: BattleEncounterPurpose,
  enemyMaxHp: number
): BattleEncounterState {
  if (!Number.isFinite(enemyMaxHp) || enemyMaxHp <= 0) {
    throw new Error('Enemy max HP must be positive');
  }
  return { active: true, purpose, turn: 0, enemyHp: enemyMaxHp, enemyMaxHp };
}

export function applyBattleEncounterTurn(
  current: BattleEncounterState,
  result: BattleEncounterTurnResult
): BattleEncounterState {
  if (!current.active || !result.accepted) return current;
  return { ...current, enemyHp: result.enemyHp, turn: result.turn };
}

export function endBattleEncounter(current: BattleEncounterState): BattleEncounterState {
  return current.active ? { ...current, active: false } : current;
}
