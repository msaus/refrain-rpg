# World Resident Patrol Design

Date: 2027-01-02
Issue: #356

## Intent

Extract the resident horizontal patrol position formula from the main animation frame callback into the existing World Residents feature. The function is pure and owns only the X/Z coordinate policy.

## Current state

The animation loop in `src/main.ts` calculates patrol X/Z inline for eight village residents. Resident indices 0 (Leon showcase) and 7 (guard) use a wider patrol radius. Leon also has a special time-modulated phase; the remaining residents use a short loop.

## Selected API

`src/game/world/residents/patrol.ts` exports:

```ts
export interface VillageResidentPatrolInput {
  readonly index: number;
  readonly homeX: number;
  readonly homeZ: number;
  readonly phase: number;
  readonly time: number;
}

export interface VillageResidentPatrolPosition {
  readonly x: number;
  readonly z: number;
}

export function calculateVillageResidentPatrolPosition(
  input: VillageResidentPatrolInput
): VillageResidentPatrolPosition;
```

The function is re-exported only through the existing `src/game/world/residents/index.ts` Residents boundary, then through the World public entry point.

## Preserved formula

- `patrol = index === 7 || index === 0`
- `pace = patrol ? 1.15 : 0.34`
- `radius = patrol ? 0.82 : 0.28`
- index 0: `patrolPhase = time * 0.95 + Math.sin(time * 0.42) * 0.55`
- all other indexes: `patrolPhase = time * pace`
- `x = homeX + Math.sin(patrolPhase + phase) * radius`
- `z = homeZ + Math.cos(patrolPhase * 0.85 + phase) * radius * 0.78`

No other per-frame operation is moved.

## Ownership constraints

Keep terrain-height lookup, vertical bob, yaw rotation, idle gestures, arm/leg poses, movement-speed sampling, animation clip selection, mixers, frame timing and WorldLifecycle in `main.ts`. The helper must not import Three.js, DOM, runtime services, or mutate any state.

## Alternatives

1. Extract the X/Z formula only — selected; one pure rule with a focused test surface.
2. Move all resident animation/frame update code — rejected; this crosses into frame pacing, animation mixers and disposal ownership.
3. Introduce a generic patrol engine — rejected; current layout requires only a single deterministic formula.

## Verification

- RED: test imports the future public `./index`; exact-head CI must report only TS2305 for this missing entry.
- GREEN: add helper + unit tests; integrate through main and the existing World Residents barrel.
- Verify outputs for Leon, guard and ordinary residents against fixed expected coordinates.
- Verify existing terrain, y-bobbing, rotation and animation statements remain in main.
- Require full typecheck/unit/build, E2E, Visual Review, same-HEAD Preview and zero unresolved review threads before merge.
