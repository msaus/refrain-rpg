import { describe, expect, it } from 'vitest';
import { formatMovementDiagnosticLog } from './movement-diagnostics';

describe('formatMovementDiagnosticLog', () => {
  it('emits one structured line without dropping the final frame and movement fields', () => {
    const diagnostic = {
      project: 'webkit-mobile',
      samples: [{
        callbackCount: 12,
        movementUpdateCount: 8,
        blockedX: false,
        blockedZ: true,
        proposed: { x: 1.25, z: 3.5 },
        after: { x: 1.25, z: 3.5 }
      }]
    };

    const line = formatMovementDiagnosticLog(diagnostic);

    expect(line.split('\n')).toHaveLength(1);
    expect(line.startsWith('[movement-diagnostics] ')).toBe(true);
    expect(JSON.parse(line.slice('[movement-diagnostics] '.length))).toEqual(diagnostic);
  });
});
