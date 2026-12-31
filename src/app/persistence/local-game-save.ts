import { deserializeState, serializeState, type GameState } from '../../game/state';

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
export function saveGameState(storage: GameSaveStorage, state: GameState): boolean {
  try {
    storage.setItem(GAME_SAVE_STORAGE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns null when no save exists. Storage read errors and invalid save data
 * are intentionally allowed to reach the caller so the UI can report failure.
 */
export function loadGameState(storage: GameSaveStorage): GameState | null {
  const raw = storage.getItem(GAME_SAVE_STORAGE_KEY);
  return raw === null ? null : deserializeState(raw);
}
