# Nested Trees Architecture Guard Implementation Plan

> Execute after PR #316 integrates; follow Superpowers TDD and verification-before-completion.

**Goal:** Protect the nested Trees public index introduced by PR #318.

**Spec:** `docs/superpowers/specs/2027-01-01-trees-architecture-guard-design.md`

## Global constraints
- Test-only change; do not alter tree runtime source, World exports, or main.
- Keep tree runtime implementation blob unchanged.
- PR #316 owns the shared architecture test until it merges; do not overlap.

## Task 1 — Add architecture contract
Files:
- `src/architecture/dependency-boundaries.test.ts`

Steps:
1. Refresh main after PR #316 merges.
2. Register `resolve(gameRoot, 'world/trees')` with entry `resolve(gameRoot, 'world/trees/index.ts')`.
3. Add a test that verifies `src/game/world/index.ts` resolves `./trees` to that nested index.
4. Assert parent World facade does not import `./trees/tree-asset-runtime` directly.
5. Assert `findFeatureDeepImports()` remains empty.

## Task 2 — Verify and finish
1. Run exact-head architecture/unit/typecheck/build CI.
2. Verify Cloudflare Preview for exact HEAD.
3. Self-review Critical / Important / Minor and validate comments.
4. Resolve all valid review threads.
5. Merge only if exact-head CI green, Preview deployed, PR mergeable and no unresolved threads.
6. Update Issue #321 and Issue #125 with exact evidence.

## Completion criteria
- The nested Trees index is a registered feature entry.
- World facade imports Tree APIs through `./trees`.
- External modules cannot import internal Tree implementation paths directly.
- No runtime files change.
