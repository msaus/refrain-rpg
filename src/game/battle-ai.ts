export type EnemyIntent = 'claw' | 'time-pulse' | 'rift-rush';

export interface EnemyIntentResolution {
  damage: number;
  message: string;
}

const INTENT_CYCLE: readonly EnemyIntent[] = ['claw', 'time-pulse', 'rift-rush'];
const BASE_DAMAGE: Record<EnemyIntent, number> = {
  claw: 8,
  'time-pulse': 12,
  'rift-rush': 16
};
const INTENT_MESSAGES: Record<EnemyIntent, string> = {
  claw: '時蝕の獣の爪撃！',
  'time-pulse': '時蝕の獣の時蝕波！',
  'rift-rush': '時蝕の獣の裂け目突進！'
};

export function getEnemyIntent(turn: number): EnemyIntent {
  const safeTurn = Number.isFinite(turn) ? Math.max(0, Math.floor(turn)) : 0;
  return INTENT_CYCLE[safeTurn % INTENT_CYCLE.length];
}

export function resolveEnemyIntent(
  intent: EnemyIntent,
  options: { guarded?: boolean; interrupted?: boolean } = {}
): EnemyIntentResolution {
  if (options.interrupted) {
    return { damage: 0, message: '時環連携が決まり、敵の攻撃を中断した！' };
  }
  const baseDamage = BASE_DAMAGE[intent];
  if (options.guarded) {
    return {
      damage: Math.floor(baseDamage * 0.25),
      message: `${INTENT_MESSAGES[intent]} グランの盾が衝撃を受け止めた！`
    };
  }
  return { damage: baseDamage, message: INTENT_MESSAGES[intent] };
}
