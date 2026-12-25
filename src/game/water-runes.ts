export const WATER_RUNE_COMPLETE_MASK = 0b111;

export interface WaterRuneActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

export function activateWaterRune(progress: number, runeBit: number): WaterRuneActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & WATER_RUNE_COMPLETE_MASK : 0;
  const validRune = runeBit === 1 || runeBit === 2 || runeBit === 4;
  if (!validRune || (current & runeBit) !== 0) {
    return { progress: current, changed: false, complete: current === WATER_RUNE_COMPLETE_MASK };
  }
  const next = current | runeBit;
  return { progress: next, changed: true, complete: next === WATER_RUNE_COMPLETE_MASK };
}
