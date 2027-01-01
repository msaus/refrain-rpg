# Save/Load Controls UI Feature Boundary Design

Date: 2027-01-01
Issue: #306
Parent: #125

## Intent

Place the existing Save/Load button event-binding behavior behind a cohesive UI feature folder and public entry point. This is a structural boundary change only; it must not move persistence or game-state ownership into UI.

## Current state

- `src/ui/save-load-controls.ts` defines the Save/Load element/action/result interfaces and binds click listeners.
- `src/ui/save-load-controls.test.ts` verifies callback routing, missing-button tolerance, listener removal, and idempotent disposal.
- `src/main.ts` imports `bindSaveLoadControls` from `./ui/save-load-controls`.
- The implementation owns only DOM event wiring. Save serialization, storage, and state remain in application/persistence modules.

## Selected design

- Move implementation to `src/ui/save-load-controls/save-load-controls.ts`.
- Move focused tests to `src/ui/save-load-controls/save-load-controls.test.ts`.
- Add `src/ui/save-load-controls/index.ts` exporting:
  - `bindSaveLoadControls`
  - types `SaveLoadControlElements`, `SaveLoadControlActions`, and `BoundSaveLoadControls`
- Keep the existing `main.ts` directory import specifier unchanged if it already resolves to the new entry point after the old file is removed; otherwise update only the import path.
- Register the feature entry point in the architecture boundary test and assert consumers resolve to `index.ts`, not implementation files.

## Ownership and behavior constraints

Preserve:
- optional Save and Load buttons independently;
- exactly one callback dispatch for the corresponding click;
- listener removal on dispose;
- idempotent repeated disposal;
- no-op behavior when both buttons are absent.

Keep persistence, save format, storage, game state, and user-facing flow outside this UI feature. Do not add abstractions, dependencies, or new runtime behavior.

## Alternatives considered

1. Group the existing module/test and add a narrow public entry point — selected for consistency with other UI features and minimal behavior risk.
2. Split save and load into separate modules — rejected because the two bindings are a cohesive, tiny UI input surface with shared disposal behavior.
3. Move persistence/session logic into the UI feature — rejected because it would invert ownership and mix application workflow with DOM binding.

## Verification

Use TDD: add the architecture boundary assertion first and confirm the expected RED; then move the module/test and add the barrel. Verify focused tests, architecture tests, typecheck, unit suite, production build, relevant Chromium/WebKit E2E, and exact-head CI. Confirm the focused test retains its original Git blob SHA; inspect implementation diff to allow only the relative import adjustment required by folder depth. Self-review Critical / Important / Minor and resolve valid review threads. Merge only with green exact-head CI, deployed Cloudflare Preview, mergeable PR, and no unresolved review threads.

No local test execution or physical iPhone Safari verification is claimed unless supported by actual evidence.
