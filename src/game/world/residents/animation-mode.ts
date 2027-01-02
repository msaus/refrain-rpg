export type VillageResidentAnimationMode = 'idle' | 'walk' | 'run';

export interface VillageResidentAnimationModeInput {
  readonly residentId?: string;
  readonly speed: number;
  readonly time: number;
}

/**
 * Selects the resident's animation mode without depending on Three.js actions.
 * The thresholds and Leon showcase cadence preserve the existing frame-loop policy.
 */
export function selectVillageResidentAnimationMode({
  residentId,
  speed,
  time,
}: VillageResidentAnimationModeInput): VillageResidentAnimationMode {
  if (!(speed > 0.035)) return 'idle';

  const shouldRun = residentId === 'leon-villager'
    ? Math.sin(time * 0.42) > 0.15
    : speed > 0.85;

  return shouldRun ? 'run' : 'walk';
}
