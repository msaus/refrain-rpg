export interface QueenSealActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

const COMPLETE_MASK = 0b111;

export function activateQueenSeal(progress: number, sealBit: number): QueenSealActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & COMPLETE_MASK : 0;
  const validSeal = sealBit === 1 || sealBit === 2 || sealBit === 4;
  if (!validSeal || (current & sealBit) !== 0) {
    return { progress: current, changed: false, complete: current === COMPLETE_MASK };
  }
  const next = current | sealBit;
  return { progress: next, changed: true, complete: next === COMPLETE_MASK };
}
