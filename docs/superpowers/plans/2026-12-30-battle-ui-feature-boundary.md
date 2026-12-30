# Battle UI Feature Boundary Implementation Plan

> **For implementation:** Use the Superpowers TDD workflow. Add the boundary assertion first, verify it fails for the missing public entry point, then implement the smallest move that makes it pass. Preserve behavior.

**Goal:** Move Battle's two DOM presentation modules and their focused tests into `src/ui/battle/`, expose them through `src/ui/battle/index.ts`, and route application composition through `./ui/battle`.

**Architecture:** Keep Battle rules in `src/game/battle/`. The new UI folder owns only DOM presentation and listener lifecycle. Its barrel re-exports the existing public symbols without wrappers or new abstractions. `src/main.ts` remains the composition owner and changes only the two import specifiers.

**Tech Stack:** TypeScript, Vitest, existing TypeScript module resolution, GitHub Actions CI.

---

### Task 1: Add the failing public-entrypoint architecture test

**Files:**
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Steps:**
1. Add `src/ui/battle` and `src/ui/battle/index.ts` to the existing `featureEntrypoints` inventory.
2. Add an architecture test asserting `src/main.ts` imports `./ui/battle` exactly once and that it resolves to the public `index.ts`.
3. Assert the two old flat import specifiers are absent and that the global deep-import check remains clean.
4. Run the focused architecture test and confirm it fails because the public import does not yet exist.

**Acceptance:** The new test fails for the intended missing-entrypoint reason; existing tests are not altered.

### Task 2: Move Battle presentation modules and tests

**Files:**
- Move: `src/ui/battle-action-panel.ts` → `src/ui/battle/battle-action-panel.ts`
- Move: `src/ui/battle-action-panel.test.ts` → `src/ui/battle/battle-action-panel.test.ts`
- Move: `src/ui/battle-status-panel.ts` → `src/ui/battle/battle-status-panel.ts`
- Move: `src/ui/battle-status-panel.test.ts` → `src/ui/battle/battle-status-panel.test.ts`

**Steps:**
1. Preserve implementation and test contents exactly except for the two test import paths.
2. Change the action panel test import to `./battle-action-panel`.
3. Change the status panel test import to `./battle-status-panel`.
4. Confirm there are no other imports, fixtures, mocks, snapshots, config references, or scripts pointing to the old paths.

**Acceptance:** Existing panel behavior and focused tests are unchanged.

### Task 3: Add the public UI entry point and update composition

**Files:**
- Create: `src/ui/battle/index.ts`
- Modify: `src/main.ts`

**Steps:**
1. Re-export `BattleActionPanel`, `BattleActionPanelActions`, and `BattleActionPanelVisibility`.
2. Re-export `renderBattleStatusPanel`, `BattleStatusPanelPresentation`, and `BattleStatusPanelElements`.
3. Replace the two direct imports in `src/main.ts` with one import from `./ui/battle`; preserve all usage.
4. Run the new architecture assertion and focused panel tests.

**Acceptance:** Both public APIs resolve through one stable entry point and no consumer imports feature internals.

### Task 4: Verify and review

**Steps:**
1. Search the complete repository for both old module paths and direct imports; only historical documentation may mention old paths.
2. Run focused panel tests, architecture tests, typecheck, full unit suite, and production build.
3. Run the relevant Chromium and WebKit E2E suites through CI.
4. Inspect the full diff for accidental behavior, markup, CSS, or state-ownership changes.
5. Perform Superpowers self-review, validate each finding against the code and tests, and resolve all valid Critical/Important findings.
6. Open a PR linked with `Closes #201`; merge only after exact-head CI is fully green and the PR is mergeable.

**Acceptance:** No stale imports, all required checks pass, and no valid unresolved Critical/Important findings remain.
