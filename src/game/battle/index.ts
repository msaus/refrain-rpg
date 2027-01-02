export { getEnemyIntent, resolveEnemyIntent, type EnemyIntent, type EnemyIntentResolution } from './battle-ai';
export {
  PARTY_BATTLE_ACTION_COSTS,
  resolvePartyBattleTurn,
  type PartyBattleAction,
  type PartyBattleResolution,
  type PartyBattleSnapshot
} from './battle-system';
export {
  MONSTER_CATALOG,
  calculateMonsterDamage,
  getElementMultiplier,
  getMonster,
  selectMonsterAction,
  type Element,
  type ElementAffinity,
  type MonsterActionData,
  type MonsterActionKind,
  type MonsterAiPhase,
  type MonsterData,
  type MonsterEra,
  type MonsterId,
  type MonsterRank,
  type MonsterStats,
  type SelectedMonsterAction
} from './monster-data';
export {
  applyBattleEncounterTurn,
  createBattleEncounterState,
  endBattleEncounter,
  startBattleEncounter
} from './battle-encounter';
export type {
  BattleEncounterPurpose,
  BattleEncounterState,
  BattleEncounterTurnResult
} from './battle-encounter';
