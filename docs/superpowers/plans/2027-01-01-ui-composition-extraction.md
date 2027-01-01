# UI Composition Extraction Implementation Plan

> **For agentic workers:** Use the repository's required Superpowers TDD workflow. Each task is independently testable and uses checkbox steps.

**Goal:** Move narrative and battle-status DOM composition from `src/main.ts` into a small application composition factory without changing behavior.

**Architecture:** `src/app/composition/create-game-ui.ts` resolves the existing DOM elements and delegates to the current `src/ui/narrative` and `src/ui/battle` APIs. `main.ts` consumes the returned references and retains all game workflows.

**Tech Stack:** TypeScript, Vitest, existing DOM interfaces; no new dependencies.

**Spec:** `docs/superpowers/specs/2027-01-01-ui-composition-extraction-design.md`

## Global Constraints

- Preserve all 13 existing DOM IDs listed in the design.
- Do not change gameplay, UI presentation, text, styling, input behavior, debug hooks, E2E selectors, or resource lifecycle.
- Keep UI modules independent of app composition and global DOM lookup.
- No generic DI framework, new dependency, or Tailwind work.
- TDD: add tests first, observe expected RED, then implement the minimum code.
- Verify exact pushed head through GitHub Actions; do not claim local execution.

## Review Focus

- A missing or null DOM element must retain current lookup behavior rather than introduce a new startup exception.
- All existing DOM IDs must map to the correct narrative/battle element fields.
- The returned narrative composition must preserve both opening and dialogue render paths.
- The battle status element object must be the same stable reference used by both update and finish flows.
- The new app module must not create a reverse dependency from UI to app.

---

### Task 1: Add the application UI composition contract

**Files:**
- Create: `src/app/composition/create-game-ui.test.ts`
- Create: `src/app/composition/create-game-ui.ts`
- Modify: none until the test-first commit has demonstrated RED.

**Interfaces:**
- Produces `createGameUiComposition(root?: Pick<Document, 'getElementById'>)`.
- Returns `narrativeScreens` using the existing `NarrativeScreenComposition` API and `battleStatusPanelElements` using the existing `BattleStatusPanelElements` contract.

- [ ] **Step 1: Write failing tests** for the exact requested ID-to-field mapping and for forwarding opening/dialogue rendering through the returned narrative composition.
- [ ] **Step 2: Verify RED** with the repository CI workflow on the test-only commit. The expected failure is the missing `create-game-ui` module/export, not an unrelated test setup error.
- [ ] **Step 3: Implement the minimum factory** in `src/app/composition/create-game-ui.ts`; reuse existing UI composition/rendering APIs and preserve the current lookup semantics.
- [ ] **Step 4: Verify GREEN** with the targeted composition tests, then full unit suite, typecheck, asset validation, and production build through CI.
- [ ] **Step 5: Commit** the factory and its tests as one cohesive implementation commit.

### Task 2: Integrate the composition into main.ts

**Files:**
- Modify: `src/main.ts`
- Test: existing `src/app/composition/create-game-ui.test.ts` and existing narrative/battle tests.

**Interfaces:**
- Consumes `createGameUiComposition` from Task 1.
- Keeps the returned `narrativeScreens` and `battleStatusPanelElements` stable for all current call sites.

- [ ] **Step 1: Add an integration contract test** only if the extracted wiring requires a new observable behavior; otherwise preserve the Task 1 contract tests and use the full existing suite.
- [ ] **Step 2: Verify RED** for any new integration assertion before changing production integration code.
- [ ] **Step 3: Replace only the current top-level narrative and battle-status element construction** in `main.ts` with the factory result.
- [ ] **Step 4: Verify GREEN** with full typecheck, unit suite, asset validators, production build, Chromium/WebKit E2E, and visual-review jobs on the exact PR head.
- [ ] **Step 5: Self-review** import direction, unchanged DOM IDs, stable object references, and absence of unrelated changes.
- [ ] **Step 6: Commit and open PR** with `Closes #256` and `Refs #125`; merge only after exact-head CI succeeds, the PR is mergeable, and all review threads are resolved.

## Delivery

- Keep this slice on `refactor/app-ui-composition`, based on the current `main` SHA at branch creation.
- Record RED/GREEN evidence and the exact successful CI run in the PR description and Issue #256.
- Do not claim physical iPhone Safari verification; CI WebKit mobile is not a real-device test.
