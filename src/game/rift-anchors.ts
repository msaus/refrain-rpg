export interface RiftAnchorActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

const COMPLETE_MASK = 0b111;

export function activateRiftAnchor(progress: number, anchorBit: number): RiftAnchorActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & COMPLETE_MASK : 0;
  const validAnchor = anchorBit === 1 || anchorBit === 2 || anchorBit === 4;
  if (!validAnchor || (current & anchorBit) !== 0) {
    return { progress: current, changed: false, complete: current === COMPLETE_MASK };
  }
  const next = current | anchorBit;
  return { progress: next, changed: true, complete: next === COMPLETE_MASK };
}
