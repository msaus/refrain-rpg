# World Props Nested Feature Entry Implementation Plan

> Follow Superpowers writing-plans, test-driven-development, systematic-debugging, and verification-before-completion.

**Goal:** Expose the existing Village and Royal Town Props APIs through one nested public entry point without changing implementation behavior.

**Architecture:** `src/game/world/props/` owns Village and Royal Town set dressing. The parent `src/game/world/index.ts` forwards public APIs through the Props entry. `modular-parts.ts` stays private.

**Spec:** `docs/superpowers/specs/2027-01-01-world-props-feature-entry-design.md`

## Global constraints

- Preserve layout values, function signatures, creation order, collisions, cleanup, disposal/idempotency, and error behavior.
- Keep `village-props.ts`, `royal-town-props.ts`, and `modular-parts.ts` unchanged.
- Export only existing public functions/constants/types; do not export modular-parts internals.
- Do not edit the shared architecture test until PR #316 integrates.
- No new layer, service, class, container, or dependency.

## Task 1 — Public entry contract (TDD RED)

Files:
- `src/game/world/props/world-props.test.ts`
- `src/game/world/props/village-props.test.ts`
- `src/game/world/props/royal-town-props.test.ts`

Steps:
1. Change the imports of `addVillageProps`, `addRoyalTownStreetProps`, `VILLAGE_PROP_LAYOUT`, and `ROYAL_TOWN_PROP_LAYOUT` to `./index`.
2. Keep all assertions unchanged.
3. Do not add the Props barrel or change parent World exports.
4. Confirm the exact-head RED is only the expected TS2307 missing `./index` errors.

## Task 2 — Public entry implementation (GREEN)

Files:
- Add `src/game/world/props/index.ts`.
- Update `src/game/world/index.ts`.

Steps:
1. Re-export `addVillageProps`, `VILLAGE_PROP_LAYOUT`, and `VillagePropPlacement` from `./village-props`.
2. Re-export `addRoyalTownStreetProps`, `ROYAL_TOWN_PROP_LAYOUT`, and `RoyalTownPropPlacement` from `./royal-town-props`.
3. Do not export any symbol from `./modular-parts`.
4. Replace the four direct parent World re-exports with function/constant/type re-exports from `./props`.
5. Keep all implementation modules unchanged.

## Task 3 — Verification and review

1. Search for direct imports of Props implementation modules outside `props/index.ts` and private internal imports.
2. Verify all three focused Props test suites, typecheck, full unit suite, and production build.
3. Verify exact-head Actions and exact-head Cloudflare Preview if available.
4. Self-review Critical / Important / Minor; resolve review comments.
5. After PR #316 integrates, add the Props entry to `featureEntrypoints` and add an architecture assertion that World forwards through `./props` and the entry resolves to `props/index.ts`, in a separate PR.
6. Update Issue #327 and parent Issue #125 with exact evidence.

## Completion criteria

- All three focused Props tests import public `./index`.
- Parent World re-exports through `./props`.
- The Props index contains exactly the six existing public exports; modular-parts stays private.
- Three implementation modules remain unchanged.
- Exact-head required CI and Preview pass; no unresolved valid review threads remain.
