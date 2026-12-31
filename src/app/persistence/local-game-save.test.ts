import { describe, expect, it, vi } from 'vitest';
import { INITIAL_STATE } from '../../game/state';
import { readGameSave, saveGameState } from './local-game-save';

describe('local game save storage adapter', () => {
  it('writes the existing save key and serialized state', () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn() };
    const state = { ...INITIAL_STATE, x: 3, z: -4, hp: 77, chapterStage: 2 };

    expect(saveGameState(() => storage, state)).toBe(true);
    expect(storage.setItem).toHaveBeenCalledOnce();
    expect(storage.setItem).toHaveBeenCalledWith('refrain-ch1', JSON.stringify(state));
  });

  it('returns false when browser storage rejects a save', () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn(() => { throw new Error('quota'); }) };

    expect(saveGameState(() => storage, INITIAL_STATE)).toBe(false);
  });

  it('returns false when accessing browser storage itself fails', () => {
    expect(saveGameState(() => { throw new Error('storage blocked'); }, INITIAL_STATE)).toBe(false);
  });

  it('returns the existing raw save value and key', () => {
    const storage = { getItem: vi.fn(() => '{"x":1}'), setItem: vi.fn() };

    expect(readGameSave(storage)).toBe('{"x":1}');
    expect(storage.getItem).toHaveBeenCalledWith('refrain-ch1');
  });

  it('returns null when no save or an empty save exists', () => {
    expect(readGameSave({ getItem: vi.fn(() => null), setItem: vi.fn() })).toBeNull();
    expect(readGameSave({ getItem: vi.fn(() => ''), setItem: vi.fn() })).toBeNull();
  });

  it('preserves storage read exceptions for the caller to handle', () => {
    const storage = { getItem: vi.fn(() => { throw new Error('storage unavailable'); }), setItem: vi.fn() };

    expect(() => readGameSave(storage)).toThrow('storage unavailable');
  });
});
