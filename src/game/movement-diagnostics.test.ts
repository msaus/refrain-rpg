import { describe, expect, it } from 'vitest';
import { formatMovementDiagnosticLog, hasRequiredMovementTimingMarks } from './movement-diagnostics';

describe('hasRequiredMovementTimingMarks', () => {
  it('recognizes the exact frame-loop mark names emitted by the renderer', () => {
    expect(hasRequiredMovementTimingMarks([
      'game:movement-update:start',
      'game:movement-update:end',
      'game:render:start',
      'game:render:end'
    ])).toBe(true);
  });

  it('rejects an incomplete timing-mark set', () => {
    expect(hasRequiredMovementTimingMarks([
      'game:movement-update:start',
      'game:movement-update:end',
      'game:render:start'
    ])).toBe(false);
  });
});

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
