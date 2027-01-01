# World Houses Layout Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Move the authored house placement and collision layout into a nested World/Houses feature while keeping Three.js scene construction and gameplay composition in `main.ts`.

**Architecture:** `world/houses/layout.ts` owns readonly house data and pure coordinate transformations. `world/houses/index.ts` is the nested public entry, re-exported by `world/index.ts`; `main.ts` consumes it for rendering inputs and blocker registration.

**Tech Stack:** TypeScript, Three.js coordinate conventions, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** `docs/superpowers/specs/2027-01-02-world-houses-layout-design.md`

## Global Constraints

- Preserve four ordered house records, current IDs, position/rotation/colors and scale `(1.55, 1.25, 1.55)`.
- Preserve the nine wall blocker tuples, five furniture blocker tuples and the current Y-rotation/translation formulas.
- Wall blockers scale local X/Z and radius by `1.55`; furniture blockers remain unscaled.
- Preserve House Interior Session IDs, transition thresholds, messages, group visibility, house/interior ordering and collision array ownership.
- Keep Three.js geometry/material construction, scene objects, lifecycle/disposal, camera and gameplay logic in `main.ts`.
- Add no dependencies or generalized collision/placement framework.

## Review Focus

- Negative and positive house rotations: Y-axis X/Z signs must match `THREE.Euler` rotation currently used.
- Wall scaling: coordinates and radius use exactly `1.55`; no Y scale leaks into the 2D collision plane.
- Furniture scaling: coordinates and radii must remain unscaled.
- Stable identifiers/order: house `'0'` through `'3'` must still map to the same `houses` and `houseInteriors` array entries.
- Shared collision ownership: feature helpers return data only and do not mutate the application collision array or own/dispose scene resources.

---

### Task 1: Add RED contract tests for World/Houses

**Files:**
- Create: `src/game/world/houses/layout.test.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Test import from `./index`: `HOUSE_LAYOUTS`, `getHouseWallBlockerCircles`, `getHouseInteriorBlockerCircles`, and relevant public types.
- Architecture registry adds `{ directory: resolve(gameRoot, 'world/houses'), entry: resolve(gameRoot, 'world/houses/index.ts') }`.

- [ ] Step 1: Add tests for four exact ordered layout records, string interior IDs, nine wall blocker tuples transformed per layout, and five furniture blocker tuples transformed per layout.
- [ ] Step 2: Add a nested World/Houses architecture test that requires `world/index.ts` to import `./houses` and resolve to `world/houses/index.ts`; require the feature registry record and reject deep imports.
- [ ] Step 3: Run exact-head CI before creating production module files.
  - Expected: TypeScript `TS2307` from `layout.test.ts` because `./index` does not exist yet. Any additional diagnostic must be investigated before proceeding.

### Task 2: Implement the pure House layout feature

**Files:**
- Create: `src/game/world/houses/layout.ts`
- Create: `src/game/world/houses/index.ts`
- Modify: `src/game/world/index.ts`

**Interfaces:**
- `export interface HouseLayout` contains `interiorId`, `x`, `z`, `rotation`, `wallColor`, and `roofColor`.
- `export interface HouseBlockerCircle` contains readonly `x`, `z`, and `radius`.
- `export const HOUSE_LAYOUTS: readonly HouseLayout[]` retains the exact four records and order.
- `export function getHouseWallBlockerCircles(layout: HouseLayout): HouseBlockerCircle[]` performs the scaled wall transform.
- `export function getHouseInteriorBlockerCircles(layout: HouseLayout): HouseBlockerCircle[]` performs the unscaled furniture transform.

- [ ] Step 1: Add the immutable house layout and both existing local blocker tables to `layout.ts`.
- [ ] Step 2: Implement the Y-axis transform as `x + lx*cos(r) + lz*sin(r)` and `z - lx*sin(r) + lz*cos(r)`; scale wall coordinates/radius by `1.55` and leave furniture values unchanged.
- [ ] Step 3: Add `houses/index.ts` exporting the layout and helpers/types; re-export the nested `./houses` public symbols from `world/index.ts`.
- [ ] Step 4: Run layout and architecture tests, then the full TypeScript/unit/production build CI.

### Task 3: Integrate layout in application composition

**Files:**
- Modify: `src/main.ts`

- [ ] Step 1: Import `HOUSE_LAYOUTS`, blocker helpers and `HouseLayout` type from the existing World public entry `./game/world`.
- [ ] Step 2: Change `addHouse` to accept one `HouseLayout`, read its existing visual/transform values, and register the results of `getHouseWallBlockerCircles(layout)` in the existing `collisionCircles` array.
- [ ] Step 3: Replace four hard-coded `addHouse(...)` calls with iteration over `HOUSE_LAYOUTS` in the exact existing order.
- [ ] Step 4: Change `registerInterior` to accept the same layout, register furniture circles via `getHouseInteriorBlockerCircles(layout)`, and store its existing `interiorId` on the `HouseInterior` record.
- [ ] Step 5: Replace four hard-coded interior registrations with iteration over `HOUSE_LAYOUTS`; use the stored `interiorId` for doorway candidates while retaining existing array ordering and resolver behavior.
- [ ] Step 6: Run exact-head CI and confirm the complete E2E and visual-review jobs relevant to `main.ts` changes.

### Task 4: Whole-branch review and integration

**Files:**
- Verify: `src/game/world/houses/layout.ts`, `index.ts`, `layout.test.ts`
- Verify: `src/game/world/index.ts`, `src/main.ts`, and architecture boundary tests

- [ ] Step 1: Compare all four house records and 14 local blockers against the pre-change code.
- [ ] Step 2: Verify transformed output at positive/negative rotations and check stable house/interior identifiers.
- [ ] Step 3: Run exact-head typecheck, all unit tests, production build, applicable Chromium/WebKit E2E and visual-review jobs.
- [ ] Step 4: Verify the exact tested HEAD on Cloudflare Preview.
- [ ] Step 5: Self-review Critical / Important / Minor; validate each finding, fix valid Critical/Important findings and resolve fixed threads.
- [ ] Step 6: Merge only after all exact-head required checks and Preview succeed, the PR is mergeable, and review threads are clear; then verify post-merge main CI and production deployment.