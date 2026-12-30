# Battle UI Feature Boundary Implementation Plan

> **For agentic workers:** Execute this plan task-by-task using the Superpowers TDD workflow. Each implementation step must have a verified failing test first.

**Goal:** Move Battle's two DOM presentation modules and their focused tests into `src/ui/battle/`, expose them through `src/ui/battle/index.ts`, and route application composition through `./ui/battle`.

**Architecture:** Keep Battle rules in `src/game/battle/`. The new UI folder owns only DOM presentation and listener lifecycle. Its barrel re-exports the existing public symbols without wrappers or new abstractions. `src/main.ts` remains the composition owner and changes only the two import specifiers.

**Tech Stack:** TypeScript, Vitest, existing TypeScript module resolution, GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-30-battle-ui-feature-boundary-design.md`

## Global Constraints
- Preserve exported names, signatures, DOM IDs, CSS classes, callbacks, data contracts, and rendering behavior.
- Do not change Battle rules, gameplay state ownership, markup, CSS, layout, or copy.
- Keep implementation and focused tests together under `src/ui/battle/`.
- External consumers must import the feature through `src/ui/battle/index.ts`.
- Do not add dependencies or generic panel abstractions.

## Review Focus
- Public API completeness: preserve both value exports and all public types through the barrel.
- Import resolution: directory imports resolve to `index.ts` under the existing TypeScript config.
- Test locality: moved tests resolve their panel modules with local relative paths.
- Boundary enforcement: imports from outside `src/ui/battle/` cannot target internal files.
- Behavior preservation: DOM IDs, listener disposal, visibility, HP clamping, and nullable hide behavior remain unchanged and are covered by the existing focused tests.

---

### Task 1: Add the failing public-entrypoint architecture test

**Files:** Modify `src/architecture/dependency-boundaries.test.ts`.

- [x] Add `src/ui/battle` and `src/ui/battle/index.ts` to the `featureEntrypoints` inventory.
- [x] Assert that `src/main.ts` imports `./ui/battle` exactly once, resolves it to the public entry point, and does not import either old flat module path.
- [x] Run the exact PR-head CI core test suite and confirm the new assertion fails because `./ui/battle` is not yet imported.

**RED evidence:** PR #202, commit `4aa9a0dfb9dae98a1de8e2fee3365ec758f15670`, GitHub Actions run #1076. The new test failed at `src/architecture/dependency-boundaries.test.ts:477`: expected one `./ui/battle` import, received zero. The run reported 1 failed test and 305 passed.

### Task 2: Move Battle presentation modules and tests

**Files:**
- Move `src/ui/battle-action-panel.ts` → `src/ui/battle/battle-action-panel.ts`.
- Move `src/ui/battle-action-panel.test.ts` → `src/ui/battle/battle-action-panel.test.ts`.
- Move `src/ui/battle-status-panel.ts` → `src/ui/battle/battle-status-panel.ts`.
- Move `src/ui/battle-status-panel.test.ts` → `src/ui/battle/battle-status-panel.test.ts`.

- [ ] Preserve both implementation files exactly.
- [ ] Preserve test assertions and fixtures exactly; only adjust relative imports if required by the new location.
- [ ] Verify no other source, test, fixture, mock, snapshot, script, or config references the old paths.

### Task 3: Add the public UI entry point and update composition

**Files:**
- Create `src/ui/battle/index.ts`.
- Modify `src/main.ts`.

- [ ] Re-export `BattleActionPanel`, `BattleActionPanelActions`, and `BattleActionPanelVisibility`.
- [ ] Re-export `renderBattleStatusPanel`, `BattleStatusPanelPresentation`, and `BattleStatusPanelElements`.
- [ ] Replace the two direct imports in `src/main.ts` with one import from `./ui/battle`.
- [ ] Run the new architecture assertion and both focused panel test files.

### Task 4: Verify and review

- [ ] Search the complete repository for old module paths and direct deep imports.
- [ ] Run focused panel tests, architecture tests, typecheck, full unit suite, and production build.
- [ ] Run relevant Chromium and WebKit E2E suites through CI.
- [ ] Inspect the complete diff for accidental behavior, markup, CSS, or state-ownership changes.
- [ ] Perform Superpowers self-review; validate findings and resolve all valid Critical/Important issues.
- [ ] Merge only after exact-head CI is fully green and the PR is mergeable.

**Acceptance:** No stale imports, all required checks pass, and no valid unresolved Critical/Important findings remain.
