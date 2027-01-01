# Nested Trees Architecture Guard Implementation Plan

> Follow Superpowers writing-plans, test-driven-development, systematic-debugging, and verification-before-completion.

**Goal:** Add a focused regression guard for the nested World/Trees public entry point without changing production behavior.

**Architecture:** `src/game/world/trees/index.ts` is the nested feature entry. The parent `src/game/world/index.ts` remains the consumer-facing World facade and must re-export through `./trees`. Tree runtime ownership, Three.js resources, loading, normalization, and disposal remain unchanged.

**Design:** `docs/superpowers/specs/2027-01-01-trees-architecture-guard-design.md`

## Task 1 — Establish the failing architecture contract (TDD RED)

File: `src/architecture/dependency-boundaries.test.ts`

1. Add a focused test for the World/Trees nested public entry contract.
2. Read `src/game/world/index.ts` and collect its module references.
3. Assert that the `./trees` reference exists and resolves to `src/game/world/trees/index.ts`.
4. Assert that the parent World facade does not import `./trees/tree-asset-runtime` directly.
5. Assert that nested Trees is present in `featureEntrypoints`.
6. Run the exact-head Typecheck/Unit/Build CI and verify the expected failing assertion is limited to the missing nested feature registration. Do not infer RED from the code shape alone.

## Task 2 — Register the nested feature (GREEN)

File: `src/architecture/dependency-boundaries.test.ts`

1. Add `{ directory: resolve(gameRoot, 'world/trees'), entry: resolve(gameRoot, 'world/trees/index.ts') }` to `featureEntrypoints`.
2. Keep the focused test from Task 1 unchanged.
3. Verify the new test passes and the existing global deep-import check continues to pass.
4. Do not modify `src/game/world/index.ts`, `src/game/world/trees/index.ts`, `src/main.ts`, or any Tree implementation/test files.

## Task 3 — Full verification and review

1. Run exact-head typecheck, unit tests, and production build.
2. Verify all applicable E2E/visual jobs and Cloudflare Preview status from the exact same HEAD; record skipped jobs as skipped, not passed.
3. Self-review Critical / Important / Minor, verify findings against the code, and resolve valid review threads.
4. Keep the PR Draft until exact-head checks, Preview, mergeability, and review gates are satisfied.
5. After merge, verify the merge SHA, main CI, and deployment status.

## Constraints

- No production source or test changes.
- Preserve tree material, canopy defaults/seeds/transforms, normalization, error semantics, loading, collisions, scene ownership, and disposal.
- No new dependencies, service classes, generic layers, or abstractions.
- No local test execution or physical iPhone Safari verification is claimed when unavailable.
- Keep the design summary and this plan path in Issue #329 so the implementation rationale is traceable from the Issue.
