# Save and Load Button Binding Implementation Plan

> **For agentic workers:** Execute task-by-task with Superpowers. No production code before a test is observed failing.

**Goal:** Extract explicit save/load button lookup and click-listener binding from `main.ts` without changing persistence behavior.

**Architecture:** The app composition root resolves `#save` and `#load` as nullable elements. A focused UI binding receives nullable button references and injected callbacks. `main.ts` retains persistence and state orchestration.

**Spec:** `docs/superpowers/specs/2027-01-01-save-load-button-binding-design.md`

## Global constraints
- Keep save/load serialization, storage, error handling, feedback, state restoration, and autosave in `main.ts`.
- Preserve current save/load selectors and button behavior.
- Missing save/load buttons are nullable and safely skipped; never cast away nullability.
- The save callback is supplied as `() => saveGame(true)`; the binding callback itself takes no boolean argument.
- Return idempotent listener cleanup and register it with `worldLifecycle`.
- No generic event framework or save-format changes.
- Rebase on current main after Issue #262 merges.

## Review focus
- Save click invokes the existing save callback exactly once; that closure calls `saveGame(true)` to preserve feedback.
- Load click invokes the existing load workflow exactly once.
- Missing both buttons and either single missing-button case do not throw; only present controls are bound.
- Disposal removes all registered listeners and is idempotent.
- Composition resolves both buttons once and returns exact references or `null`.
- Autosave listeners remain untouched.

---

### Task 1: Composition contract tests (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [x] Assert `#save` and `#load` are resolved once.
- [x] Assert composition returns exact element references.
- [x] Assert each missing button is returned as `null`.
- [x] Verify RED in GitHub Actions (`53108947249`, job `164458398745`: TS2339 for the missing `saveLoadControls`; 4 composition tests failed as expected).

### Task 2: Binding behavior tests (RED)
**Files:** `src/ui/save-load-controls.test.ts`
- [x] Test save and load callback dispatch separately.
- [x] Test both buttons missing and each one-button-missing permutation; only the present button responds.
- [x] Test repeated disposal and that listeners no longer fire.
- [x] Verify initial RED in GitHub Actions (`53107821853`: missing `save-load-controls` module); subsequent implementation tests passed in `53108947249`.

### Task 3: Minimal implementation (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/ui/save-load-controls.ts`
- `src/ui/save-load-controls.test.ts`
- `src/ui/index.ts` only if required by existing public export conventions
- `src/main.ts`

- [x] Extend composition with nullable save/load button fields.
- [x] Implement typed nullable listener binding and idempotent disposer.
- [x] Wire save with `() => saveGame(true)`; keep the existing load workflow in `main.ts` behind the injected callback.
- [x] Register cleanup with `worldLifecycle`.
- [x] Verify the relevant tests and full CI (run `53110572642` for exact HEAD `210f7df9231fde2c1a3e45b3f4cee94e752d6840`: all 19 jobs succeeded, including typecheck, unit tests, production build, Chromium/WebKit E2E, and character gallery visual review).

### Task 4: Audit and review
- [x] Search selectors and all related tests, fixtures, mocks, snapshots, exports, and E2E references; verified the two selectors in `index.html` and the composition/binding test coverage.
- [x] Inspect the complete diff; classify Critical / Important / Minor. Self-review found no Critical or Important issues; no Minor issues requiring deferral.
- [x] Fix Critical and Important findings with TDD (none found).
- [x] Resolve every review thread (zero threads returned).
- [x] Merge only with exact-head required CI green, mergeable PR, resolved threads, and unchanged head SHA.
