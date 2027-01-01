# World Buildings Layout Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Move fixed village-house layout and house-specific collision/local-coordinate rules behind a nested World/Buildings feature entry without changing the scene or gameplay behavior.

**Architecture:** A pure `layout.ts` owns four immutable placement records, nine shell blockers, five interior blockers, and Y-rotation coordinate transforms. `buildings/index.ts` and `world/index.ts` expose that API; `main.ts` keeps visual construction and application lifecycle responsibilities.

**Tech Stack:** TypeScript, Three.js coordinate conventions, Vitest, GitHub Actions, Cloudflare Workers Preview.

**Spec:** `docs/superpowers/specs/2027-01-02-world-buildings-layout-design.md`

## Global Constraints

- Preserve four layout records: ID `0` at `(-10,-2)` rotation `-0.12` wall `#d7bc94` roof `#765047`; ID `1` at `(10,-5)` rotation `0.18` wall `#b8c4ad` roof `#526d65`; ID `2` at `(-11,9)` rotation `0.1` wall `#c99f7d` roof `#76534b`; ID `3` at `(12,10)` rotation `-0.2` wall `#d8c8a6` roof `#8a6848`.
- Preserve shell blocker tuples `[(-2.15,-1.75,0.72),(2.15,-1.75,0.72),(-2.15,1.75,0.72),(2.15,1.75,0.72),(-2.35,0,0.72),(2.35,0,0.72),(0,-2.05,0.75),(-1.45,2.05,0.62),(1.45,2.05,0.62)]` and the `1.55` X/Z scale/radius factor.
- Preserve furniture tuples `[(-1.65,-1.55,0.92),(1.25,-0.35,0.78),(2.45,-1.7,0.48),(-2.55,1.5,0.52),(2.55,1.55,0.35)]` without additional scaling.
- Preserve positive Y rotation: world point `x'=cos(r)*x + sin(r)*z`, `z'=-sin(r)*x + cos(r)*z`; inverse local point `x'=cos(r)*dx - sin(r)*dz`, `z'=sin(r)*dx + cos(r)*dz`.
- Keep `src/app/world/house-interior-session` as the sole owner of doorway/exit transition thresholds.
- Keep DOM/canvas, geometry, material, scene registration, visibility, collision-list ownership, and SceneLifecycle in `main.ts`.
- Keep public imports through `src/game/world/index.ts`; do not add runtime dependencies.

## Review Focus

- House rotation sign and inverse transformation — wrong sign would displace doorway detection and shell blockers.
- Horizontal shell scale and radius scaling — preserve `1.55` for X/Z and radius, but not Y.
- Numeric-string IDs and four-house order — preserve the current transition resolver mapping and shell/interior association.
- Interior furniture blockers — preserve their unscaled local coordinates and Y-rotation transform.
- Boundary equality — helper transform itself must not change the separate entry/exit threshold operators.

---

### Task 1: Add RED tests for the nested Buildings API

**Files:**
- Create: `src/game/world/buildings/layout.test.ts`

**Interfaces:**
- Tests import `VILLAGE_HOUSE_LAYOUT`, `createVillageHouseShellCollisionCircles`, `createVillageHouseInteriorCollisionCircles`, and `getVillageHouseLocalPosition` from `./index`.

- [ ] Step 1: Add tests asserting all four placement IDs, positions, rotations, and palette values.
- [ ] Step 2: Add tests asserting the first house produces exactly nine shell blocker circles and the expected first transformed center/radius; also assert all blocker radii are scaled by `1.55`.
- [ ] Step 3: Add tests asserting exactly five interior furniture blockers and the expected first transformed center/radius with no scale multiplier.
- [ ] Step 4: Add a test rotating a known local point by a non-zero placement rotation and verify `getVillageHouseLocalPosition` returns the original local coordinates.
- [ ] Step 5: Run exact-head CI before `layout.ts`/`index.ts` exist. Expected RED: only the intended TS2307 missing `./index` module error in the new focused test.

### Task 2: Implement the pure Buildings layout module (GREEN)

**Files:**
- Create: `src/game/world/buildings/layout.ts`
- Create: `src/game/world/buildings/index.ts`

**Interfaces:**
- `export interface VillageHousePlacement { readonly id: string; readonly x: number; readonly z: number; readonly rotation: number; readonly wallColor: string; readonly roofColor: string }`.
- `export interface WorldPosition { readonly x: number; readonly z: number }`.
- `export interface WorldCollisionCircle extends WorldPosition { readonly radius: number }`.
- `export const VILLAGE_HOUSE_LAYOUT: readonly VillageHousePlacement[]`.
- `export function createVillageHouseShellCollisionCircles(placement: VillageHousePlacement): WorldCollisionCircle[]`.
- `export function createVillageHouseInteriorCollisionCircles(placement: VillageHousePlacement): WorldCollisionCircle[]`.
- `export function getVillageHouseLocalPosition(placement: Pick<VillageHousePlacement, 'x' | 'z' | 'rotation'>, worldPosition: WorldPosition): WorldPosition`.

- [ ] Step 1: Implement exact readonly layout data and the two existing blocker tuple tables as private constants.
- [ ] Step 2: Implement a private positive-Y-rotation helper using `x'=cos(r)*x + sin(r)*z`, `z'=-sin(r)*x + cos(r)*z`.
- [ ] Step 3: Implement shell blockers with `1.55` horizontal scale and radius factor; implement interior blockers without scale.
- [ ] Step 4: Implement the inverse local-position transform using placement position and rotation.
- [ ] Step 5: Export the API from `buildings/index.ts` and run the focused test to green.

### Task 3: Integrate the World public entry and application composition

**Files:**
- Modify: `src/game/world/index.ts`
- Modify: `src/main.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

- [ ] Step 1: Re-export layout values, helpers, and public types from `src/game/world/index.ts`.
- [ ] Step 2: Add `world/buildings` to the nested architecture `featureEntrypoints` inventory and a focused guard that confirms the nested public `index.ts` exists and is the allowed entry.
- [ ] Step 3: Change `addHouse` to accept a `VillageHousePlacement`, use its current position/rotation/palette, and add the returned shell collision circles to `collisionCircles`.
- [ ] Step 4: Iterate `VILLAGE_HOUSE_LAYOUT` in its existing order when constructing shells and interiors; change `registerInterior` to accept the same placement and use the returned furniture blockers.
- [ ] Step 5: Replace both inline inverse-rotation calculations in `updateInterior()` with `getVillageHouseLocalPosition`; preserve the current doorway conditions and House Interior Session call unchanged.
- [ ] Step 6: Verify `main.ts` still imports all World APIs through `./game/world` and does not import `./game/world/buildings/layout` directly.

### Task 4: Exact-head verification and review

**Files:**
- Verify: all new/changed files in Tasks 1–3.

- [ ] Step 1: Run typecheck, all unit tests, and production build on exact HEAD.
- [ ] Step 2: Run pinned Playwright runtime, all required Chromium and WebKit E2E shards, and Visual Review jobs.
- [ ] Step 3: Verify Cloudflare Preview is deployed for the exact same HEAD.
- [ ] Step 4: Self-review Critical / Important / Minor and independently validate every reviewer finding; resolve only fixed threads.
- [ ] Step 5: Merge only when all exact-head jobs pass, Preview succeeds, review threads are clear, and the PR is mergeable; verify post-merge main CI and production deploy.