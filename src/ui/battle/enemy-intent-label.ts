import type { EnemyIntent } from '../../game/battle';

const ENEMY_INTENT_LABELS: Record<EnemyIntent, string> = {
  claw: '爪撃',
  'time-pulse': '時蝕波',
  'rift-rush': '裂け目突進'
};

/** Resolves the authored Japanese label for an enemy intent in the Battle UI. */
export function getEnemyIntentLabel(intent: EnemyIntent): string {
  return ENEMY_INTENT_LABELS[intent];
}
