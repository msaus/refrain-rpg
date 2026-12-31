/**
 * Format one complete movement diagnostic as a single CI-searchable log line.
 * Keep this pure so the serialization contract can be verified independently.
 */
export function formatMovementDiagnosticLog(diagnostic: unknown): string {
  return `[movement-diagnostics] ${JSON.stringify(diagnostic)}`;
}
