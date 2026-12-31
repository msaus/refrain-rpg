/**
 * Format one complete movement diagnostic as a single CI-searchable log line.
 * Keep this pure so the serialization contract can be verified independently.
 */
export function formatMovementDiagnosticLog(diagnostic: unknown): string {
  return `[movement-diagnostics] ${JSON.stringify(diagnostic)}`;
}

const requiredMovementTimingMarks = [
  'game:movement-update:start',
  'game:movement-update:end',
  'game:render:start',
  'game:render:end'
] as const;

/**
 * Return true only when all exact frame-loop timing marks are present.
 */
export function hasRequiredMovementTimingMarks(names: readonly string[]): boolean {
  return requiredMovementTimingMarks.every((requiredName) => names.includes(requiredName));
}
