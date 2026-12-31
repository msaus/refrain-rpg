import { describe, expect, it, vi } from 'vitest';
import { INITIAL_STATE } from '../../game/state';
import { loadGameState, saveGameState } from './local-game-save';

describe('local game save storage adapter', () => {
  it('writes the existing save key and serialized state', () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn() };
    const state = { ...INITIAL_STATE, x: 3, z: -4, hp: 77, chapterStage: 2 };

    expect(saveGameState(storage, state)).toBe(true);
    expect(storage.setItem).toHaveBeenCalledOnce();
    expect(storage.setItem).toHaveBeenCalledWith('refrain-ch1', JSON.stringify(state));
  });

  it('returns false when browser storage rejects a save', () => {
    const storage = { getItem: vi.fn(), setItem: vi.fn(() => { throw new Error('quota'); }) };

    expect(saveGameState(storage, INITIAL_STATE)).toBe(false);
  });

  it('returns null when no saved game exists', () => {
    const storage = { getItem: vi.fn(() => null), setItem: vi.fn() };

    expect(loadGameState(storage)).toBeNull();
    expect(storage.getItem).toHaveBeenCalledWith('refrain-ch1');
  });

  it('loads and validates the existing serialized state', () => {
    const saved = { ...INITIAL_STATE, x: 4, z: -2, hp: 65, chapterStage: 3 };
    const storage = { getItem: vi.fn(() => JSON.stringify(saved)), setItem: vi.fn() };

    expect(loadGameState(storage)).toMatchObject(saved);
  });

  it('propagates invalid save data so the UI can show its existing error message', () => {
    const storage = { getItem: vi.fn(() => '{invalid'), setItem: vi.fn() };

    expect(() => loadGameState(storage)).toThrow('Invalid save data');
  });

  it('preserves storage read exceptions for the caller to handle', () => {
    const storage = { getItem: vi.fn(() => { throw new Error('storage unavailable'); }), setItem: vi.fn() };

    expect(() => loadGameState(storage)).toThrow('storage unavailable');
  });
});
