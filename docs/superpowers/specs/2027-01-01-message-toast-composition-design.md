# Message Toast Composition Design

## Intent
Make the existing message toast's DOM dependency explicit in the app composition root without moving toast presentation behavior or timer ownership.

## Goals
- Resolve the existing `#message` element once in `create-game-ui.ts`.
- Expose the element through a typed `GameUiComposition` field.
- Pass that exact element reference to the existing `MessageToast` constructor.
- Preserve the existing lifecycle registration and toast behavior.

## Non-goals
- Do not move message selection or message timing decisions out of `main.ts`.
- Do not change the toast's visible class, 4,200ms timeout, timer restart behavior, or disposal.
- Do not move MessageToast into the composition module.
- Do not add a new abstraction around the existing `MessageToastElement` interface.

## Approaches
1. **Let MessageToast query the DOM:** rejected because it hides its dependency and makes isolated use less clear.
2. **Resolve the element in app composition and inject it into MessageToast:** selected. This follows the established composition boundary and reuses the existing constructor contract.
3. **Move MessageToast behavior into the composition module:** rejected because composition should wire dependencies, not own presentation behavior or timers.

## Design
- Add a `messageToastElement` field to `GameUiComposition`, typed compatibly with `MessageToastElement`.
- Resolve `#message` once in `createGameUiComposition`.
- Construct `MessageToast` in `main.ts` with the composition-provided element.
- Keep `worldLifecycle.register(new MessageToast(...))` ownership and cleanup behavior unchanged.
- Extend composition tests to assert the selector is queried once and the exact element is returned.

## Constraints
- This slice is queued behind Issues #262–#265 because those slices modify shared `main.ts` and `create-game-ui.ts`.
- Follow Superpowers TDD: write tests first, verify RED in GitHub Actions, then implement.
- Search all tests, fixtures, mocks, snapshots, exports, and E2E references.
- Verify exact-head CI. Do not claim local test execution or physical iPhone Safari verification.
