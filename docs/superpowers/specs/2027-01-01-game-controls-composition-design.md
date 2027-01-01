# Game Controls DOM Composition Design

## Intent
Make the DOM and browser event-target dependencies of the existing game-controls binding explicit at the app composition boundary. This continues Phase 5 by reducing hidden global dependencies without moving input policy or gameplay decisions out of their current owners.

## Why
`src/ui/game-controls.ts` already owns keyboard routing, pointer-direction handling, run-toggle presentation, held-input state, and listener cleanup. However, it currently resolves required buttons and direction buttons through global `document`, and installs keyboard/blur/visibility listeners through global `window` and `document`. The application composition root should resolve and provide those dependencies so the binding can be tested without relying on ambient browser globals.

## Goals
- Resolve `#run-toggle`, `#interact`, `#dialogue-next`, `#opening-next`, and `[data-dir]` at the composition boundary.
- Pass typed element references and explicit event targets into `bindGameControls`.
- Preserve all existing input behavior, callbacks, ordering, and disposal.
- Keep required-element errors selector-specific and fail fast as today.
- Keep the change narrowly scoped to dependency injection; do not create a generic DOM framework.

## Non-goals
- Do not change key mappings, keyboard routing, or direction priority.
- Do not change pointer capture, pressed classes, run-toggle text, or aria-pressed behavior.
- Do not move gameplay state or callback policy into the UI binding.
- Do not change blur or visibility semantics.
- Do not redesign mobile controls or visual styling.

## Current behavior and affected code
- `src/ui/game-controls.ts`: `requireButton` queries global `document`; `bindGameControls` queries the four required buttons and `[data-dir]`, and registers listeners on global `window` and `document`.
- `src/main.ts`: creates the binding with application callbacks, stores its state/release function, and registers its disposer with `worldLifecycle`.
- `src/ui/game-controls.test.ts`: tests state and keyboard routing, but does not currently pin the DOM dependency contract or listener lifecycle through injected targets.

## Approaches considered
1. **Inject only a Document:** reduces global use but still hides the window event dependency and couples the binding to broad browser interfaces.
2. **Inject a narrow elements object and explicit event targets (selected):** makes the full dependency surface visible, keeps the existing binding API focused, and enables isolated tests with small fakes.
3. **Move all input handling into app composition:** rejected because composition should wire dependencies, not own input policy or event behavior.

## Design
Introduce a typed composition result for game controls containing the four required buttons and the direction-button collection. Resolve them once through the existing composition root, with a selector-specific error for missing required buttons. The UI binding accepts this elements object plus narrow event-target interfaces for keyboard, blur, and visibility events. It continues to create `GameControlsState`, attach the same handlers, and return `state`, `releaseAll`, and `dispose`.

The direction collection remains an ordered collection of buttons carrying `data-dir`; invalid values continue to fail with a descriptive error. Preserve event registration order and exact cleanup pairing. The composition must not own listener registration or gameplay callbacks.

## Compatibility constraints
- Preserve selectors `#run-toggle`, `#interact`, `#dialogue-next`, `#opening-next`, and `[data-dir]`.
- Preserve direction values `up`, `down`, `left`, `right`.
- Preserve keyboard routing and all callback invocation rules.
- Preserve pointer capture behavior and mouse primary-button filtering.
- Preserve release-all on window blur, document visibility becoming hidden, and disposal.
- Preserve current `main.ts` lifecycle registration and returned binding shape.

## Verification
Write tests before production changes and observe RED in GitHub Actions. Verify required element failures, invalid direction values, event routing through injected targets, listener removal, idempotent disposal, and release-all behavior. Run exact-head typecheck, unit tests, production build, and required E2E/visual-review jobs. Do not claim local execution or physical iPhone Safari verification without evidence.
