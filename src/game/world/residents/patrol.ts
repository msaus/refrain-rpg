export interface VillageResidentPatrolInput {
  readonly index: number;
  readonly homeX: number;
  readonly homeZ: number;
  readonly phase: number;
  readonly time: number;
}

export interface VillageResidentPatrolPosition {
  readonly x: number;
  readonly z: number;
}

/** Resolves the authored horizontal patrol path for one village resident. */
export function calculateVillageResidentPatrolPosition(
  input: VillageResidentPatrolInput
): VillageResidentPatrolPosition {
  // The guard patrols a wider loop; other residents take short, unhurried steps.
  const patrol = input.index === 7 || input.index === 0;
  const pace = patrol ? 1.15 : 0.34;
  const radius = patrol ? 0.82 : 0.28;
  // Leon alternates between an easy walk and a brisk run; the guard keeps a steady pace.
  const patrolPhase = input.index === 0
    ? input.time * 0.95 + Math.sin(input.time * 0.42) * 0.55
    : input.time * pace;

  return {
    x: input.homeX + Math.sin(patrolPhase + input.phase) * radius,
    z: input.homeZ + Math.cos(patrolPhase * 0.85 + input.phase) * radius * 0.78
  };
}
