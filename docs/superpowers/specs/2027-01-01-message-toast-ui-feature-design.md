# MessageToast UI Feature Boundary Design

Date: 2027-01-01
Issue: #308
Parent: #125

## Intent

Place the existing reusable MessageToast presentation component behind a cohesive UI feature folder and public entry point. This is a structural boundary change only; timer semantics, DOM mutations, message content, and lifecycle ownership must remain unchanged.

## Current state

- `src/ui/message-toast.ts` defines `MessageToastElement` and `MessageToast`.
- The component owns the visible class, textContent update, one restartable 4,200 ms timeout, and timeout cleanup during idempotent disposal.
- `src/ui/message-toast.test.ts` covers visible state, auto-hide timing, timeout restart, disposal, idempotence, and ignoring calls after disposal.
- `src/main.ts` imports `MessageToast` from `./ui/message-toast`, registers the instance with `worldLifecycle`, and calls `show(message)`.
- `src/app/composition/create-game-ui.ts` imports the `MessageToastElement` type from `../../ui/message-toast` for its optional DOM composition contract.
- These are the two external feature consumers. Both must resolve through the public entry point; neither may reference the implementation module directly.
- Message selection, game/story/battle state, DOM composition, and lifecycle registration remain application-owned.

## Selected design

- Move implementation to `src/ui/message-toast/message-toast.ts`.
- Move focused tests to `src/ui/message-toast/message-toast.test.ts`.
- Add `src/ui/message-toast/index.ts` exporting:
  - `MessageToast`
  - type `MessageToastElement`
- Keep both consumer specifiers unchanged if deleting the legacy root file makes them resolve to the new `index.ts`.
- Register the feature in `src/architecture/dependency-boundaries.test.ts`.
- Assert that `main.ts` (`./ui/message-toast`) and `create-game-ui.ts` (`../../ui/message-toast`) both resolve to `index.ts`, and that neither consumer imports the implementation path.
- Do not create a second timer service, toast manager, or composition abstraction.

## Ownership and behavior constraints

Preserve all existing behavior:
- `show(message)` updates `textContent` and adds the `visible` class.
- Every show clears the previous timeout and starts a fresh 4,200 ms timeout.
- Timeout expiry removes `visible` and clears the stored timer handle.
- `dispose()` clears any pending timer and immediately removes `visible`.
- Disposal is idempotent.
- Calls to `show` after disposal are ignored.
- `worldLifecycle.register(messageToast)` remains the owner of disposal; do not change lifecycle ordering.

Keep message selection, markup/CSS, DOM lookup, game state, scene lifecycle infrastructure, and story/battle/game flow outside this UI feature. Do not add dependencies or abstractions.

## Alternatives considered

1. Group the existing component and focused tests under `src/ui/message-toast/` and add a narrow public entry point — selected for consistency with other UI features and minimal runtime risk.
2. Move timer management to a general timer/lifecycle service — rejected because the current timer is private to the toast and its existing disposal contract is sufficient.
3. Move the message selection/show call or DOM root lookup into the UI feature — rejected because message choice, composition, and lifecycle ownership belong to the application layer.

## Verification

Use TDD: add feature-entry assertions for both external consumers first and verify the expected RED in GitHub Actions. Then move implementation/tests and add the barrel. Confirm the existing focused tests, architecture tests, typecheck, full unit suite, production build, relevant Chromium/WebKit E2E, and exact-head CI. Preserve the implementation and test Git blob SHAs if no path-only content adjustment is required. Self-review Critical / Important / Minor and resolve valid review threads. Merge only with green exact-head CI, Cloudflare Preview deployed for the final head, mergeable PR, and no unresolved review threads.

No local execution or physical iPhone Safari verification is claimed without evidence.
