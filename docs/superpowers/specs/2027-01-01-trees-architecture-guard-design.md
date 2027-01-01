# Nested World Feature Entry Architecture Guards

Date: 2027-01-02
Issue: #329
Parent: #125
Related implementations: PR #318 (Trees), PR #328 (Props)

## Intent

Protect both nested World feature entry points with explicit architecture contracts. Trees and Props already expose narrow index.ts files and the parent World facade re-exports through them. This follow-up prevents future deep imports from bypassing those nested boundaries.

## Current state

- src/game/world/trees/index.ts re-exports the existing Tree Asset Runtime functions and public interfaces. PR #318 introduced this nested public boundary.
- src/game/world/props/index.ts exports only the six existing public Props symbols: two builders, two layout constants, and two placement types. PR #328 introduced this nested public boundary. Issue #327 recorded that a separate architecture guard was still needed.
- src/game/world/index.ts re-exports Trees via ./trees and Props via ./props.
- Focused tests in both nested features already import their public API through ./index.
- src/main.ts consumes World APIs through ./game/world and does not need direct nested implementation imports.
- src/architecture/dependency-boundaries.test.ts registers game/world as the outer feature, but does not register nested game/world/trees or game/world/props as feature entries.

## Selected design

Register both nested entries in featureEntrypoints:
- directory resolve(gameRoot, 'world/trees'), entry resolve(gameRoot, 'world/trees/index.ts')
- directory resolve(gameRoot, 'world/props'), entry resolve(gameRoot, 'world/props/index.ts')

Add focused architecture tests that:
- assert the parent src/game/world/index.ts references ./trees and ./props;
- assert each reference resolves to its corresponding nested index.ts;
- reject direct parent-facade references to ./trees/tree-asset-runtime, ./props/village-props, and ./props/royal-town-props;
- verify both nested directories are present in featureEntrypoints;
- run findFeatureDeepImports() so external consumers cannot bypass either nested public entry.

The outer World facade remains the consumer-facing entry point for main.ts.

## Ownership and behavior constraints

This is test-only architecture hardening:
- no change to Tree materials, canopy defaults/seeds/transforms, normalization, loading, error behavior, collision, scene ownership, or disposal;
- no change to Props placement, IDs, transforms, geometry, collision registration, or disposal;
- no change to World runtime exports or main consumers;
- no new dependency, layer, service, or abstraction.

## Approaches considered

1. Add two nested feature registrations and focused assertions to the existing shared architecture test — selected because both nested features share the same World parent facade and deep-import scanner, keeping the guard cohesive and avoiding duplicate global scans.
2. Create separate architecture test files for Trees and Props — rejected because the current boundary inventory and scanner live together in dependency-boundaries.test.ts; splitting would duplicate setup and make cross-feature consistency harder to maintain.
3. Change runtime imports or move additional implementation code — rejected because both public barrels and parent exports already exist; the only missing behavior is the regression guard.

## Sequencing constraint

PR #326 (Composition) merged at `c256526820b40394e0e5621110d593c712d6bbaf`, and PR #320 (Persistence) merged at `4ede36bda2db80f3addbaebb6e193c19e41efec9`. The shared architecture test is now ready for this World nested-entry guard. PR #332 (Dialogue Session) is waiting to add its own feature registration after this PR merges.

## Verification

On the current main baseline `4ede36bda2db80f3addbaebb6e193c19e41efec9`:
1. Add a RED test requiring both nested world/trees and world/props to be registered as feature entries; verify the missing registrations fail in exact-head GitHub Actions before implementation.
2. Add both registrations while keeping the failing test unchanged.
3. Assert the parent World facade re-exports both nested features through ./trees and ./props, resolving each specifier to its index.ts.
4. Assert there are no direct facade implementation imports and findFeatureDeepImports() remains empty.
5. Run exact-head typecheck/unit/build and relevant E2E/visual checks. Because this is architecture-test-only, document path-filtered skips accurately.
6. Verify exact-head Cloudflare Preview, self-review Critical/Important/Minor, resolve valid review threads, and merge only after all gates.

No runtime behavior changes are part of this design. No local execution or physical iPhone Safari verification is claimed.

## Sequencing update (2027-01-02)
- PR #326 / Composition and PR #320 / Persistence have both integrated. Current main HEAD is `4ede36bda2db80f3addbaebb6e193c19e41efec9`.
- PR #332 / Dialogue Session is waiting for this World nested-entry guard to merge before it edits the same architecture test.
- Both nested World implementations (Trees PR #318 and Props PR #328) are already in main; this PR adds test-only regression protection.


## GREEN implementation record (2027-01-02)
- Exact RED run #53184573251 on HEAD `26723a46e1063ad1c448f828dc2fd02bb2b3f052` failed only in the two new nested-entry registration assertions. 55 test files passed; 443/445 tests passed. Both parent World import-resolution assertions passed.
- GREEN registers `game/world/trees/index.ts` and `game/world/props/index.ts` in `featureEntrypoints`; the two RED tests are unchanged. No production source or nested API implementation changed.
