import { describe, expect, it } from 'vitest';
import { activatePowerCell } from './power-cells';

describe('collapsed future power cell activation', () => {
  it('activates all three unique cells', () => {
    const first = activatePowerCell(0, 1);
    const second = activatePowerCell(first.progress, 2);
    const third = activatePowerCell(second.progress, 4);
    expect(first).toEqual({ progress: 1, changed: true, complete: false });
    expect(second).toEqual({ progress: 3, changed: true, complete: false });
    expect(third).toEqual({ progress: 7, changed: true, complete: true });
  });

  it('does not count a duplicate cell twice', () => {
    expect(activatePowerCell(2, 2)).toEqual({ progress: 2, changed: false, complete: false });
  });

  it('rejects invalid cell identifiers and normalizes corrupt masks', () => {
    expect(activatePowerCell(0, 5)).toEqual({ progress: 0, changed: false, complete: false });
    expect(activatePowerCell(15, 1)).toEqual({ progress: 7, changed: false, complete: true });
  });
});
