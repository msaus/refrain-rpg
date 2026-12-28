import { describe, expect, it } from 'vitest';
import {
  ATB_GAUGE_MAX,
  advanceAtb,
  beginAtbCommandSelection,
  createAtbBattleState,
  isAtbReady,
  resolveAtbAction,
  setAtbMode
} from './atb-system';

const initial = () => createAtbBattleState([
  { id: 'leon', side: 'party', speed: 14 },
  { id: 'seria', side: 'party', speed: 12 },
  { id: 'beast', side: 'enemy', speed: 10 }
]);

describe('ATB battle foundation', () => {
  it('fills each gauge according to combatant speed', () => {
    const next = advanceAtb(initial(), 1);
    expect(next.combatants.map(({ gauge }) => gauge)).toEqual([140, 120, 100]);
  });

  it('marks a combatant ready at the full gauge threshold and clamps overflow', () => {
    const state = createAtbBattleState([
      { id: 'fast', side: 'party', speed: 200 }
    ]);
    const next = advanceAtb(state, 1);
    expect(next.combatants[0].gauge).toBe(ATB_GAUGE_MAX);
    expect(isAtbReady(next.combatants[0])).toBe(true);
    expect(advanceAtb(next, 5).combatants[0].gauge).toBe(ATB_GAUGE_MAX);
  });

  it('pauses all gauges in Wait mode while a party command is being selected', () => {
    const ready = createAtbBattleState([
      { id: 'leon', side: 'party', speed: 14, gauge: ATB_GAUGE_MAX },
      { id: 'beast', side: 'enemy', speed: 10, gauge: 400 }
    ], 'wait');
    const selecting = beginAtbCommandSelection(ready, 'leon');
    expect(advanceAtb(selecting, 2).combatants.map(({ gauge }) => gauge))
      .toEqual([ATB_GAUGE_MAX, 400]);
  });

  it('continues advancing in Active mode during command selection', () => {
    const ready = createAtbBattleState([
      { id: 'leon', side: 'party', speed: 14, gauge: ATB_GAUGE_MAX },
      { id: 'beast', side: 'enemy', speed: 10, gauge: 400 }
    ]);
    const selecting = beginAtbCommandSelection(ready, 'leon');
    const active = setAtbMode(selecting, 'active');
    expect(advanceAtb(active, 2).combatants.map(({ gauge }) => gauge))
      .toEqual([ATB_GAUGE_MAX, 600]);
  });

  it('continues advancing in Wait mode when no command is being selected', () => {
    const waiting = setAtbMode(initial(), 'wait');
    expect(advanceAtb(waiting, 1).combatants.map(({ gauge }) => gauge))
      .toEqual([140, 120, 100]);
  });

  it('consumes a ready turn and clears its command-selection pause', () => {
    const ready = createAtbBattleState([
      { id: 'leon', side: 'party', speed: 14, gauge: ATB_GAUGE_MAX },
      { id: 'beast', side: 'enemy', speed: 10, gauge: 650 }
    ], 'wait');
    const selecting = beginAtbCommandSelection(ready, 'leon');
    const resolved = resolveAtbAction(selecting, 'leon');
    expect(resolved.commandSelectionFor).toBeNull();
    expect(resolved.combatants.map(({ gauge }) => gauge)).toEqual([0, 650]);
    expect(advanceAtb(resolved, 1).combatants.map(({ gauge }) => gauge)).toEqual([140, 750]);
  });

  it('does not open command selection or consume a turn before the gauge is full', () => {
    const state = initial();
    expect(beginAtbCommandSelection(state, 'leon').commandSelectionFor).toBeNull();
    expect(resolveAtbAction(state, 'leon').combatants).toEqual(state.combatants);
  });

  it('does not mutate the input state and ignores invalid elapsed time', () => {
    const state = initial();
    expect(advanceAtb(state, Number.NaN)).toEqual(state);
    expect(state.combatants.every(({ gauge }) => gauge === 0)).toBe(true);
  });
});
