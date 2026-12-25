export interface ConvergenceFragmentActivation {
  progress: number;
  changed: boolean;
  complete: boolean;
}

const COMPLETE_MASK = 0b111;

export function activateConvergenceFragment(progress: number, fragmentBit: number): ConvergenceFragmentActivation {
  const current = Number.isFinite(progress) ? Math.max(0, Math.floor(progress)) & COMPLETE_MASK : 0;
  const validFragment = fragmentBit === 1 || fragmentBit === 2 || fragmentBit === 4;
  if (!validFragment || (current & fragmentBit) !== 0) {
    return { progress: current, changed: false, complete: current === COMPLETE_MASK };
  }
  const next = current | fragmentBit;
  return { progress: next, changed: true, complete: next === COMPLETE_MASK };
}
