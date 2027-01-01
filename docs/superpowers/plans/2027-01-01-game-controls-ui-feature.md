# Game Controls UI Feature Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the existing game-controls module and its focused tests into a cohesive UI feature folder with one public entry point, without changing runtime behavior.

**Architecture:** Keep the current implementation in one module and preserve its state/event-binding responsibilities. Add `src/ui/game-controls/index.ts` as the public API, then route the application and composition consumers through it. Enforce the boundary in the architecture dependency test.

**Tech Stack:** TypeScript, Vitest, existing architecture dependency-boundary test helpers, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-game-controls-ui-feature-design.md`

## Global Constraints

- Preserve all game-control runtime behavior and existing test assertions.
- Do not add dependencies, controllers, adapters, or generic input abstractions.
- Keep application orchestration in `src/main.ts`; keep DOM lookup in app composition.
- Do not claim local test execution unless actually run; use exact-head GitHub Actions evidence.
- Link all work to Issue #305 and keep implementation on the current-main-based feature branch.

## Review Focus

- Consumers accidentally keep importing the old root file or an implementation deep path: architecture test must assert the public entry point for both consumers.
- A barrel omits an existing exported type used in public signatures: export all current public types alongside `bindGameControls` and `GameControlsState`.
- The test file's relative import changes incorrectly during move: retain its local `./game-controls` import after moving beside implementation.
- The move changes implementation/test contents unintentionally: verify the focused test retains its original Git blob SHA and inspect the implementation diff; only its relative `game/state` import should change from `../game/state` to `../../game/state`.
- Existing feature deep-import detection misses the new folder: register the new folder in `featureEntrypoints` and assert no deep imports.

---

### Task 1: Specify the public game-controls feature boundary (TDD RED)

**Files:**
- Modify: `src/architecture/dependency-boundaries.test.ts`
- Existing implementation remains: `src/ui/game-controls.ts`
- Existing focused test remains: `src/ui/game-controls.test.ts`

**Interfaces:**
- Consumers: `src/main.ts` and `src/app/composition/create-game-ui.ts`.
- Expected entry: `src/ui/game-controls/index.ts`.

- [ ] **Step 1: Update the architecture contract first**
  - Register `src/ui/game-controls/` and its `index.ts` in `featureEntrypoints`.
  - Update the existing game-controls architecture test to assert that `main.ts` resolves `./ui/game-controls` to `src/ui/game-controls/index.ts`.
  - Assert that `create-game-ui.ts` resolves `../../ui/game-controls` to the same entry point.
  - Assert that consumers do not import `game-controls.ts` or another implementation path directly.
  - Preserve the existing checks that `main.ts` does not bind keyboard or direction-button DOM events itself.

- [ ] **Step 2: Verify the intended RED**
  - Run in CI: `npm test -- src/architecture/dependency-boundaries.test.ts`.
  - Expected: the game-controls boundary test fails because the existing directory entry point does not yet exist / old resolution still targets `src/ui/game-controls.ts`; unrelated architecture tests remain passing.
  - If failure is caused by a typo or unrelated assertion, correct the test and rerun until the failure specifically demonstrates the missing feature entry point.

### Task 2: Move implementation behind the public entry point (GREEN)

**Files:**
- Move: `src/ui/game-controls.ts` → `src/ui/game-controls/game-controls.ts`
- Move: `src/ui/game-controls.test.ts` → `src/ui/game-controls/game-controls.test.ts`
- Create: `src/ui/game-controls/index.ts`
- Verify: `src/main.ts`
- Verify: `src/app/composition/create-game-ui.ts`

**Interfaces:**
- Public runtime exports: `bindGameControls`, `GameControlsState`.
- Public types: `GameControlsActions`, `GameControlsElements`, `GameControlsEventTargets`, `BoundGameControls`.
- Internal helper: `handleGameKeyDown` remains internal; the moved focused test may continue importing it from the adjacent implementation module.

- [ ] **Step 1: Move the implementation and focused test without changing contents**
  - Keep the test's relative import as `./game-controls`.
  - Confirm the moved test retains its original Git blob SHA; inspect the implementation diff and allow only the relative import adjustment required by the new folder depth.

- [ ] **Step 2: Add the narrow public barrel**
  - Re-export `bindGameControls` and `GameControlsState`.
  - Re-export the four existing public types listed above using type-only exports.
  - Do not export `handleGameKeyDown` unless repository-wide search finds an external production consumer.

- [ ] **Step 3: Update consumers**
  - Both consumers already use the desired directory specifiers (`./ui/game-controls` and `../../ui/game-controls`). Keep those imports unchanged; after deleting the root-level file, TypeScript resolves them to the new `index.ts`.
  - Verify both imports resolve to the public entry point through the architecture contract.
  - Do not change call sites, dependency objects, event targets, or runtime behavior.

- [ ] **Step 4: Verify GREEN**
  - Run in CI: `npm test -- src/architecture/dependency-boundaries.test.ts src/ui/game-controls/game-controls.test.ts`.
  - Expected: architecture boundary and all existing game-controls tests pass.

### Task 3: Verify the complete change and prepare integration

**Files:**
- Inspect all source/test/fixture references to `ui/game-controls`.
- Update: `docs/superpowers/plans/2027-01-01-game-controls-ui-feature.md` progress checklist.

- [ ] **Step 1: Search for stale paths**
  - Search the repository for `ui/game-controls.ts`, `./game-controls`, and old consumer deep imports.
  - Confirm only the moved test imports its adjacent implementation directly and consumers use the feature entry point.

- [ ] **Step 2: Run complete verification**
  - `npm run typecheck`
  - `npm test`
  - `npm run build`
  - Full required GitHub Actions Chromium Desktop and WebKit Mobile E2E groups and visual review.
  - Confirm exact-head CI and Cloudflare Preview are successful.

- [ ] **Step 3: Review and merge gate**
  - Self-review and classify findings Critical / Important / Minor; fact-check each finding.
  - Resolve every valid review thread after its fix is verified.
  - Merge only when exact-head CI is fully green, preview is deployed, PR is mergeable, and no unresolved review threads remain.
  - Update Issue #305 and this plan with exact commit/run/preview evidence.

## Completion Criteria

- Both consumers import only from the public feature entry point.
- The architecture contract rejects consumer deep imports.
- The focused test is byte-identical after the move; the implementation differs only in its relative import to `../../game/state`.
- All existing game-controls tests and full required CI pass.
- No gameplay/input behavior or ownership changes.
