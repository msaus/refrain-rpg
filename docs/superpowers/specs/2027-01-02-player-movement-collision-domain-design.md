# Player Movement Collision Domain Policy — Design

Date: 2027-01-02
Issue: #402

## Intent

Move the deterministic X/Z axis-separated collision decision from the Three.js frame loop into the existing World Collision domain feature. Preserve all current movement behavior.

## Current behavior

In `src/main.ts`, after `movePlayer` calculates a proposed position:
- X is tested at `(proposed.x, current.z)`.
- If X is blocked, current X is retained; otherwise proposed X is accepted.
- Z is then tested at `(acceptedX, proposed.z)`.
- If Z is blocked, current Z is retained; otherwise proposed Z is accepted.

The order is important: testing Z at the accepted X coordinate permits sliding along walls while preventing diagonal penetration.

The existing `isPlayerBlockedByCircles` query in World Collision owns the circle-overlap calculation and strict tangency rule.

## Chosen design

Add a pure policy function to `src/game/world/collision/movement-resolution.ts`:

```ts
export interface CollisionPosition {
  readonly x: number;
  readonly z: number;
}

export interface PlayerMovementCollisionResolution {
  readonly position: CollisionPosition;
  readonly blockedX: boolean;
  readonly blockedZ: boolean;
}

export function resolvePlayerMovementCollision(
  currentPosition: CollisionPosition,
  proposedPosition: CollisionPosition,
  obstacles: readonly CollisionCircle[]
): PlayerMovementCollisionResolution;
```

The implementation calls `isPlayerBlockedByCircles` in the exact existing order and returns the resolved position plus both collision flags. The public type is named `CollisionPosition` (rather than `WorldPosition`) to avoid colliding with the existing Buildings domain `WorldPosition` export; the result type is `PlayerMovementCollisionResolution`. Export the function and result/position types from Collision and World public entry points.

In `src/main.ts`, replace the inline axis-resolution statements with one call to `resolvePlayerMovementCollision`. Keep movement calculation, input, debug diagnostics, GameState update, hero positioning, terrain height, animation and all Three.js ownership in the composition root.

## Alternatives considered

1. **Pure resolver in World Collision (chosen):** keeps collision decision beside the obstacle query and makes wall-sliding behavior independently testable.
2. **Leave the logic in main:** rejected because the deterministic policy is coupled to the frame loop and has no focused unit tests.
3. **Move all movement orchestration into the domain:** rejected because input, speed, frame timing, terrain height and Three.js application are runtime concerns.

## Invariants

- Evaluate X at `(proposed.x, current.z)`.
- Evaluate Z at `(acceptedX, proposed.z)`, not at `(current.x, proposed.z)`.
- Preserve strict circle overlap behavior; exact tangency remains passable.
- Preserve output flags and position exactly.
- No Three.js, browser, DOM, timing or mutable application-state dependency.

## Non-goals

- No change to movement speeds, delta clamping, direction mapping or `movePlayer`.
- No change to player/obstacle radii or collision geometry.
- No change to movement animation, hero transforms or frame diagnostics.
- No new generic movement framework or extra abstraction layers.

## Validation

Use TDD: add focused tests first, observe a RED caused by the missing public resolver, then implement the pure policy and integration. Cover blocked/free axis combinations, both axes blocked, empty obstacles, and the accepted-X dependency for the Z check. Run focused tests, full unit tests, typecheck, production build, architecture checks, exact-head CI and same-head Cloudflare Preview.