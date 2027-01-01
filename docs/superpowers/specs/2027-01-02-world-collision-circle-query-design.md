# World Collision Circle Query Design

Date: 2027-01-02
Issue: #344
Parent: #125

## Intent

Move the player's world-space circle-overlap decision into a small, pure World/Collision feature. World features already supply circle geometry (Buildings, Props, Trees and authored obstacles); this module owns only the rule that decides whether a proposed player point overlaps any supplied circle.

## Current state

- `src/main.ts` owns the shared `collisionCircles` array, populated by world-scene setup.
- `isBlocked(x, z)` uses player radius `0.42`; for each obstacle it computes the X/Z delta, adds obstacle and player radii, and compares squared distance with the squared combined radius.
- The comparison is strict `<`, so exact tangency is currently passable.
- Movement checks X and Z separately to preserve wall sliding; the collision query does not own or alter that movement policy.
- No `world/collision` feature exists yet.

## Selected design

Create `src/game/world/collision/circle-query.ts` with:

- `CollisionCircle`: readonly `{ x: number; z: number; radius: number }` input shape.
- A module-private `PLAYER_COLLISION_RADIUS = 0.42`.
- `isPlayerBlockedByCircles(worldX, worldZ, obstacles): boolean`, which returns true if any supplied obstacle has squared X/Z distance strictly smaller than `(obstacle.radius + 0.42)²`.

Create `src/game/world/collision/index.ts` as the sole nested public entry. Re-export the function and type from `src/game/world/index.ts`, matching the established `trees`, `props`, `buildings`, and `terrain` nested structure.

`main.ts` keeps the `collisionCircles` collection and local `isBlocked(x, z)` adapter, but delegates the decision to `isPlayerBlockedByCircles(x, z, collisionCircles)`. Keeping this adapter preserves both existing X-then-Z movement call sites without mixing collision-list ownership into the domain helper.

## Behavior constraints

- Player collision radius is exactly `0.42`.
- Per obstacle: `dx = worldX - obstacle.x`, `dz = worldZ - obstacle.z`, `minDistance = obstacle.radius + 0.42`.
- Block when and only when `dx * dx + dz * dz < minDistance * minDistance`.
- Exact tangency remains passable; do not change `<` to `<=`.
- The helper does not mutate the obstacle list or any circle.
- It uses only X/Z; no Y coordinate, Three.js Vector3, DOM, or scene resource is involved.
- Empty obstacle arrays return false; any overlapping circle returns true.

## Approaches considered

1. Move only the circle-overlap query into a pure World/Collision feature — selected. This isolates the World spatial rule and makes radius/tangency semantics independently testable while preserving the current composition-root owner for circles and movement response.
2. Move the collision array, all obstacle registration, and axis-separated movement into the same feature — rejected for this slice. Those responsibilities belong to scene composition and player movement; combining them would change too much runtime ownership.
3. Create a generic physics engine or spatial index — rejected. The current world uses circle blockers and has no demonstrated need for a broader abstraction.

## Non-goals

- No obstacle data/radius/ordering changes.
- No changes to player radius, movement speed, terrain sampling, X/Z sliding, or collision response.
- No changes to Building/Props/Tree obstacle creation or SceneLifecycle.
- No acceleration structure, configurable physics system, event system, dependency, or browser runtime.

## Verification

1. RED: add `circle-query.test.ts` importing the missing `./index`; tests assert overlap, exact tangency, just-outside behavior, diagonal X/Z overlap, multiple obstacle behavior, and empty input. Verify exact-head CI shows only expected TS2307.
2. GREEN: add the pure circle-query module and nested public entry, then re-export from World.
3. Add architecture coverage for nested `world/collision/index.ts` and its pure-module status after the production entry exists.
4. Integrate the existing local `isBlocked(x,z)` adapter in `main.ts` without changing its signature or call sites.
5. Verify exact-head typecheck/unit/build, pinned Playwright runtime, all applicable E2E/Visual Review checks, and exact-head Cloudflare Preview.
6. Review Critical / Important / Minor, resolve fixed threads, and merge only when all required gates are clear.