# Nested Trees Architecture Guard Design

Date: 2027-01-01
Issue: #321
Parent: #125
Related implementation: merged PR #318

## Intent

Protect the nested `World/Trees` public entry point with an explicit architecture contract. PR #318 added the public barrel and routed the parent World facade through it; this follow-up guards that boundary against future accidental direct imports.

## Current state

- `src/game/world/trees/index.ts` re-exports the four Tree Asset Runtime functions and two public interfaces.
- `src/game/world/index.ts` re-exports these APIs from `./trees`.
- The focused Tree runtime tests import from `./index`.
- `src/main.ts` imports through `./game/world`; it has no direct Tree implementation import.
- `src/architecture/dependency-boundaries.test.ts` registers `game/world` as a feature entry, but does not register nested `game/world/trees` separately or explicitly assert that the parent World facade resolves `./trees` to `trees/index.ts`.

## Selected design

- Add to `featureEntrypoints`:
  - directory `resolve(gameRoot, 'world/trees')`
  - entry `resolve(gameRoot, 'world/trees/index.ts')`
- Add one focused architecture test that reads `src/game/world/index.ts`, verifies its `./trees` module reference resolves to the nested index, rejects `./trees/tree-asset-runtime`, and runs `findFeatureDeepImports()`.
- This ensures external modules cannot bypass the nested index while the parent World facade remains the sole consumer-facing public entry.
- Do not change production source or tests.

## Ownership and behavior constraints

This is test-only architecture hardening:
- no material, canopy, seed, transform, normalization, or error behavior changes;
- no changes to World exports, main imports, tree asset loading, placement, collision, scene ownership, or disposal;
- no new dependencies, layers, or runtime abstractions.

## Parallel-work constraint

PR #316 currently owns `src/architecture/dependency-boundaries.test.ts` for the House Interior Session public-entry assertion. Add this guard only after #316 merges and refresh main, avoiding simultaneous edits to the shared architecture test.

## Verification

After #316 merges:
1. Assert the nested Trees feature entry is registered.
2. Assert World `./trees` resolves to the nested `index.ts`.
3. Assert no direct import of `./trees/tree-asset-runtime` from the parent facade.
4. Assert no external implementation deep imports through `findFeatureDeepImports()`.
5. Run exact-head typecheck/unit/build and relevant CI.
6. Verify exact-head Cloudflare Preview, perform self-review, resolve valid review threads, and merge only when all gates pass.

No runtime behavior changes are part of this design.
