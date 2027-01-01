# Battle Action Panel Composition Implementation Plan

> Follow Superpowers TDD: tests first, confirm RED in GitHub Actions, then implement the smallest change. Do not weaken tests or claim local execution without evidence.

**Goal:** Move the four battle-action button lookups from `BattleActionPanel` into the app composition root without changing presentation or combat behavior.

**Architecture:** `createGameUiComposition` owns required DOM resolution and validation. `BattleActionPanel` owns click binding, visibility, and listener disposal. `main.ts` owns combat callbacks and rules.

**Spec:** `docs/superpowers/specs/2027-01-01-battle-action-panel-composition-design.md`

## Constraints

- Preserve `#battle-action`, `#seria-skill`, `#gran-skill`, and `#combo-skill`.
- Preserve callback mapping, visibility behavior, required-button validation, error specificity, and idempotent disposal.
- Do not change combat logic, action availability, text, markup, CSS, or encounter flow.
- Do not introduce generic DOM/event abstractions.
- Do not edit shared `create-game-ui.ts` or `main.ts` until PR #279 has merged and main is rechecked.

## Task 1 — Composition contract tests (RED)

Files:
- `src/app/composition/create-game-ui.test.ts`

- [x] Add all four battle action IDs to the composition fixture.
- [x] Assert each selector is looked up exactly once and the returned references are identical to the fixture buttons.
- [x] Assert missing and non-button elements fail with the corresponding selector in the error.
- [x] Confirm RED in GitHub Actions run `53113907717` on test-only head `3bef4edb`: typecheck failed because `battleActionPanelElements` was absent and `BattleActionPanel` still required `Document`; the composition and panel tests also failed as expected.

## Task 2 — Injected panel contract tests (RED)

Files:
- `src/ui/battle/battle-action-panel.test.ts`

- [x] Change the fixture to construct the panel with injected button references, not a fake Document.
- [x] Preserve tests for all four callback routes and independent visibility transitions.
- [x] Preserve double-dispose safety and no-callback-after-dispose assertions.
- [x] Remove the need for stubbing global `HTMLButtonElement` in panel tests once element validation moves to composition.
- [x] Confirm RED in GitHub Actions run `53113907717` on test-only head `3bef4edb`.

## Task 3 — Minimal implementation (GREEN)

Files:
- `src/app/composition/create-game-ui.ts`
- `src/ui/battle/battle-action-panel.ts`
- `src/main.ts`
- focused tests above

- [x] Add a readonly `BattleActionPanelElements` contract with four required buttons.
- [x] Resolve and validate each button once in `createGameUiComposition`, preserving selector-specific errors.
- [x] Change `BattleActionPanel` constructor to accept the injected element contract; remove its internal Document lookup and ID list.
- [x] Pass `battleActionPanelElements` from `main.ts` to the panel constructor; keep callbacks and lifecycle registration unchanged.
- [x] Route the composition type through the public `src/ui/battle` barrel. Run `53114121248` on head `8cd1b0c` exposed an architecture test failure for a deep import; `src/ui/battle/index.ts` now exports `BattleActionPanelElements`, and composition imports it from the public barrel.
- [ ] Confirm focused tests and full CI are green.

## Task 4 — Audit and review

- [ ] Search all four selectors, all `BattleActionPanel` constructor call sites, tests, fixtures, mocks, snapshots, and E2E references.
- [ ] Confirm `BattleActionPanel` has no global or injected Document lookup.
- [ ] Inspect the complete diff and classify Critical / Important / Minor with file, line, evidence, impact, and fix.
- [ ] Fix valid Critical/Important findings with TDD; do not defer unresolved findings.
- [ ] Resolve every review thread.
- [ ] Merge only after exact-head required CI is green, the PR is mergeable, all review threads are resolved, and the head SHA is unchanged.

## Verification

Typecheck, unit tests, production build, Chromium Desktop and WebKit Mobile E2E, character visual-review jobs, and exact-head GitHub Actions. No local test or physical iPhone Safari verification claims without evidence.
