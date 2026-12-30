# Battle Action Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract the four battle action buttons into a reusable UI class while preserving their existing IDs, labels, visibility behavior, and callbacks.

**Architecture:** `BattleActionPanel` owns lookup and validation of the four button elements, click listener registration, visibility presentation, and listener cleanup. `main.ts` remains the composition owner and continues to make all battle-state and action-availability decisions, passing callbacks and visibility booleans into the panel.

**Tech Stack:** TypeScript, Vitest, existing DOM APIs, Vite, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-29-battle-action-panel-design.md`

## Global Constraints

- Preserve IDs `battle-action`, `seria-skill`, `gran-skill`, and `combo-skill`.
- Preserve existing button labels, CSS, visual layout, battle rules, and action availability decisions.
- Keep game state and battle decisions in `main.ts`; the panel receives callbacks and explicit booleans only.
- Add no dependencies, generic event bus, or unrelated refactoring.
- `dispose()` must be safe to call more than once and remove all listeners registered by the panel.

## Review Focus

- Missing required button: constructor throws a clear error naming the missing ID.
- Wrong element type at a required ID: constructor throws a clear error naming the ID.
- Visibility transitions in both directions: each button's `hidden` state follows its own supplied boolean without affecting other buttons.
- Repeated disposal: listeners are removed once and subsequent disposal has no effect.
- Callback routing: each button invokes only its corresponding injected callback once per click.

---

### Task 1: Implement and test the reusable BattleActionPanel

**Files:**
- Create: `src/ui/battle-action-panel.ts`
- Create: `src/ui/battle-action-panel.test.ts`

**Interfaces:**
- `BattleActionPanelActions`: `{ leon: () => void; seria: () => void; gran: () => void; combo: () => void }`
- `BattleActionVisibility`: `{ leon: boolean; seria: boolean; gran: boolean; combo: boolean }`
- `BattleActionPanel(actions: BattleActionPanelActions, root?: Pick<Document, 'getElementById'>)`
- `setVisibility(visibility: BattleActionVisibility): void`
- `dispose(): void`

- [ ] **Step 1: Write failing tests** in `src/ui/battle-action-panel.test.ts` for:
  - Each of the four buttons invokes only its corresponding callback on click.
  - `setVisibility` independently updates each button's `hidden` property for mixed true/false values and subsequent transitions.
  - A missing required element throws an error containing its ID.
  - A non-button element at a required ID throws an error containing its ID.
  - Calling `dispose()` twice is safe and clicks after disposal invoke no callbacks.

- [ ] **Step 2: Run the focused tests and verify they fail** because the module/API does not yet exist.
  Run: `npm test -- --run src/ui/battle-action-panel.test.ts`
  Expected: FAIL due to missing module/export.

- [ ] **Step 3: Implement `BattleActionPanel`** in `src/ui/battle-action-panel.ts`.
  Use the existing UI module pattern: capture and validate all four `HTMLButtonElement` instances in the constructor, bind stable listener functions, assign each button's `hidden` property from `setVisibility`, and remove the exact listeners in an idempotent `dispose()`. Default the optional root to `document`; do not rewrite button text.

- [ ] **Step 4: Run focused tests and verify they pass.**
  Run: `npm test -- --run src/ui/battle-action-panel.test.ts`
  Expected: all new tests PASS.

- [ ] **Step 5: Run adjacent UI tests.**
  Run: `npm test -- --run src/ui/game-controls.test.ts src/ui/hud-panel.test.ts`
  Expected: PASS with no regressions.

### Task 2: Integrate the panel into main.ts

**Files:**
- Modify: `src/main.ts`
- Test: `src/ui/battle-action-panel.test.ts` (extend only if integration-relevant panel behavior is missing)

**Interfaces:**
- Consume the `BattleActionPanel`, `BattleActionPanelActions`, and `BattleActionVisibility` API from Task 1.
- Preserve the existing `performPartyAction('leon' | 'seria' | 'gran' | 'combo')` routing and current visibility decisions.

- [ ] **Step 1: Inspect all current battle-action DOM lookups, click registrations, and visibility writes** in `src/main.ts`; record each state transition and map it to the appropriate visibility field before editing.

- [ ] **Step 2: Wire the panel** after `performPartyAction` is available, injecting the four callbacks and replacing direct listener registration and visibility writes with panel calls. Keep the conditions and battle-state reads in `main.ts`; do not change labels or game logic.

- [ ] **Step 3: Verify no old direct wiring remains** for the four action IDs by searching `src/main.ts` for those IDs and their former event/hidden assignments. Confirm the remaining references are only necessary composition/visibility inputs.

- [ ] **Step 4: Run focused and full verification.**
  Run: `npm test`
  Expected: all Vitest tests PASS.
  Run: `npm run typecheck`
  Expected: TypeScript build completes without errors.
  Run: `npm run build`
  Expected: production build succeeds.
  Run: `npm run test:e2e -- --project=chromium` and the relevant WebKit project command supported by the repository's Playwright config.
  Expected: relevant gameplay/battle UI E2E tests PASS.

- [ ] **Step 5: Review the complete diff** for scope, preserved IDs/labels, no battle-logic movement, listener cleanup, and regressions. Resolve all valid findings and rerun affected tests before committing.

### Task 3: Final branch validation and handoff

**Files:**
- Review all files changed in Tasks 1–2; no additional source changes unless required by review.

- [ ] **Step 1: Run the complete project validation** using the repository's documented pre-commit validation command where feasible: `npm run validate:precommit`.
  Expected: all included checks PASS; record any environment-specific limitation with exact output.

- [ ] **Step 2: Run an independent code review** of the complete branch diff. Validate each finding against the design and tests; fix valid issues, then rerun affected tests and review until zero valid unresolved findings remain.

- [ ] **Step 3: Commit the completed changes** together after review is clean. Keep the existing design/spec commit intact and use a focused implementation commit message.

- [ ] **Step 4: Push the branch, open a PR linked to Issue #191** with `Closes #191`, then verify CI on the exact PR head SHA. Merge only after all required CI checks pass and review has zero valid unresolved findings.
