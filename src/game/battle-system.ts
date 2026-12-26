import { getEnemyIntent, resolveEnemyIntent, type EnemyIntent } from './battle-ai';

export type PartyBattleAction = 'leon' | 'seria' | 'gran' | 'combo';

export interface PartyBattleSnapshot {
  playerHp: number;
  playerMp: number;
  enemyHp: number;
  enemyMaxHp: number;
  turn: number;
}

export interface PartyBattleResolution {
  accepted: boolean;
  state: PartyBattleSnapshot;
  intent: EnemyIntent;
  damage: number;
  enemyDamage: number;
  actionMessage: string;
  enemyMessage: string;
  victory: boolean;
}

const ACTIONS: Record<PartyBattleAction, {
  cost: number;
  damage: number;
  healing: number;
  guarded: boolean;
  interrupted: boolean;
  message: string;
}> = {
  leon: { cost: 8, damage: 42, healing: 0, guarded: false, interrupted: false, message: 'レオンの「蒼閃斬」！' },
  seria: { cost: 10, damage: 0, healing: 24, guarded: false, interrupted: false, message: 'セリアの「やすらぎ」！ レオンのHPを回復した。' },
  gran: { cost: 8, damage: 25, healing: 0, guarded: true, interrupted: false, message: 'グランの「守りの一撃」！' },
  combo: { cost: 14, damage: 110, healing: 0, guarded: false, interrupted: true, message: '3人の「時環連携」！ 三つの力が重なり、強烈な一撃を放った！' }
};

export const PARTY_BATTLE_ACTION_COSTS: Readonly<Record<PartyBattleAction, number>> =
  Object.freeze(Object.fromEntries(
    Object.entries(ACTIONS).map(([action, definition]) => [action, definition.cost])
  ) as Record<PartyBattleAction, number>);

/** Resolve one complete party action and the enemy response as a pure state transition. */
export function resolvePartyBattleTurn(
  snapshot: PartyBattleSnapshot,
  action: PartyBattleAction
): PartyBattleResolution {
  const definition = ACTIONS[action];
  const intent = getEnemyIntent(snapshot.turn);

  if (snapshot.playerMp < definition.cost) {
    return {
      accepted: false,
      state: { ...snapshot },
      intent,
      damage: 0,
      enemyDamage: 0,
      actionMessage: 'MPが足りない！ 必要MP：' + definition.cost,
      enemyMessage: '',
      victory: false
    };
  }

  const playerMp = Math.max(0, snapshot.playerMp - definition.cost);
  const playerHp = Math.min(100, snapshot.playerHp + definition.healing);
  const enemyHp = Math.max(0, snapshot.enemyHp - definition.damage);

  if (enemyHp === 0) {
    return {
      accepted: true,
      state: { ...snapshot, playerHp, playerMp, enemyHp },
      intent,
      damage: definition.damage,
      enemyDamage: 0,
      actionMessage: definition.message,
      enemyMessage: '',
      victory: true
    };
  }

  const enemyTurn = resolveEnemyIntent(intent, {
    guarded: definition.guarded,
    interrupted: definition.interrupted
  });

  return {
    accepted: true,
    state: {
      ...snapshot,
      playerHp: Math.max(1, playerHp - enemyTurn.damage),
      playerMp,
      enemyHp,
      turn: snapshot.turn + 1
    },
    intent,
    damage: definition.damage,
    enemyDamage: enemyTurn.damage,
    actionMessage: definition.message,
    enemyMessage: enemyTurn.message,
    victory: false
  };
}
