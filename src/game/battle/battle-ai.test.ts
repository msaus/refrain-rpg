import { describe, expect, it } from 'vitest';
import { getEnemyIntent, resolveEnemyIntent } from './battle-ai';

describe('enemy telegraph cycle', () => {
  it('repeats Claw, Time Pulse, and Rift Rush in order', () => {
    expect([0, 1, 2, 3, 4, 5].map(getEnemyIntent)).toEqual([
      'claw', 'time-pulse', 'rift-rush', 'claw', 'time-pulse', 'rift-rush'
    ]);
  });

  it('normalizes negative turns to the first intent', () => {
    expect(getEnemyIntent(-1)).toBe('claw');
  });

  it.each([
    ['claw', 8],
    ['time-pulse', 12],
    ['rift-rush', 16]
  ] as const)('resolves %s for %i base damage', (intent, damage) => {
    expect(resolveEnemyIntent(intent)).toMatchObject({ damage });
  });

  it.each([
    ['claw', 2],
    ['time-pulse', 3],
    ['rift-rush', 4]
  ] as const)('reduces guarded %s damage to one quarter', (intent, damage) => {
    expect(resolveEnemyIntent(intent, { guarded: true }).damage).toBe(damage);
  });

  it('lets a coordinated combo interrupt the current enemy action', () => {
    expect(resolveEnemyIntent('rift-rush', { interrupted: true }).damage).toBe(0);
  });

  it('prioritizes interruption when both guard and interruption are set', () => {
    expect(resolveEnemyIntent('rift-rush', { guarded: true, interrupted: true }).damage).toBe(0);
  });
});
