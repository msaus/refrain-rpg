# Game Controls UI Feature Boundary Design

Date: 2027-01-01
Issue: #305
Parent: #125

## Intent

Group the existing browser game-control state and event-binding behavior behind one cohesive UI feature entry point. The goal is to make the UI boundary explicit and consistent with the existing `character-gallery`, `battle`, `narrative`, `hud`, and `camera-zoom` feature folders, without changing gameplay input behavior.

## Current state

- `src/ui/game-controls.ts` contains `GameControlsState`, keyboard routing, injected DOM/event dependencies, pointer-direction bindings, run-toggle rendering, blur/visibility release, and listener disposal.
- `src/ui/game-controls.test.ts` contains the focused state, routing, and binding tests.
- `src/main.ts` imports `bindGameControls` and `GameControlsState` from `./ui/game-controls`.
- `src/app/composition/create-game-ui.ts` imports `GameControlsElements` from `../../ui/game-controls`.
- `src/architecture/dependency-boundaries.test.ts` currently resolves the root-level module path and asserts the UI routing boundary.

## Approaches considered

1. **Group the existing module and tests in a feature folder (selected).** Move the implementation and focused test to `src/ui/game-controls/`, add a narrow `index.ts`, and update the two consumers plus the architecture contract. This makes the feature boundary explicit with minimal churn.
2. **Split state, keyboard routing, and DOM bindings into separate modules.** This could create finer-grained responsibilities, but it expands the change and risks turning a boundary-only refactor into an unnecessary internal redesign. The existing module already has clear types and tests; no confirmed pain point requires splitting it.
3. **Keep the root-level module.** This avoids file movement but leaves game controls inconsistent with the established feature-folder/public-entrypoint pattern and makes the architecture test preserve a deep file boundary.

## Selected design

- Move `game-controls.ts` to `src/ui/game-controls/game-controls.ts`.
- Move `game-controls.test.ts` to `src/ui/game-controls/game-controls.test.ts`.
- Add `src/ui/game-controls/index.ts` re-exporting only the existing consumer-facing symbols:
  - `bindGameControls`
  - `GameControlsState`
  - `GameControlsActions`, `GameControlsElements`, `GameControlsEventTargets`, and `BoundGameControls` types
  - `handleGameKeyDown` only if a current external consumer exists; otherwise keep it internal to the feature.
- Update `src/main.ts` and `src/app/composition/create-game-ui.ts` to import from their directory entry point.
- Update `src/architecture/dependency-boundaries.test.ts` so the public feature entry point is registered and the consumers are prohibited from importing implementation files directly.
- Preserve implementation behavior and test assertions. The focused test remains byte-identical; the implementation changes only its relative `game/state` import from `../game/state` to `../../game/state` to account for the additional directory depth.
- Do not add a controller, adapter, generic input abstraction, or new dependency.

## Ownership and behavior constraints

The UI feature continues to own input state and DOM event binding. Application orchestration remains in `main.ts`; app composition continues to resolve and supply DOM elements. Preserve:
- key normalization, movement aliases, and direction priority (up, down, left, right);
- Shift and run-toggle semantics;
- opening, character-gallery, dialogue, and world-interaction key routing;
- pointer filtering/capture and direction-button pressed state;
- release behavior on blur and hidden-document visibility changes;
- listener cleanup and idempotent disposal.

## Non-goals

No gameplay or control behavior changes, no selector/markup/CSS changes, no changes to application state ownership, and no physical-device verification claims. No split into multiple internal modules.

## Verification

Use TDD for the architecture boundary: add/update the contract test first, verify the expected RED, then move the module and update consumers. Verify the focused game-controls tests, architecture tests, typecheck, unit suite, production build, relevant Chromium/WebKit E2E groups, and exact-head CI. Self-review findings must be classified Critical / Important / Minor and fact-checked. Merge only after exact-head CI is green, the preview is deployed, the PR is mergeable, and review threads are resolved.

## Open design point

The barrel should export `handleGameKeyDown` only if there is a consumer outside the feature or an architecture/test convention requiring it. Current inspected production consumers use `bindGameControls`, `GameControlsState`, and the `GameControlsElements` type; keep `handleGameKeyDown` internal unless further repository search finds another consumer.
