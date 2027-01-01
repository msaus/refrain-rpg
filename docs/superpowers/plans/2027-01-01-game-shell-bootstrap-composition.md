# Game Shell Bootstrap Composition Implementation Plan

> **For agentic workers:** Execute task-by-task using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove direct `#boot` and `#app` DOM lookup from `main.ts` while preserving renderer startup behavior.

**Architecture:** Add a focused bootstrap resolver for the two required shell elements. The existing `createGameRenderer` continues to receive injected `boot` and `app` references and remains unchanged.

**Tech Stack:** Existing TypeScript, Vitest, and GitHub Actions workflow.

**Spec:** `docs/superpowers/specs/2027-01-01-game-shell-bootstrap-composition-design.md`

## Global constraints
- Preserve renderer creation/configuration, sizing, insertion order, and WebGL fallback text.
- Required shell elements fail fast with selector-specific errors.
- Keep `createGameRenderer` injected and independent of document lookup.
- Do not add a generic DOM lookup framework.
- Implement only after the current shared `main.ts` slices are integrated.

## Review focus
- Each required ID is resolved once.
- Missing `#boot` and `#app` each produce an error naming the missing selector.
- The exact returned elements are passed to `createGameRenderer`.
- Renderer configuration and insertion ordering remain unchanged.
- No direct `#boot` or `#app` lookup remains in `main.ts`.

---

### Task 1: Bootstrap composition tests (RED)
**Files:** `src/app/bootstrap/create-game-shell-composition.test.ts`
- [ ] Assert both elements are resolved exactly once and exact references are returned.
- [ ] Assert missing `#boot` and missing `#app` fail with selector-specific errors.
- [ ] Verify RED in GitHub Actions.

### Task 2: Minimal resolver and runtime wiring (GREEN)
**Files:**
- Create `src/app/bootstrap/create-game-shell-composition.ts`
- Create `src/app/bootstrap/create-game-shell-composition.test.ts`
- Modify `src/main.ts`

- [ ] Add the typed resolver and required-element helper.
- [ ] Replace only the two local lookups with the composed references.
- [ ] Preserve all `createGameRenderer` options and operation order.
- [ ] Verify relevant tests and full CI.

### Task 3: Audit and review
- [ ] Search for stale shell selectors and inspect bootstrap tests/fixtures/mocks.
- [ ] Review the complete diff and classify Critical / Important / Minor.
- [ ] Fix Critical and Important findings using TDD and resolve all review threads.
- [ ] Merge only with exact-head required CI green, mergeable PR, resolved threads, and unchanged head SHA.
