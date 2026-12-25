export interface FutureDataActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

const COMPLETE_MASK = 0b111;

export function activateFutureData(progress: number, shardBit: number): FutureDataActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & COMPLETE_MASK : 0;
  const validShard = shardBit === 1 || shardBit === 2 || shardBit === 4;
  if (!validShard || (current & shardBit) !== 0) {
    return { progress: current, changed: false, complete: current === COMPLETE_MASK };
  }
  const next = current | shardBit;
  return { progress: next, changed: true, complete: next === COMPLETE_MASK };
}
