export type RuinSeal = 'moon' | 'sun' | 'star';
export interface RuinPuzzleResult {
  progress: number;
  complete: boolean;
  correct: boolean;
}

export const RUIN_SEAL_SEQUENCE: readonly RuinSeal[] = ['moon', 'sun', 'star'];

export function advanceRuinPuzzle(progress: number, seal: RuinSeal): RuinPuzzleResult {
  const current = Number.isFinite(progress) ? Math.max(0, Math.min(RUIN_SEAL_SEQUENCE.length, Math.floor(progress))) : 0;
  if (current >= RUIN_SEAL_SEQUENCE.length) {
    return { progress: RUIN_SEAL_SEQUENCE.length, complete: true, correct: true };
  }
  if (RUIN_SEAL_SEQUENCE[current] !== seal) {
    return { progress: 0, complete: false, correct: false };
  }
  const next = current + 1;
  return { progress: next, complete: next === RUIN_SEAL_SEQUENCE.length, correct: true };
}
