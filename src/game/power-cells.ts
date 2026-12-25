export interface PowerCellActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

const COMPLETE_MASK = 0b111;

export function activatePowerCell(progress: number, cellBit: number): PowerCellActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & COMPLETE_MASK : 0;
  const validCell = cellBit === 1 || cellBit === 2 || cellBit === 4;
  if (!validCell || (current & cellBit) !== 0) {
    return { progress: current, changed: false, complete: current === COMPLETE_MASK };
  }
  const next = current | cellBit;
  return { progress: next, changed: true, complete: next === COMPLETE_MASK };
}
