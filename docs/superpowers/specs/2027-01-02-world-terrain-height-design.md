# World Terrain Height Design

Date: 2027-01-02
Issue: #340
Parent: #125

## Intent

Give the pure world-space terrain height rule a stable owner under `src/game/world/terrain/`. It is a World domain calculation used in actor placement and grounding, not an application composition detail.

## Current state

`src/main.ts` currently defines `getTerrainHeightAt(worldX, worldZ)` and uses it for hero, party, NPC, resident animation grounding, and debug ground-gap calculations. The rule has no dependencies and does not need a Three.js object or renderer.

## Selected design

- `src/game/world/terrain/height.ts` owns the exact current formula and exports `getTerrainHeightAt`.
- `src/game/world/terrain/index.ts` is the nested public Terrain entry.
- `src/game/world/index.ts` re-exports Terrain.
- `src/main.ts` imports the function from the World public entry and removes its local implementation; all existing call sites remain byte-for-byte unchanged.
- `src/architecture/dependency-boundaries.test.ts` registers Terrain and verifies `world/index.ts` resolves `./terrain` to `world/terrain/index.ts` only after the GREEN module exists.

## Formula contract

`terrainZ = -worldZ`

`broad = sin(worldX * 0.105 + cos(terrainZ * 0.08)) * 0.11 + cos(terrainZ * 0.13 - worldX * 0.04) * 0.07`

`detail = sin(worldX * 0.48 + terrainZ * 0.31) * cos(terrainZ * 0.39 - worldX * 0.22) * 0.025`

`height = -0.13 + broad + detail`

The formula's constants, sign convention, nesting, and operation ordering must not change.

## Approaches considered

1. Extract the pure function into a nested World/Terrain feature and keep mesh/scene ownership in `main.ts` — selected. This establishes domain ownership and makes ground samples independently testable with no rendering dependencies.
2. Move all terrain PlaneGeometry generation, shadow/material configuration, and scene registration in this slice — deferred. Those concerns require browser/Three.js ownership and are not necessary to establish a pure terrain height API.
3. Keep the function local or create a generic heightfield service — rejected. The function is a World rule and a generic abstraction would add indirection without a second concrete terrain implementation.

## Behavior constraints

- Preserve the sign conversion `terrainZ = -worldZ` because the terrain plane is rotated `-90°` around X.
- Preserve exactly all numeric constants and arithmetic order.
- Keep all roughly twenty existing `main.ts` call expressions and argument pairs unchanged.
- Preserve special indoor y=0 branches, animation bob offsets, actor phases, and debug ground-gap calculation.
- Module must not import Three.js, browser APIs, DOM, Canvas, SceneLifecycle, app state, or other features.
- Do not alter PlaneGeometry, vertex displacement, materials, shadows, lights, environment assets, camera or character normalization.

## Non-goals

- No terrain mesh/renderer refactor.
- No cache, sampling grid, interpolation, physics engine, or generic heightfield interface.
- No changes to house/collision layouts (tracked independently by Issue #338) or tree/prop placement.
- No gameplay, asset or visual change.

## Verification

1. RED: add a test importing from `./index` with no production module yet; exact-head CI should report only TS2307 for the missing entry.
2. GREEN: add `height.ts`, its nested `index.ts`, numeric contract tests, and World barrel export.
3. Add the nested feature registry entry and architecture guard after the public entry exists.
4. Change only the import/local function declaration in `main.ts`; use a source diff to confirm all call sites remain unchanged.
5. Run typecheck, all unit tests, production build, pinned Playwright runtime, relevant E2E and Visual Review.
6. Verify exact-head Preview, clear review findings/threads, and merge only with all checks successful.