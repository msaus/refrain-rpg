import { describe, expect, it } from 'vitest';
import { INITIAL_STATE, movePlayer, damagePlayer, healPlayer, useSkill, serializeState, deserializeState } from './state';

describe('player movement', () => {
  it('moves north when up is pressed', () => {
    const next = movePlayer(INITIAL_STATE, 'up', 0.1);
    expect(next.z).toBeLessThan(INITIAL_STATE.z);
  });
  it('moves in all four directions', () => {
    expect(movePlayer(INITIAL_STATE,'down',.1).z).toBeGreaterThan(INITIAL_STATE.z);
    expect(movePlayer(INITIAL_STATE,'left',.1).x).toBeLessThan(INITIAL_STATE.x);
    expect(movePlayer(INITIAL_STATE,'right',.1).x).toBeGreaterThan(INITIAL_STATE.x);
  });
  it('does not move while dialogue is open', () => {
    const state = { ...INITIAL_STATE, dialogueOpen: true };
    expect(movePlayer(state,'up',.1)).toBe(state);
  });
  it('clamps the player inside the map', () => {
    expect(movePlayer({ ...INITIAL_STATE, x: 22 },'right',.1).x).toBe(22);
  });
});
describe('battle and status', () => {
  it('reduces HP and never goes below zero', () => {
    expect(damagePlayer(INITIAL_STATE, 25).hp).toBe(75);
    expect(damagePlayer(INITIAL_STATE, 999).hp).toBe(0);
  });
  it('heals without exceeding maximum HP', () => {
    expect(healPlayer({ ...INITIAL_STATE, hp: 90 }, 35).hp).toBe(100);
  });
  it('rejects a skill when MP is insufficient', () => {
    expect(useSkill({ ...INITIAL_STATE, mp: 5 }).ok).toBe(false);
  });
  it('spends MP when skill can be used', () => {
    expect(useSkill(INITIAL_STATE).state.mp).toBe(20);
  });
});
describe('save data', () => {
  it('round-trips the game state', () => {
    const state = { ...INITIAL_STATE, x: 3, z: -4, hp: 77, chapterStage: 2 };
    expect(deserializeState(serializeState(state))).toMatchObject(state);
  });
  it('rejects malformed JSON with a stable validation error', () => {
    expect(() => deserializeState('{"hp":"high"}')).toThrow('Invalid save data');
    expect(() => deserializeState('{')).toThrow('Invalid save data');
  });
  it.each(['null', '[]', '"save"', '42'])('rejects non-object save roots: %s', (raw) => {
    expect(() => deserializeState(raw)).toThrow('Invalid save data');
  });
  it.each([
    { ...INITIAL_STATE, x: Number.NaN },
    { ...INITIAL_STATE, hp: Number.POSITIVE_INFINITY },
    { ...INITIAL_STATE, mp: '30' },
    { ...INITIAL_STATE, chapterStage: null },
    { ...INITIAL_STATE, dialogueOpen: 'false' },
    { ...INITIAL_STATE, savedAt: 'yesterday' }
  ])('rejects invalid field types and non-finite numbers', (invalid) => {
    expect(() => deserializeState(JSON.stringify(invalid))).toThrow('Invalid save data');
  });
  it('keeps old saves without optional metadata compatible', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ ...INITIAL_STATE, x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
  });
  it('clamps finite values to supported gameplay bounds', () => {
    expect(deserializeState(JSON.stringify({ x: 99, z: -99, hp: 500, mp: -5, memory: 99, chapterStage: 99 })))
      .toMatchObject({ x: 22, z: -30, hp: 100, mp: 0, memory: 4, chapterStage: 28 });
  });
});
describe('map-aware exploration state', () => {
  it('uses the royal ruins movement bounds instead of village bounds', () => {
    const ruins = { ...INITIAL_STATE, mapId: 'royal-ruins' as const, x: 118, z: 0 };
    expect(movePlayer(ruins, 'right', 0.1).x).toBe(118);
    expect(movePlayer({ ...ruins, x: 94 }, 'left', 0.1).x).toBe(94);
  });

  it('loads legacy saves into the village with no activated ruin seals', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', ruinSeals: 0 });
  });

  it('round-trips the current map and ruin puzzle progress', () => {
    const state = { ...INITIAL_STATE, mapId: 'royal-ruins' as const, ruinSeals: 2, chapterStage: 10 };
    expect(deserializeState(serializeState(state))).toMatchObject({
      mapId: 'royal-ruins', ruinSeals: 2, chapterStage: 10
    });
  });

  it('rejects unknown map identifiers', () => {
    const invalid = { ...INITIAL_STATE, mapId: 'moon-palace' };
    expect(() => deserializeState(JSON.stringify(invalid))).toThrow('Invalid save data');
  });

  it('supports Chapter 2 stages through 13', () => {
    const save = JSON.stringify({ ...INITIAL_STATE, chapterStage: 13 });
    expect(deserializeState(save).chapterStage).toBe(13);
  });
});
describe('primitive era exploration state', () => {
  it('uses the primitive world movement bounds', () => {
    const primitive = { ...INITIAL_STATE, mapId: 'primitive' as const, x: 224, z: 0 };
    expect(movePlayer(primitive, 'right', 0.1).x).toBe(224);
    expect(movePlayer({ ...primitive, x: 194 }, 'left', 0.1).x).toBe(194);
  });

  it('loads old saves into the village with zero water runes', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', waterRunes: 0 });
  });

  it('round-trips primitive map and water rune progress', () => {
    const primitive = { ...INITIAL_STATE, mapId: 'primitive' as const, chapterStage: 17, waterRunes: 5 };
    expect(deserializeState(serializeState(primitive))).toMatchObject({
      mapId: 'primitive', chapterStage: 17, waterRunes: 5
    });
  });

  it('rejects unknown map identifiers', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'future-city' }))).toThrow('Invalid save data');
  });

  it('clamps primitive progress to supported values', () => {
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'primitive', chapterStage: 99, waterRunes: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.waterRunes).toBe(7);
  });
});
describe('civilization era exploration state', () => {
  it('uses civilization map movement bounds', () => {
    const city = { ...INITIAL_STATE, mapId: 'civilization' as const, x: 326, z: 0 };
    expect(movePlayer(city, 'right', 0.1).x).toBe(326);
    expect(movePlayer({ ...city, x: 294 }, 'left', 0.1).x).toBe(294);
  });

  it('defaults archive progress for old saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', archiveData: 0 });
  });

  it('round-trips civilization map and archive relay progress', () => {
    const city = { ...INITIAL_STATE, mapId: 'civilization' as const, chapterStage: 24, archiveData: 5 };
    expect(deserializeState(serializeState(city))).toMatchObject({ mapId: 'civilization', chapterStage: 24, archiveData: 5 });
  });

  it('rejects unknown map IDs and clamps archive progress', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'space-station' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'civilization', chapterStage: 99, archiveData: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.archiveData).toBe(7);
  });
});
describe('collapsed future exploration state', () => {
  it('uses collapsed future movement bounds', () => {
    const future = { ...INITIAL_STATE, mapId: 'collapsed' as const, x: 426, z: 0 };
    expect(movePlayer(future, 'right', 0.1).x).toBe(426);
    expect(movePlayer({ ...future, x: 394 }, 'left', 0.1).x).toBe(394);
  });

  it('defaults power cell progress for legacy saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', powerCells: 0 });
  });

  it('round-trips collapsed map and power cell progress', () => {
    const future = { ...INITIAL_STATE, mapId: 'collapsed' as const, chapterStage: 32, powerCells: 5 };
    expect(deserializeState(serializeState(future))).toMatchObject({ mapId: 'collapsed', chapterStage: 32, powerCells: 5 });
  });

  it('rejects unknown maps and clamps power cell progress and chapter stage', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'void' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'collapsed', chapterStage: 99, powerCells: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.powerCells).toBe(7);
  });
});
describe('time-rift exploration state', () => {
  it('uses time-rift movement bounds', () => {
    const rift = { ...INITIAL_STATE, mapId: 'time-rift' as const, x: 532, z: 0 };
    expect(movePlayer(rift, 'right', 0.1).x).toBe(532);
    expect(movePlayer({ ...rift, x: 500 }, 'left', 0.1).x).toBe(500);
  });

  it('defaults temporal anchor progress for legacy saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', riftAnchors: 0 });
  });

  it('round-trips time-rift map and anchor progress', () => {
    const rift = { ...INITIAL_STATE, mapId: 'time-rift' as const, chapterStage: 40, riftAnchors: 5 };
    expect(deserializeState(serializeState(rift))).toMatchObject({ mapId: 'time-rift', chapterStage: 40, riftAnchors: 5 });
  });

  it('rejects unknown map IDs and clamps rift progress and chapter stage', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'chronosphere' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'time-rift', chapterStage: 99, riftAnchors: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.riftAnchors).toBe(7);
  });
});
describe('ultra-future exploration state', () => {
  it('uses ultra-future city movement bounds', () => {
    const future = { ...INITIAL_STATE, mapId: 'ultra-future' as const, x: 632, z: 0 };
    expect(movePlayer(future, 'right', 0.1).x).toBe(632);
    expect(movePlayer({ ...future, x: 594 }, 'left', 0.1).x).toBe(594);
  });

  it('defaults future data progress for legacy saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', futureData: 0 });
  });

  it('round-trips ultra-future map and data shard progress', () => {
    const future = { ...INITIAL_STATE, mapId: 'ultra-future' as const, chapterStage: 47, futureData: 5 };
    expect(deserializeState(serializeState(future))).toMatchObject({ mapId: 'ultra-future', chapterStage: 47, futureData: 5 });
  });

  it('rejects unknown maps and clamps data shard progress and chapter stage', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'orbital' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'ultra-future', chapterStage: 99, futureData: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.futureData).toBe(7);
  });
});
describe('Queen-era exploration state', () => {
  it('uses Queen-era map movement bounds', () => {
    const palace = { ...INITIAL_STATE, mapId: 'queen-era' as const, x: 732, z: 0 };
    expect(movePlayer(palace, 'right', 0.1).x).toBe(732);
    expect(movePlayer({ ...palace, x: 694 }, 'left', 0.1).x).toBe(694);
  });

  it('defaults oath seal progress for legacy saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', queenSeals: 0 });
  });

  it('round-trips Queen-era map and oath seal progress', () => {
    const palace = { ...INITIAL_STATE, mapId: 'queen-era' as const, chapterStage: 56, queenSeals: 5 };
    expect(deserializeState(serializeState(palace))).toMatchObject({ mapId: 'queen-era', chapterStage: 56, queenSeals: 5 });
  });

  it('rejects unknown maps and clamps oath seal progress and chapter stage', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'royal-memory' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'queen-era', chapterStage: 99, queenSeals: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.queenSeals).toBe(7);
  });
});
describe('convergence exploration state', () => {
  it('uses convergence realm movement bounds', () => {
    const convergence = { ...INITIAL_STATE, mapId: 'convergence' as const, x: 832, z: 0 };
    expect(movePlayer(convergence, 'right', 0.1).x).toBe(832);
    expect(movePlayer({ ...convergence, x: 794 }, 'left', 0.1).x).toBe(794);
  });

  it('defaults convergence fragment progress for legacy saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', convergenceFragments: 0 });
  });

  it('round-trips convergence map and fragment progress', () => {
    const realm = { ...INITIAL_STATE, mapId: 'convergence' as const, chapterStage: 63, convergenceFragments: 5 };
    expect(deserializeState(serializeState(realm))).toMatchObject({ mapId: 'convergence', chapterStage: 63, convergenceFragments: 5 });
  });

  it('rejects unknown maps and clamps fragment progress and chapter stage', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'merged-eras' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'convergence', chapterStage: 99, convergenceFragments: 99 }));
    expect(parsed.chapterStage).toBe(68);
    expect(parsed.convergenceFragments).toBe(7);
  });
});
describe('origin gate ending state', () => {
  it('uses original time gate movement bounds', () => {
    const gate = { ...INITIAL_STATE, mapId: 'origin-gate' as const, x: 932, z: 0 };
    expect(movePlayer(gate, 'right', 0.1).x).toBe(932);
    expect(movePlayer({ ...gate, x: 894 }, 'left', 0.1).x).toBe(894);
  });

  it('defaults final locks and ending choice for legacy saves', () => {
    const legacy = JSON.stringify({ x: 1, z: 2, hp: 90, mp: 20, memory: 1, chapterStage: 3 });
    expect(deserializeState(legacy)).toMatchObject({ mapId: 'village', finalLocks: 0, endingChoice: null });
  });

  it('round-trips origin gate map, final locks, and ending choice', () => {
    const gate = { ...INITIAL_STATE, mapId: 'origin-gate' as const, chapterStage: 74, finalLocks: 7, endingChoice: 'flow' as const };
    expect(deserializeState(serializeState(gate))).toMatchObject({ mapId: 'origin-gate', chapterStage: 74, finalLocks: 7, endingChoice: 'flow' });
  });

  it('rejects invalid map IDs and ending choices, and clamps final progress', () => {
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'endless' }))).toThrow('Invalid save data');
    expect(() => deserializeState(JSON.stringify({ ...INITIAL_STATE, endingChoice: 'rewind' }))).toThrow('Invalid save data');
    const parsed = deserializeState(JSON.stringify({ ...INITIAL_STATE, mapId: 'origin-gate', chapterStage: 99, finalLocks: 99 }));
    expect(parsed.chapterStage).toBe(76);
    expect(parsed.finalLocks).toBe(7);
    expect(parsed.endingChoice).toBeNull();
  });
});
