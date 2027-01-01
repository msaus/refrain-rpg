# Save/Load Controls UI Feature Boundary Implementation Plan

> **For agentic workers:** Use the Superpowers executing-plans and test-driven-development workflows. Execute each task in order and record evidence.

**Goal:** Move the existing Save/Load UI event-binding module behind a public feature entry point without changing behavior.

**Architecture:** Keep persistence and game-state ownership in application/persistence modules. The UI feature owns only button event binding and listener disposal.

**Tech Stack:** TypeScript, Vitest, existing architecture dependency-boundary helpers, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-save-load-controls-ui-feature-design.md`

## Global constraints

- Preserve callback routing, nullable controls, listener cleanup, and idempotent disposal.
- Do not change save format, storage, persistence, or application workflow.
- Do not add dependencies, abstractions, or a separate Save/Load controller.
- Do not claim local execution without an available checkout and observed output.
- Link all work to Issue #306 and PR body.

## Task 1 — Architecture contract (TDD RED)

Files:
- Modify `src/architecture/dependency-boundaries.test.ts`
- Existing implementation: `src/ui/save-load-controls.ts`
- Existing test: `src/ui/save-load-controls.test.ts`

Steps:
1. Inspect existing feature-entrypoint test helpers and current consumer import.
2. Register `src/ui/save-load-controls/index.ts` in the feature entrypoint list.
3. Assert the `main.ts` consumer resolves `./ui/save-load-controls` to the new public entry point and not an implementation path.
4. Run the targeted architecture test in GitHub Actions.
5. Confirm the failure is specifically the absent new entry point. Correct any unrelated assertion failures before proceeding.

## Task 2 — Move implementation and test (GREEN)

Files:
- Move `src/ui/save-load-controls.ts` → `src/ui/save-load-controls/save-load-controls.ts`
- Move `src/ui/save-load-controls.test.ts` → `src/ui/save-load-controls/save-load-controls.test.ts`
- Create `src/ui/save-load-controls/index.ts`
- Verify `src/main.ts`

Steps:
1. Move implementation and focused test. Preserve the test Git blob SHA; implementation may change only its relative import if one exists and requires adjustment.
2. Add narrow barrel exports for `bindSaveLoadControls` and the three existing public types.
3. Keep consumer behavior and dependency objects unchanged.
4. Run focused tests and architecture tests in CI.

## Task 3 — Full verification and review

1. Search repository for stale paths and deep imports.
2. Verify typecheck, full unit suite, production build, Chromium Desktop and WebKit Mobile E2E, and relevant visual checks.
3. Inspect exact-head CI and Cloudflare Preview.
4. Perform Superpowers self-review; classify Critical / Important / Minor and validate each finding against source.
5. Resolve all valid review threads.
6. Merge only when exact-head CI is fully green, preview is deployed for the final head, PR is mergeable, and no unresolved review threads remain.
7. Update Issue #306 and this plan with exact evidence.

## Completion criteria

- Save/Load controls have a single public feature entry point.
- Consumers do not deep-import implementation.
- Existing tests and runtime behavior remain unchanged.
- Persistence and state ownership remain outside UI.
- Required CI and review gates pass.
