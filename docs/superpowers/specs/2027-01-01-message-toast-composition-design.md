# Message Toast Composition Design

## Intent
Make the existing message toast's DOM dependency explicit in the app composition root without moving toast presentation behavior or timer ownership.

## Goals
- Resolve the existing `#message` element once in `create-game-ui.ts`.
- Expose the element through a nullable typed `GameUiComposition` field.
- Pass that exact element reference to the existing `MessageToast` constructor when present.
- Preserve the existing lifecycle registration and toast behavior.

## Non-goals
- Do not move message selection or message timing decisions out of `main.ts`.
- Do not change the toast's visible class, 4,200ms timeout, timer restart behavior, or disposal.
- Do not move MessageToast into the composition module.
- Do not add a new abstraction around the existing `MessageToastElement` interface.

## Approaches
1. **Let MessageToast query the DOM:** rejected because it hides its dependency and makes isolated use less clear.
2. **Resolve a nullable element in app composition and inject it into MessageToast when present:** selected. This follows the established composition boundary and safely handles missing markup.
3. **Move MessageToast behavior into the composition module:** rejected because composition should wire dependencies, not own presentation behavior or timers.

## Design
- Add a `messageToastElement: MessageToastElement | null` field to `GameUiComposition`.
- Resolve `#message` once in `createGameUiComposition`; do not erase nullability with a type assertion.
- In `main.ts`, create/register `MessageToast` only when the element exists; keep the resulting toast reference nullable and use optional invocation when showing messages.
- Keep `worldLifecycle` ownership and disposal behavior unchanged when a toast exists.
- Extend composition tests to assert the selector is queried once and the exact element (or `null`) is returned.
- In `main.ts`, construct/register the toast only when the composed element exists and use optional invocation for message display.
- Do not add a factory or test-only abstraction solely for this one null guard; the composition test pins the null contract and the direct guard is verified in the complete diff review and CI.

## Missing-element contract
- `#message` is optional at the composition boundary.
- If it is absent, no toast instance is created, no timer is scheduled, and message display is a no-op.
- If present, the existing `MessageToast` implementation and its 4,200ms timeout, visible class, restart behavior, and disposal remain unchanged.

## Constraints
- This slice is queued behind Issues #262–#265 because those slices modify shared `main.ts` and `create-game-ui.ts`.
- Follow Superpowers TDD: write tests first, verify RED in GitHub Actions, then implement.
- Search all tests, fixtures, mocks, snapshots, exports, and E2E references.
- Verify exact-head CI. Do not claim local test execution or physical iPhone Safari verification.
