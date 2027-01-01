# Save and Load Button Binding Design

## Intent
Continue Phase 5 UI/composition separation by moving only the explicit save/load button DOM lookup and click-listener registration out of `src/main.ts`. Preserve persistence semantics and application ownership.

## Goals
- Resolve the existing `#save` and `#load` buttons at the app composition boundary.
- Expose both button references as nullable DOM dependencies (`HTMLElement | null`), matching the actual `getElementById` result.
- Bind those resolved elements through a small typed UI module with injected save/load callbacks.
- Return an idempotent disposer and register it with `worldLifecycle`.
- Preserve the current button actions, callback order, feedback, and error handling.

## Non-goals
- Do not move save serialization, deserialization, storage access, or application state restoration into UI.
- Do not change autosave on `pagehide` or `visibilitychange`.
- Do not change the save format, storage key, migration behavior, or UI text.
- Do not introduce a generic event-binding framework.

## Approaches
1. **Move the full save/load workflow into a UI module:** rejected because persistence and application state are not presentation responsibilities.
2. **Resolve nullable button references in composition and inject callbacks into a focused binding:** selected. Missing buttons are tolerated; the binding skips listener registration for a missing button and disposal remains safe/idempotent.
3. **Keep DOM lookup inside the binding module:** rejected because it duplicates the composition root's DOM ownership and makes the binding harder to test independently.

## Design
- Extend `GameUiComposition` with `saveButton: HTMLElement | null` and `loadButton: HTMLElement | null`, resolved once by `createGameUiComposition`.
- Add a focused `src/ui/save-load-controls.ts` binding module accepting nullable button elements and injected `save` / `load` callbacks.
- The binding registers a click listener only when its corresponding element exists and returns an idempotent disposer.
- The save callback supplied by `main.ts` is `() => saveGame(true)`. The boolean is not part of the binding API; feedback remains enabled by the runtime closure.
- The load callback supplied by `main.ts` retains the current `readGameSave`, deserialize/restore, dialogue clearing, render, hero position, HUD update, and success/error feedback sequence.
- `main.ts` retains `saveGame`, localStorage access, persistence, state restoration, feedback, and autosave lifecycle listeners.

## Missing-element contract
- `#save` and `#load` are optional controls at the composition boundary.
- If either element is absent, its callback is not bound and no exception is thrown.
- If both are absent, binding and repeated disposal are safe no-ops.
- This matches the actual nullable return of `GameUiCompositionRoot.getElementById`; do not cast away nullability in the new fields or binding inputs.

## Constraints
- This issue is queued behind Issue #262 and must be rebased onto the latest main after #262 is integrated.
- Follow Superpowers TDD: write tests first, verify RED, then implement minimal code.
- Test both missing buttons and either single-button-missing case, as well as callback dispatch and idempotent disposal.
- Inspect all tests, fixtures, mocks, snapshots, exports, and E2E selectors.
- Verify exact-head GitHub Actions; do not claim local test execution or physical iPhone Safari verification.
