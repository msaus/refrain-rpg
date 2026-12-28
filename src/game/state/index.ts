export type Direction = 'up' | 'down' | 'left' | 'right';
export type GameState = {
  x: number; z: number; hp: number; mp: number; memory: number;
  chapterStage: number; dialogueOpen: boolean; savedAt?: number;
};
export const INITIAL_STATE: GameState = {
  x: 0, z: 8, hp: 100, mp: 30, memory: 0, chapterStage: 0, dialogueOpen: false
};
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export function movePlayer(state: GameState, direction: Direction, seconds: number, speed = 5): GameState {
  if (state.dialogueOpen || seconds <= 0) return state;
  const distance = Math.min(seconds, 0.1) * speed;
  const delta = {
    up: [0, -distance], down: [0, distance],
    left: [-distance, 0], right: [distance, 0]
  }[direction];
  return { ...state, x: clamp(state.x + delta[0], -22, 22), z: clamp(state.z + delta[1], -30, 20) };
}
export function damagePlayer(state: GameState, damage: number): GameState {
  return { ...state, hp: clamp(state.hp - Math.max(0, damage), 0, 100) };
}
export function healPlayer(state: GameState, amount: number): GameState {
  return { ...state, hp: clamp(state.hp + Math.max(0, amount), 0, 100) };
}
export function useSkill(state: GameState, cost = 10): { state: GameState; ok: boolean } {
  if (state.mp < cost) return { state, ok: false };
  return { state: { ...state, mp: state.mp - cost }, ok: true };
}
export function serializeState(state: GameState): string { return JSON.stringify(state); }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export function deserializeState(raw: string): GameState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid save data');
  }
  if (!isRecord(parsed)) throw new Error('Invalid save data');

  const requiredNumbers = ['x', 'z', 'hp', 'mp', 'memory', 'chapterStage'] as const;
  if (!requiredNumbers.every((key) => isFiniteNumber(parsed[key]))) {
    throw new Error('Invalid save data');
  }
  if (parsed.dialogueOpen !== undefined && typeof parsed.dialogueOpen !== 'boolean') {
    throw new Error('Invalid save data');
  }
  if (parsed.savedAt !== undefined && !isFiniteNumber(parsed.savedAt)) {
    throw new Error('Invalid save data');
  }

  return {
    x: clamp(parsed.x as number, -22, 22),
    z: clamp(parsed.z as number, -30, 20),
    hp: clamp(parsed.hp as number, 0, 100),
    mp: clamp(parsed.mp as number, 0, 30),
    memory: clamp(Math.floor(parsed.memory as number), 0, 4),
    chapterStage: clamp(Math.floor(parsed.chapterStage as number), 0, 8),
    dialogueOpen: parsed.dialogueOpen === true,
    ...(parsed.savedAt === undefined ? {} : { savedAt: parsed.savedAt as number })
  };
}
