# Save and Load Button Binding Design

## Intent
Continue Phase 5 UI/composition separation by moving only the explicit save/load button DOM lookup and click-listener registration out of `src/main.ts`. Preserve persistence semantics and application ownership.

## Goals
- Resolve the existing `#save` and `#load` buttons at the app composition boundary.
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
2. **Resolve buttons in composition and inject callbacks into a focused binding:** selected. It follows the existing composition boundary and keeps persistence rules in the runtime.
3. **Keep DOM lookup inside the binding module:** rejected because it duplicates the composition root's DOM ownership and makes the binding harder to test independently.

## Design
- Extend `GameUiComposition` with typed save and load button references resolved by `createGameUiComposition`.
- Add a focused `src/ui/save-load-controls.ts` binding module accepting the two buttons and injected `save` / `load` callbacks.
- The binding registers only click listeners and returns an idempotent disposer.
- `main.ts` retains `saveGame`, localStorage access, feedback, deserialization, state restoration, dialogue clearing, and HUD updates; it passes the existing actions to the binding.
- Autosave lifecycle listeners remain in `main.ts`.

## Constraints
- This issue is queued behind Issue #262 and must be rebased onto the latest main after #262 is integrated.
- Follow Superpowers TDD: write tests first, verify RED, then implement minimal code.
- Inspect all tests, fixtures, mocks, snapshots, exports, and E2E selectors.
- Verify exact-head GitHub Actions; do not claim local test execution or physical iPhone Safari verification.
