export type AtbMode = 'active' | 'wait';
export type AtbSide = 'party' | 'enemy';

export const ATB_GAUGE_MAX = 1000;
export const ATB_SPEED_SCALE = 10;

export interface AtbCombatant {
  id: string;
  side: AtbSide;
  speed: number;
  gauge: number;
}

export interface AtbBattleState {
  mode: AtbMode;
  combatants: AtbCombatant[];
  commandSelectionFor: string | null;
}

/** Creates an independent ATB state with all gauges initially empty. */
export function createAtbBattleState(
  combatants: ReadonlyArray<Omit<AtbCombatant, 'gauge'> & { gauge?: number }>,
  mode: AtbMode = 'active'
): AtbBattleState {
  return {
    mode,
    commandSelectionFor: null,
    combatants: combatants.map((combatant) => ({
      ...combatant,
      speed: Number.isFinite(combatant.speed) ? Math.max(0, combatant.speed) : 0,
      gauge: clampGauge(combatant.gauge ?? 0)
    }))
  };
}

/**
 * Advances every non-ready gauge using speed.
 * In Wait mode, time pauses only while a party member is choosing a command.
 */
export function advanceAtb(
  state: AtbBattleState,
  deltaSeconds: number
): AtbBattleState {
  const delta = Number.isFinite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
  const isWaitingForCommand = state.mode === 'wait' && state.commandSelectionFor !== null;

  return {
    ...state,
    combatants: state.combatants.map((combatant) => {
      if (isWaitingForCommand || combatant.gauge >= ATB_GAUGE_MAX) {
        return { ...combatant };
      }
      return {
        ...combatant,
        gauge: clampGauge(combatant.gauge + combatant.speed * ATB_SPEED_SCALE * delta)
      };
    })
  };
}

/** Opens command selection only for a party member whose ATB gauge is full. */
export function beginAtbCommandSelection(
  state: AtbBattleState,
  combatantId: string
): AtbBattleState {
  const combatant = state.combatants.find((entry) => entry.id === combatantId);
  if (!combatant || combatant.side !== 'party' || combatant.gauge < ATB_GAUGE_MAX) {
    return cloneAtbState(state);
  }
  return { ...state, commandSelectionFor: combatantId, combatants: state.combatants.map((entry) => ({ ...entry })) };
}

/** Consumes a ready combatant's turn and resets only that combatant's gauge. */
export function resolveAtbAction(
  state: AtbBattleState,
  combatantId: string
): AtbBattleState {
  const combatant = state.combatants.find((entry) => entry.id === combatantId);
  if (!combatant || combatant.gauge < ATB_GAUGE_MAX) return cloneAtbState(state);

  return {
    ...state,
    commandSelectionFor: state.commandSelectionFor === combatantId ? null : state.commandSelectionFor,
    combatants: state.combatants.map((entry) => ({
      ...entry,
      gauge: entry.id === combatantId ? 0 : entry.gauge
    }))
  };
}

export function setAtbMode(state: AtbBattleState, mode: AtbMode): AtbBattleState {
  return { ...state, mode, combatants: state.combatants.map((entry) => ({ ...entry })) };
}

export function isAtbReady(combatant: AtbCombatant): boolean {
  return combatant.gauge >= ATB_GAUGE_MAX;
}

function clampGauge(gauge: number): number {
  return Number.isFinite(gauge) ? Math.min(ATB_GAUGE_MAX, Math.max(0, gauge)) : 0;
}

function cloneAtbState(state: AtbBattleState): AtbBattleState {
  return { ...state, combatants: state.combatants.map((entry) => ({ ...entry })) };
}
