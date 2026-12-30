# Character Runtime Boundary Migration Plan

Issue: #199
Design: [2026-12-30-character-runtime-boundary-design.md](../specs/2026-12-30-character-runtime-boundary-design.md)

## Task 1 — Add the boundary regression test (RED)
- Update `src/architecture/dependency-boundaries.test.ts` with an assertion that `src/main.ts` has no import specifier for `./game/external-character-runtime`, while its Character feature import resolves to `src/game/character/index.ts`.
- Keep the existing public-entrypoint and deep-import checks.
- Run the focused architecture test using the repository's existing Vitest command.
- Expected RED: the new assertion fails because main currently imports the root runtime module.
- Do not change production code in this task.

## Task 2 — Move runtime and test behind Character (GREEN)
- Move `src/game/external-character-runtime.ts` to `src/game/character/external-runtime.ts`.
- Move `src/game/external-character-runtime.test.ts` to `src/game/character/external-runtime.test.ts`.
- Update relative imports inside the moved implementation and test. Keep imports of shared `asset-manager` and `scene-lifecycle` pointing to their shared parent locations.
- Export the current public runtime API from `src/game/character/index.ts` without renaming symbols or changing signatures.
- Change `src/main.ts` to consume runtime exports from `./game/character`; retain generated manifest imports and all unrelated imports.
- Update any other references found during the full repository inventory.
- Run focused Character and architecture tests; expected GREEN.

## Task 3 — Verify and review
- Search all tracked source, test, docs, generated, and configuration paths for the old module path and stale relative imports.
- Run the complete test suite, typecheck, production build, and relevant existing CI workflows.
- Review the complete diff for behavior changes, moved tests/fixtures, import cycles, API omissions, and accidental unrelated edits.
- Run Superpowers code review; independently validate findings, fix valid issues, and repeat review until no valid unresolved findings remain.
- Create/update the PR with `Closes #199`; merge only after exact-head CI succeeds, the PR is mergeable, and valid unresolved review findings are zero.

## Review focus
- Relative import paths from the new nested runtime and test locations.
- All existing exports consumed by `main.ts` and other modules remain available from the Character entrypoint.
- Shared AssetManager and SceneLifecycle ownership is not accidentally moved or duplicated.
- Runtime asset paths and async disposal semantics are unchanged.
- No direct feature-internal imports or cycles are introduced.

## Execution notes
The repository's supported GitHub workflow is used for edits and CI. No new workflow or dependency is introduced. The current harness has no independent subagent reviewer; report author self-review honestly rather than claiming an independent review.
