# World Buildings Layout Design

Date: 2027-01-02
Issue: #338
Parent: #125

## Intent

Give the fixed village-house layout and house-specific spatial rules a named owner under `src/game/world/buildings/`. The purpose is to make World/Buildings data reusable and independently testable without moving application-owned Three.js scene construction, rendering, or lifecycle behavior into a generic framework.

## Current state

- Four village houses are positioned and colored inline in `src/main.ts` by separate `addHouse(...)` and `registerInterior(...)` calls.
- The shell blocker array is local to `addHouse`; the transform uses the house's `1.55` X/Z scale, Y rotation, and world position.
- Furniture blocker coordinates are local to `registerInterior`; the transform uses only the house's Y rotation and world position.
- `updateInterior()` repeats inverse world-to-house-local coordinate transformation for both the active interior and doorway candidates.
- `src/app/world/house-interior-session/` already owns the independent enter/exit threshold policy.
- `src/game/world/index.ts` is the public World API; nested `trees` and `props` features already have their own public `index.ts` files.

## Selected design

Create `src/game/world/buildings/layout.ts` as a pure module owning:
- the immutable `VILLAGE_HOUSE_LAYOUT` of four records, retaining their existing numeric-string IDs, positions, rotations, wall colors, and roof colors;
- `WorldCollisionCircle` and `WorldPosition` value types;
- `createVillageHouseShellCollisionCircles(placement)`, which returns the existing nine shell blockers transformed with the current 1.55 horizontal scale and Y rotation;
- `createVillageHouseInteriorCollisionCircles(placement)`, which returns the existing five furniture blockers transformed with the current unscaled Y rotation;
- `getVillageHouseLocalPosition(placement, worldPosition)`, which performs the exact inverse Y-rotation transform already used by `updateInterior()`.

Expose those APIs through `src/game/world/buildings/index.ts`, then re-export from `src/game/world/index.ts`. `main.ts` keeps importing World only through `./game/world` and remains responsible for Three.js geometry creation, adding groups to the scene, collision-list ownership, WorldLifecycle disposal, active interior state, UI messages, and camera behavior.

## Approaches considered

1. Extract pure building layout and spatial rules into a nested World/Buildings feature — selected. It creates a clear domain boundary with deterministic unit tests, keeps browser/rendering dependencies out of the data model, and gives the larger visual factory an explicit home for a later slice.
2. Move the complete exterior/interior Three.js geometry construction into the module in this same change — deferred. The existing geometry builder uses browser CanvasTexture roof generation and app-scoped mesh/material helpers; combining that large scene-ownership refactor with the layout move would make the change harder to verify and review.
3. Leave the data in `main.ts` and only rename local helpers — rejected because it would not create a reusable World feature boundary or independently testable layout/spatial policy.

## Behavior constraints

- Preserve house IDs `0` through `3`, positions `(-10,-2)`, `(10,-5)`, `(-11,9)`, `(12,10)`, rotations `-0.12`, `0.18`, `0.1`, `-0.2`, and their exact wall/roof colors.
- Preserve the exact nine shell blocker triples and the exact five interior furniture blocker triples.
- Preserve shell scale `1.55` in X/Z and blocker radius scaling by `1.55`.
- Use the same Three.js positive Y-rotation coordinate convention for both world/local transforms.
- Preserve doorway thresholds (`abs(x) < 2.4`, `1.2 < z < 4.4`) and exit thresholds in `house-interior-session` unchanged.
- Preserve all mesh geometry, materials, door/window/roof appearance, house and interior visibility, disposal, camera, save/load, UI messaging, and gameplay behavior.
- No DOM, CanvasTexture, WebGL, SceneLifecycle, or other browser/runtime dependency in `layout.ts`.

## Non-goals

- Do not move house geometry or roof texture creation in this slice.
- Do not move the active-interior state machine or duplicate the House Interior Session transition resolver.
- Do not create a generic physics/collision engine or add dependencies.
- Do not change house art, coordinates, collision radii, entry/exit thresholds, or Japanese messages.

## Verification

1. RED: add `buildings/layout.test.ts` importing from `./index` before the production entry exists; confirm the exact-head typecheck shows only the expected TS2307.
2. GREEN: add the immutable layout and three pure spatial functions with unchanged constants/formulas.
3. Update `main.ts` to consume the canonical layout/collision/local-transform API; add nested World/Buildings barrel exports and architecture-boundary coverage.
4. Run exact-head typecheck, unit tests, production build, pinned Playwright runtime, Chromium/WebKit E2E, and applicable Visual Review jobs.
5. Self-review Critical / Important / Minor, validate reviewer findings against source, and resolve fixed threads.
6. Merge only when all exact-head CI jobs succeed, Cloudflare Preview matches the same SHA, and review threads are clear.