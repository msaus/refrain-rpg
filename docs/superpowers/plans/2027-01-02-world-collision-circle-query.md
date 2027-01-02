# World Collision Circle Query Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement the plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Move the player-vs-world-circle overlap rule into a pure World/Collision feature without changing movement or obstacle ownership.

**Architecture:** `circle-query.ts` owns a pure X/Z overlap query using player radius `0.42` and strict `<` tangency semantics. `collision/index.ts` is the nested public entry re-exported by `world/index.ts`; `main.ts` retains circle storage and delegates through its existing `isBlocked(x,z)` adapter.

**Tech Stack:** TypeScript, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** `docs/superpowers/specs/2027-01-02-world-collision-circle-query-design.md`

## Global Constraints

- Player radius is exactly `0.42`.
- Block only when `dx * dx + dz * dz < (obstacle.radius + 0.42) ** 2`.
- Exact tangency remains passable.
- The helper accepts X/Z and readonly obstacle circles only; no Three.js or DOM dependencies.
- Preserve `collisionCircles` ownership and insertion order in `main.ts`.
- Preserve `isBlocked(x,z)` call sites, including X-then-Z axis separation and wall sliding.
- No generic physics engine or new dependency.

## Review Focus

- Exact boundary: combined radius distance must remain passable because the existing comparison is strict `<`.
- Just inside/outside boundary: no precision or operator change may flip the decision.
- Diagonal X/Z distance: both axes contribute to squared Euclidean distance.
- Many obstacles: any single overlapping circle blocks; distant circles do not mask a later overlap.
- Input ownership: the helper must not mutate the array or circle records.

---

### Task 1: Add RED tests for the nested Collision API

**Files:**
- Create: `src/game/world/collision/circle-query.test.ts`

**Interfaces:**
- Test import: `isPlayerBlockedByCircles` from `./index`.

- [ ] Step 1: Add tests for a point inside a circle, exact tangency, just outside the combined radius, diagonal X/Z overlap, any-overlap across multiple circles, and empty obstacle input.
- [ ] Step 2: Use literal fixtures that pin the current player radius `0.42` and strict `<` behavior; do not compute the expected result using the production helper.
- [ ] Step 3: Run exact-head GitHub Actions before the production `index.ts` exists. Expected RED: only TS2307 for the missing `./index` module; investigate any additional diagnostic before GREEN.

### Task 2: Implement the pure Collision query and nested entry

**Files:**
- Create: `src/game/world/collision/circle-query.ts`
- Create: `src/game/world/collision/index.ts`
- Modify: `src/game/world/index.ts`

**Interfaces:**
- `export interface CollisionCircle { readonly x: number; readonly z: number; readonly radius: number }`.
- `export function isPlayerBlockedByCircles(worldX: number, worldZ: number, obstacles: readonly CollisionCircle[]): boolean`.

- [ ] Step 1: Add the module-private `PLAYER_COLLISION_RADIUS = 0.42`.
- [ ] Step 2: Implement the strict squared-distance comparison exactly as the source `main.ts` rule.
- [ ] Step 3: Add `collision/index.ts` to export the function and type, then re-export them from `world/index.ts`.
- [ ] Step 4: Add the `world/collision` feature registration, pure-module path, and positive public-entry architecture test after `collision/index.ts` exists.
- [ ] Step 5: Run focused/full TypeScript, unit and production-build checks.

### Task 3: Integrate the World public API in application composition

**Files:**
- Modify: `src/main.ts`

- [ ] Step 1: Import `isPlayerBlockedByCircles` from `./game/world`.
- [ ] Step 2: Keep the `isBlocked(x,z)` adapter but delegate to `isPlayerBlockedByCircles(x,z,collisionCircles)`; remove only its local distance calculation.
- [ ] Step 3: Leave both `isBlocked(proposed.x, state.z)` and `isBlocked(nextX, proposed.z)` call sites unchanged.
- [ ] Step 4: Verify collision circles are still registered and disposed in the same owners/order; run exact-head CI.

### Task 4: Review and integration

**Files:**
- Verify all new and modified Collision/World/main/architecture files.

- [ ] Step 1: Verify exact player radius, strict tangency, diagonal distance, multi-circle and empty-input behavior.
- [ ] Step 2: Verify helper purity and public nested entry boundary.
- [ ] Step 3: Run exact-head typecheck/unit/build, pinned Playwright runtime, all relevant Chromium/WebKit E2E and Visual Review jobs.
- [ ] Step 4: Verify Cloudflare Preview matches the exact tested HEAD.
- [ ] Step 5: Self-review Critical / Important / Minor and resolve valid review threads.
- [ ] Step 6: Merge only when exact-head CI/Preview/review/mergeability gates all pass, then verify main CI and production deploy.