# Tree Asset Runtime Feature Boundary Implementation Plan

> Execute in order with Superpowers TDD and verification-before-completion.

**Goal:** Add a public entry point for the existing Tree Asset Runtime subfeature without changing any tree behavior.

**Architecture:** `src/game/world/trees/index.ts` owns the public facade for tree asset runtime utilities. The parent World index re-exports through it; main continues to import from the World facade.

**Spec:** `docs/superpowers/specs/2027-01-01-tree-asset-runtime-feature-design.md`

## Global constraints
- Preserve every material, numeric default, transform calculation, mesh name, shadow flag, normalization result and error message.
- Preserve the `tree-asset-runtime.ts` implementation byte-for-byte.
- No main imports, GLB loading, placement, scene ownership, collision, disposal or dependency changes.
- PR #315 currently owns `src/architecture/dependency-boundaries.test.ts`; do not edit that file until #315 integrates.

## Task 1 — RED
Files:
- `src/game/world/trees/tree-asset-runtime.test.ts`

Steps:
1. Change only the import specifier from `./tree-asset-runtime` to `./index`.
2. Run GitHub Actions and confirm TS2307/missing module for the absent `trees/index.ts`.
3. Leave production implementation and World public index unchanged until the RED evidence is recorded.

## Task 2 — GREEN
Files:
- Add `src/game/world/trees/index.ts`.
- Update `src/game/world/index.ts`.
- Keep `tree-asset-runtime.ts` byte-for-byte unchanged.

Steps:
1. Export the four existing functions and both public interfaces from `./tree-asset-runtime`.
2. Route the parent World index's existing exports through `./trees`.
3. Do not change the `main.ts` import or runtime call sites.

## Task 3 — Architecture guard and verification
1. After PR #315 integrates, add the nested Trees entry to `featureEntrypoints`.
2. Assert `src/game/world/index.ts` resolves `./trees` to `src/game/world/trees/index.ts`; verify no external deep imports.
3. Run focused tests, complete typecheck/unit/build and any relevant E2E/visual jobs.
4. Confirm Cloudflare Preview for exact final HEAD.
5. Self-review Critical / Important / Minor, resolve valid threads, and merge only with exact-head CI green, mergeable, and zero unresolved threads.
6. Update Issue #317 and parent Issue #125 with evidence.

## Completion criteria
- World remains the consumer-facing facade.
- Trees exposes one explicit nested public entry.
- Runtime implementation remains byte-for-byte unchanged.
- Existing tests remain behaviorally identical except for the import path.
