# World Props Nested Feature Entry Design

Date: 2027-01-01
Issue: #327
Parent: #125

## Intent

Make World Props a clear subfeature of World. The parent World module and focused Props tests should depend on one stable Props entry rather than individual implementation filenames.

## Current state

- `src/game/world/props/village-props.ts` owns Village placement metadata, scene set dressing, collision registration, shared geometry/material construction, and resource disposal.
- `src/game/world/props/royal-town-props.ts` owns Royal Town placement metadata, street furniture creation, collision registration, and generated-resource disposal.
- `src/game/world/props/modular-parts.ts` is a private helper used by Village Props.
- `src/game/world/index.ts` currently re-exports the public functions/constants/types directly from the two implementation modules.
- `world-props.test.ts`, `village-props.test.ts`, and `royal-town-props.test.ts` import those implementation modules directly.

## Approaches considered

1. **Add `src/game/world/props/index.ts` — selected.** Export the existing public Village/Royal Town functions, layout constants, and placement types. Route parent World and tests through this narrow public entry.
2. Export every file under Props — rejected. `modular-parts.ts` is a reusable internal implementation helper and should not become a public API.
3. Move prop construction into `world/index.ts` — rejected. It would collapse the subfeature boundary and make the parent module own details already isolated under Props.

## Goals

- Add one public entry point for Props.
- Keep `modular-parts.ts` private.
- Change parent World exports to consume `./props`.
- Change all three focused Props tests to consume `./index`.
- Preserve all runtime behavior and every public placement value.

## Non-goals

- No geometry/material algorithm changes.
- No change to collision registration or cleanup/resource ownership.
- No change to public function signatures, layout values, or exported type names.
- No changes to World backdrop/Tree features.
- No changes to shared architecture tests while PR #316 owns that file.
- No new classes/services/containers/dependencies.

## Public API

Export only:
- `addVillageProps`, `VILLAGE_PROP_LAYOUT`, `VillagePropPlacement`
- `addRoyalTownStreetProps`, `ROYAL_TOWN_PROP_LAYOUT`, `RoyalTownPropPlacement`

Do not export `ModularPartLibrary`, `createModularPartLibrary`, `createPartMesh`, or `createMaterialVariant`.

## Behavior invariants

- Village and Royal Town layouts remain byte-for-byte unchanged.
- Collision registration receives the same placement coordinates and radius.
- Generated meshes retain existing transforms, materials, shadows, and hierarchy.
- Disposers retain idempotency and dispose generated resources exactly once.
- Existing Town assets are not disposed by the Royal Town props disposer.
- Internal shared modular geometry/material resources remain encapsulated.

## Verification

Use TDD: change three focused tests to import the existing APIs from `./index`, with no barrel or production changes, and confirm expected TS2307. Then add the minimal index and change parent `world/index.ts` imports to `./props`. Run focused Props tests, typecheck, full unit suite, production build, and exact-head Actions. After PR #316's shared architecture-test change integrates, add a nested Props public-entry assertion in a separate follow-up. Self-review Critical / Important / Minor and resolve valid findings.

No local test execution or physical iPhone Safari verification is claimed.
