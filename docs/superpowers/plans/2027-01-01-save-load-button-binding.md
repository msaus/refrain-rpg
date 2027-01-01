# Save and Load Button Binding Implementation Plan

> **For agentic workers:** Execute task-by-task with Superpowers. No production code before a test is observed failing.

**Goal:** Extract explicit save/load button lookup and click-listener binding from `main.ts` without changing persistence behavior.

**Architecture:** The app composition root resolves `#save` and `#load`. A focused UI binding receives the resolved buttons and injected callbacks. `main.ts` retains persistence and state orchestration.

**Spec:** `docs/superpowers/specs/2027-01-01-save-load-button-binding-design.md`

## Global constraints
- Keep save/load serialization, storage, error handling, feedback, state restoration, and autosave in `main.ts`.
- Preserve current save/load selectors and button behavior.
- Return idempotent listener cleanup and register it with `worldLifecycle`.
- No generic event framework or save-format changes.
- Rebase on current main after Issue #262 merges.

## Review focus
- Save click invokes the existing save callback exactly once with feedback enabled.
- Load click invokes the existing load callback exactly once.
- Disposal removes both listeners and is idempotent.
- Composition resolves both buttons once and returns exact references.
- Autosave listeners remain untouched.
- No stale direct save/load DOM lookup or click binding remains in `main.ts`.

---

### Task 1: Composition contract tests (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [ ] Assert `#save` and `#load` are resolved once.
- [ ] Assert composition returns exact element references.
- [ ] Verify RED in GitHub Actions.

### Task 2: Binding behavior tests (RED)
**Files:** `src/ui/save-load-controls.test.ts`
- [ ] Test save and load callback dispatch separately.
- [ ] Test repeated disposal and that listeners no longer fire.
- [ ] Verify RED in GitHub Actions.

### Task 3: Minimal implementation (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/ui/save-load-controls.ts`
- `src/ui/index.ts` only if required by existing public export conventions
- `src/main.ts`

- [ ] Extend composition with the two button elements.
- [ ] Implement typed listener binding and idempotent disposer.
- [ ] Wire the existing save/load actions through the binding.
- [ ] Register cleanup with `worldLifecycle`.
- [ ] Verify the relevant tests and full CI.

### Task 4: Audit and review
- [ ] Search selectors and all related tests, fixtures, mocks, snapshots, exports, and E2E references.
- [ ] Inspect the complete diff; classify Critical / Important / Minor.
- [ ] Fix Critical and Important findings with TDD.
- [ ] Resolve every review thread.
- [ ] Merge only with exact-head required CI green, mergeable PR, resolved threads, and unchanged head SHA.
