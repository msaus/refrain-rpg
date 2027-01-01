import { serializeState, type GameState } from '../../../game/state';

export const GAME_SAVE_STORAGE_KEY = 'refrain-ch1';

export interface GameSaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/**
 * Saves the current game state using the established browser-storage key.
 * Storage and serialization failures are reported as false to preserve the
 * existing save button/autosave behavior.
 */
export function saveGameState(getStorage: () => GameSaveStorage, state: GameState): boolean {
  try {
    getStorage().setItem(GAME_SAVE_STORAGE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads the raw save without changing the caller's existing error boundary:
 * storage access errors propagate, while deserialization remains a UI concern.
 */
export function readGameSave(storage: GameSaveStorage): string | null {
  const raw = storage.getItem(GAME_SAVE_STORAGE_KEY);
  return raw === null || raw === '' ? null : raw;
}
