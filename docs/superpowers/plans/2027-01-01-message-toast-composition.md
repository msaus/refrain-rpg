# Message Toast Composition Implementation Plan

> **For agentic workers:** Execute task-by-task using Superpowers TDD. No production code before a failing test is observed.

**Goal:** Remove the inline `#message` lookup from `main.ts` by resolving and injecting the nullable toast element through app composition.

**Architecture:** `create-game-ui.ts` resolves `#message` once and returns `MessageToastElement | null`. `main.ts` constructs the existing `MessageToast` only when present. The toast continues to own presentation/timer behavior; runtime continues to decide when to show messages.

**Spec:** `docs/superpowers/specs/2027-01-01-message-toast-composition-design.md`

## Global constraints
- Preserve the `#message` selector, 4,200ms timeout, visible class, and lifecycle disposal.
- Keep MessageToast presentation behavior in `src/ui/message-toast.ts`.
- Keep message decisions in `main.ts`.
- Missing `#message` is a safe no-op; do not construct a toast with a null element.
- Do not add an abstraction or change the constructor behavior.
- Implement only after Issues #262–#265 are integrated into current main.
- No local test or physical iPhone Safari claims without evidence.

## Review focus
- Composition resolves `#message` exactly once.
- The exact composed element is passed to the existing MessageToast constructor when present.
- Missing `#message` creates no toast and message display is a no-op.
- Existing timeout/restart/disposal tests remain unchanged and pass.
- No stale direct `$('message')` lookup remains in `main.ts`.

---

### Task 1: Composition contract tests (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`
- [ ] Add a fixture entry for `message`.
- [ ] Assert the `message` selector is requested exactly once.
- [ ] Assert composition returns the exact fixture element and returns `null` when absent.
- [ ] Verify RED in GitHub Actions.

### Task 2: Missing-element integration test (RED)
**Files:** `src/app/composition/create-game-ui.test.ts`, relevant runtime test seam
- [ ] Test that absent message markup does not construct or invoke a toast.
- [ ] Verify RED in GitHub Actions.

### Task 3: Minimal implementation (GREEN)
**Files:**
- `src/app/composition/create-game-ui.ts`
- `src/app/composition/create-game-ui.test.ts`
- `src/main.ts`

- [ ] Add the nullable typed composition field and resolve `#message`.
- [ ] Construct/register MessageToast only when the element is present.
- [ ] Make message display a no-op when no toast exists.
- [ ] Preserve lifecycle registration and all toast behavior.
- [ ] Verify full CI.

### Task 4: Audit and review
- [ ] Search all `#message` references and inspect tests, fixtures, mocks, snapshots, exports, and E2E selectors.
- [ ] Review the complete diff; classify Critical / Important / Minor.
- [ ] Fix Critical and Important findings using TDD.
- [ ] Resolve every review thread.
- [ ] Merge only with exact-head CI green and mergeable PR.
