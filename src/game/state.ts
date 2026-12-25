export type Direction = 'up' | 'down' | 'left' | 'right';
export type MapId = 'village' | 'royal-ruins' | 'primitive' | 'civilization' | 'collapsed' | 'time-rift' | 'ultra-future' | 'queen-era' | 'convergence';
export type GameState = {
  x: number; z: number; hp: number; mp: number; memory: number;
  chapterStage: number; dialogueOpen: boolean; mapId: MapId; ruinSeals: number; waterRunes: number; archiveData: number; powerCells: number; riftAnchors: number; futureData: number; queenSeals: number; convergenceFragments: number; savedAt?: number;
};
export const INITIAL_STATE: GameState = {
  x: 0, z: 8, hp: 100, mp: 30, memory: 0, chapterStage: 0, dialogueOpen: false,
  mapId: 'village', ruinSeals: 0, waterRunes: 0, archiveData: 0, powerCells: 0, riftAnchors: 0, futureData: 0, queenSeals: 0, convergenceFragments: 0, convergenceFragments: 0, queenSeals: 0
};
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const MAP_BOUNDS: Record<MapId, { minX: number; maxX: number; minZ: number; maxZ: number }> = {
  village: { minX: -22, maxX: 22, minZ: -30, maxZ: 20 },
  'royal-ruins': { minX: 94, maxX: 118, minZ: -30, maxZ: 20 },
  primitive: { minX: 194, maxX: 224, minZ: -34, maxZ: 20 },
  civilization: { minX: 294, maxX: 326, minZ: -34, maxZ: 20 },
  collapsed: { minX: 394, maxX: 426, minZ: -34, maxZ: 20 },
  'time-rift': { minX: 494, maxX: 532, minZ: -34, maxZ: 20 },
  'ultra-future': { minX: 594, maxX: 632, minZ: -34, maxZ: 20 },
  'queen-era': { minX: 694, maxX: 732, minZ: -34, maxZ: 20 },
  convergence: { minX: 794, maxX: 832, minZ: -34, maxZ: 20 },
  convergence: { minX: 794, maxX: 832, minZ: -34, maxZ: 20 },
  'queen-era': { minX: 694, maxX: 732, minZ: -34, maxZ: 20 }
};

export function movePlayer(state: GameState, direction: Direction, seconds: number, speed = 5): GameState {
  if (state.dialogueOpen || seconds <= 0) return state;
  const distance = Math.min(seconds, 0.1) * speed;
  const delta = {
    up: [0, -distance], down: [0, distance],
    left: [-distance, 0], right: [distance, 0]
  }[direction];
  const bounds = MAP_BOUNDS[state.mapId] ?? MAP_BOUNDS.village;
  return {
    ...state,
    x: clamp(state.x + delta[0], bounds.minX, bounds.maxX),
    z: clamp(state.z + delta[1], bounds.minZ, bounds.maxZ)
  };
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
const isMapId = (value: unknown): value is MapId => value === 'village' || value === 'royal-ruins' || value === 'primitive' || value === 'civilization' || value === 'collapsed' || value === 'time-rift' || value === 'ultra-future' || value === 'queen-era' || value === 'convergence';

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
  if (parsed.mapId !== undefined && !isMapId(parsed.mapId)) {
    throw new Error('Invalid save data');
  }
  if (parsed.ruinSeals !== undefined && !isFiniteNumber(parsed.ruinSeals)) {
    throw new Error('Invalid save data');
  }
  if (parsed.waterRunes !== undefined && !isFiniteNumber(parsed.waterRunes)) {
    throw new Error('Invalid save data');
  }
  if (parsed.archiveData !== undefined && !isFiniteNumber(parsed.archiveData)) {
    throw new Error('Invalid save data');
  }
  if (parsed.powerCells !== undefined && !isFiniteNumber(parsed.powerCells)) {
    throw new Error('Invalid save data');
  }
  if (parsed.riftAnchors !== undefined && !isFiniteNumber(parsed.riftAnchors)) {
    throw new Error('Invalid save data');
  }
  if (parsed.futureData !== undefined && !isFiniteNumber(parsed.futureData)) {
    throw new Error('Invalid save data');
  }
  if (parsed.queenSeals !== undefined && !isFiniteNumber(parsed.queenSeals)) {
    throw new Error('Invalid save data');
  }
  if (parsed.convergenceFragments !== undefined && !isFiniteNumber(parsed.convergenceFragments)) {
    throw new Error('Invalid save data');
  }
  if (parsed.convergenceFragments !== undefined && !isFiniteNumber(parsed.convergenceFragments)) {
    throw new Error('Invalid save data');
  }
  if (parsed.queenSeals !== undefined && !isFiniteNumber(parsed.queenSeals)) {
    throw new Error('Invalid save data');
  }

  const mapId: MapId = parsed.mapId === undefined ? 'village' : parsed.mapId;
  const bounds = MAP_BOUNDS[mapId];
  return {
    x: clamp(parsed.x as number, bounds.minX, bounds.maxX),
    z: clamp(parsed.z as number, bounds.minZ, bounds.maxZ),
    hp: clamp(parsed.hp as number, 0, 100),
    mp: clamp(parsed.mp as number, 0, 30),
    memory: clamp(Math.floor(parsed.memory as number), 0, 4),
    chapterStage: clamp(Math.floor(parsed.chapterStage as number), 0, 68),
    dialogueOpen: parsed.dialogueOpen === true,
    mapId,
    ruinSeals: clamp(Math.floor((parsed.ruinSeals as number | undefined) ?? 0), 0, 3),
    waterRunes: clamp(Math.floor((parsed.waterRunes as number | undefined) ?? 0), 0, 7),
    archiveData: clamp(Math.floor((parsed.archiveData as number | undefined) ?? 0), 0, 7),
    powerCells: clamp(Math.floor((parsed.powerCells as number | undefined) ?? 0), 0, 7),
    riftAnchors: clamp(Math.floor((parsed.riftAnchors as number | undefined) ?? 0), 0, 7),
    futureData: clamp(Math.floor((parsed.futureData as number | undefined) ?? 0), 0, 7),
    queenSeals: clamp(Math.floor((parsed.queenSeals as number | undefined) ?? 0), 0, 7),
    convergenceFragments: clamp(Math.floor((parsed.convergenceFragments as number | undefined) ?? 0), 0, 7),
    convergenceFragments: clamp(Math.floor((parsed.convergenceFragments as number | undefined) ?? 0), 0, 7),
    queenSeals: clamp(Math.floor((parsed.queenSeals as number | undefined) ?? 0), 0, 7),
    ...(parsed.savedAt === undefined ? {} : { savedAt: parsed.savedAt as number })
  };
}
