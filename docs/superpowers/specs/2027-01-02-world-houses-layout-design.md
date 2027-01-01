# World Houses Layout Design

Date: 2027-01-02
Issue: #336
Parent: #125

## Intent

Give house placement and collision layout data an explicit nested boundary inside the World feature. `main.ts` remains responsible for constructing Three.js objects and composing gameplay/application behavior, while `world/houses` owns the data and pure transformations that describe the four authored houses and their associated collision circles.

## Current state

- Four house position/rotation/color records are embedded as four `addHouse(...)` calls in `src/main.ts`; the same position/rotation values are repeated in four `registerInterior(...)` calls.
- `addHouse` owns a nine-item local wall blocker table and applies the house's `1.55` X/Z scale, Y rotation, world translation, and `1.55` radius multiplier before adding circles to the shared array.
- `registerInterior` owns a five-item furniture blocker table and applies Y rotation plus world translation before adding circles to the same shared collision list.
- The scene groups, mesh/material creation, house/interior lifecycle, active interior state, collision storage, transition behavior, and camera are still application composition in `main.ts`.
- World already exposes `trees` and `props` as nested public entries. There is no `world/houses` directory yet.

## Selected design

Create `src/game/world/houses/layout.ts` to own:
- `HouseLayout` — `interiorId`, `x`, `z`, `rotation`, `wallColor`, and `roofColor`.
- `HouseBlockerCircle` — readonly world-space `x`, `z`, and `radius`.
- `HOUSE_LAYOUTS` — a readonly, ordered four-entry list retaining current interior IDs `'0'` through `'3'`.
- `HOUSE_WALL_BLOCKERS` — the existing nine local tuples, and `HOUSE_INTERIOR_FURNITURE_BLOCKERS` — the existing five local tuples.
- `getHouseWallBlockerCircles(layout)` — the existing local-scale → Y-rotation → world-translation calculation and radius scale.
- `getHouseInteriorBlockerCircles(layout)` — the existing local Y-rotation → world-translation calculation, preserving unscaled furniture radii.

Create `src/game/world/houses/index.ts` as the feature's only public entry. Re-export the layout, helper functions, and their types there. Re-export that entry from `src/game/world/index.ts`, matching the existing nested Trees and Props structure.

`main.ts` will call `addHouse(layout)` for `HOUSE_LAYOUTS` in their existing order; the rendering function will request wall blocker circles from the feature and add them to the shared collision array. Likewise `registerInterior(layout)` will request furniture blocker circles. It will use `layout.interiorId` when constructing doorway candidates so the existing string identifiers remain stable. Three.js visual construction, group storage, session resolver calls, messages, resource disposal, and camera/gameplay behavior remain in `main.ts`.

## Transform rules

For a house position `(x, z)`, rotation `r`, and local point `(lx, lz)`, use the same Y-axis rotation matrix as the current Three.js code:

- `worldX = x + lx * cos(r) + lz * sin(r)`
- `worldZ = z - lx * sin(r) + lz * cos(r)`

For wall blockers, first multiply local `lx` and `lz` by `HOUSE_SCALE.x/z = 1.55`, and multiply the local radius by `1.55`. For furniture blockers, do not scale local coordinates or radii.

## Fixed existing data

House layouts, in array order:

| ID | x | z | rotation | wall color | roof color |
|---|---:|---:|---:|---|---|
| `'0'` | -10 | -2 | -0.12 | `#d7bc94` | `#765047` |
| `'1'` | 10 | -5 | 0.18 | `#b8c4ad` | `#526d65` |
| `'2'` | -11 | 9 | 0.1 | `#c99f7d` | `#76534b` |
| `'3'` | 12 | 10 | -0.2 | `#d8c8a6` | `#8a6848` |

Wall blockers (local `x,z,radius`): `[-2.15,-1.75,0.72]`, `[2.15,-1.75,0.72]`, `[-2.15,1.75,0.72]`, `[2.15,1.75,0.72]`, `[-2.35,0,0.72]`, `[2.35,0,0.72]`, `[0,-2.05,0.75]`, `[-1.45,2.05,0.62]`, `[1.45,2.05,0.62]`.

Furniture blockers (local `x,z,radius`): `[-1.65,-1.55,0.92]`, `[1.25,-0.35,0.78]`, `[2.45,-1.7,0.48]`, `[-2.55,1.5,0.52]`, `[2.55,1.55,0.35]`.

## Alternatives considered

1. Move the complete house visual builder and all Three.js resources into World/Houses. Deferred: geometry/material creation currently relies on local shared scene helpers and lifecycle/disposal orchestration; that is a separate slice and should not be coupled to extracting stable layout data.
2. Move only pure layout and world-space blocker calculations. Selected: a narrow boundary with deterministic tests and minimal runtime risk.
3. Create a generalized collision or placement framework. Rejected: only four authored houses need this data today; a generic registry would add indirection without a current use case.

## Behavior constraints

- Preserve the house ordering, coordinates, rotations, colors, model scale, all 14 blocker definitions, and world-space calculation semantics.
- Preserve the existing `'0'` through `'3'` interior IDs and current `HouseInteriorSession` entry/exit thresholds and payloads.
- Preserve the shared collision array ownership and all current visual/scene lifecycle operations.
- No new dependencies or generic collision abstractions.

## Non-goals

- No changes to roof textures, house meshes, doors, windows, interior furniture geometry, lighting, shadows, or visual assets.
- No changes to `HouseInteriorSession`, movement, collision checks, camera, gameplay state, or message copy.
- No changes to the Character animation runtime or PR #335.

## Verification

1. RED: add focused layout tests importing `./index` and register `world/houses` as a nested feature plus an architecture guard before the production entry exists. Exact-head CI should fail only for the absent public entry/module.
2. GREEN: implement the readonly data and pure transform helpers; add the nested public entry and re-export it from `world/index.ts`.
3. Integrate `main.ts` to consume the layout entry, preserving house and interior creation order and shared collision ownership.
4. Verify the exact four layout records, 9 wall blockers and 5 furniture blockers per house, representative transformed coordinates/radii, and the public entrypoint boundary.
5. Run exact-head CI, applicable E2E/visual-review jobs, and exact-head Cloudflare Preview. Merge only when CI/Preview/review/mergeability gates all pass.