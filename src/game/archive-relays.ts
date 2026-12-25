export interface ArchiveRelayActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

const COMPLETE_MASK = 0b111;

export function activateArchiveRelay(progress: number, relayBit: number): ArchiveRelayActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & COMPLETE_MASK : 0;
  const validRelay = relayBit === 1 || relayBit === 2 || relayBit === 4;
  if (!validRelay || (current & relayBit) !== 0) {
    return { progress: current, changed: false, complete: current === COMPLETE_MASK };
  }
  const next = current | relayBit;
  return { progress: next, changed: true, complete: next === COMPLETE_MASK };
}
