# Game Controls DOM Composition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove hidden global DOM and browser-event dependencies from the game-controls binding while preserving all current input behavior.

**Architecture:** The app composition root resolves the existing game-control elements and supplies narrow event targets. The existing UI module continues to own key routing, pointer handling, run-toggle presentation, input state, and listener cleanup.

**Tech Stack:** TypeScript, Vitest, existing GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2027-01-01-game-controls-composition-design.md`

## Global Constraints
- Preserve all existing selectors and direction values.
- Preserve key mappings, routing order, pointer capture, run-toggle presentation, and release-all semantics.
- Keep gameplay state and callback policy in `main.ts`.
- Keep listener registration and disposal in `src/ui/game-controls.ts`.
- Do not introduce a generic DOM or event framework.
- Do not claim local tests or physical iPhone Safari verification without evidence.

## Review Focus
- Missing required buttons must fail with the exact selector in the error.
- A direction button with a missing or invalid `data-dir` value must fail deterministically.
- A missing/partial direction-button collection must not silently alter required button behavior.
- Blur and visibility events must release held keys/directions and reset run-toggle presentation.
- Disposing twice must not leave listeners active or throw.

---

### Task 1: Specify the composition contract (RED)

**Files:**
- Modify: `src/app/composition/create-game-ui.ts`
- Modify: `src/app/composition/create-game-ui.test.ts`

**Interfaces:**
- Produces a typed `gameControlsElements` object containing `runButton`, `interactButton`, `dialogueNextButton`, `openingNextButton`, and ordered `directionButtons`.
- Required button resolution retains selector-specific errors; direction buttons are resolved from `[data-dir]`.

- [x] Add tests that each selector is resolved once and the exact element references are returned.
- [x] Add tests for each missing required button and confirm the selector-specific error.
- [x] Add tests for an empty direction-button collection.
- [x] Verify RED in PR #301 run `53126371229`: TypeScript passed; Vitest reported 427 passed / 8 expected failures across composition and injected-target contracts.

### Task 2: Specify injected event-target binding (RED)

**Files:**
- Modify: `src/ui/game-controls.test.ts`

**Interfaces:**
- `bindGameControls(elements, eventTargets, actions)` returns the existing `BoundGameControls` shape.
- Event targets expose only the add/remove listener methods and event names needed by the binding.

- [x] Test keyboard, blur, and visibility listeners are registered on injected targets, not ambient globals.
- [x] Test keydown/up and blur/visibility behavior remains unchanged.
- [x] Test dispose removes every registered listener and remains idempotent.
- [x] Verify RED in GitHub Actions before changing production code (run `53126371229`, exact test head `0cabdc8a545f37c7c54a3eb39eec777be3922075`).

### Task 3: Implement the minimum dependency injection

**Files:**
- Modify: `src/app/composition/create-game-ui.ts`
- Modify: `src/ui/game-controls.ts`
- Modify: `src/main.ts`
- Modify: `src/app/composition/create-game-ui.test.ts`
- Modify: `src/ui/game-controls.test.ts`

- [x] Add the typed game-controls element contract and resolve the existing selectors once.
- [x] Update `bindGameControls` to consume the supplied elements and narrow event targets; remove internal global element lookups.
- [x] Update `main.ts` to pass the composed elements and real browser event targets.
- [x] Preserve the existing returned state/release/dispose API and lifecycle registration.
- [x] Verify focused suite GREEN in run `53132160462` on exact head `a3e76e4448bba27523faa14e0b808b17b98b1c4a`; typecheck, unit tests, production build and pinned Playwright runtime image all succeeded. The added partial-listener regression test passed after RED was confirmed in run `53132034957`.

### Task 4: Audit, review, and verify

- [ ] Search all consumers and references to the five selectors and all game-controls binding call sites.
- [ ] Inspect related tests, fixtures, mocks, snapshots, types, exports, and E2E selectors.
- [ ] Verify no global `document.getElementById` or `document.querySelectorAll` remains inside the binding.
- [ ] Review the complete diff; classify findings Critical / Important / Minor and fix valid Critical/Important findings with TDD.
- [ ] Resolve every review thread.
- [ ] Merge only when exact-head required CI is green, PR is mergeable, all threads are resolved, and head SHA is unchanged.
