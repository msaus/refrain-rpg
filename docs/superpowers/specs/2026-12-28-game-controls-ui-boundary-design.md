# Game Controls UI Boundary Design

Date: 2026-12-28
Status: Proposed for implementation under Issue #144.

## Intent
Move browser-specific keyboard and directional-button input binding plus pressed-input state out of `src/main.ts` into a focused UI module. This advances Phase 5 of the approved feature-oriented architecture plan while keeping movement, collision, battle, dialogue, and story decisions in their existing owners.

## Current behavior to preserve
- Directional controls use pointer events, pointer capture, and the `data-dir` buttons.
- Keyboard aliases are WASD and arrow keys; Space, E, and Enter trigger the current context action; Escape closes the character gallery.
- The opening overlay consumes its advance keys and ignores other keyboard movement.
- The character gallery consumes keyboard input and handles Escape.
- Direction priority remains up, down, left, right.
- Shift or the run toggle enables running.
- Window blur and document visibility loss clear all pressed inputs and disable the run toggle.
- The game debug hook exposes the current pressed keys and held directions.
- The animation loop remains responsible for applying movement to game state and Three.js actors.

## Approaches
1. **Focused UI controller plus input state (selected).** Put event binding, button state, keyboard routing, and run-toggle presentation in `src/ui/game-controls.ts`. Keep gameplay callbacks injected from main. Expose a small state object to the animation loop. This removes browser event plumbing from main without moving gameplay rules or adding a framework.
2. **Move only the input sets.** Keep DOM listeners and mode routing in main, moving only `keys` and `held` into a helper. Rejected because it leaves UI ownership and browser event wiring in the composition file.
3. **Introduce a general input framework/service.** Rejected because the current game has one screen and a small, fixed set of controls; a generalized command bus or plugin system would add unnecessary abstractions.

## Design
- `GameControlsState` owns normalized pressed keys, held directions, and run-toggle state.
- It exposes `pressKey`, `releaseKey`, `pressDirection`, `releaseDirection`, `setRunEnabled`, `isRunEnabled`, `isRunning`, `resolveDirection`, and `releaseAll`.
- A pure `handleGameKeyDown(event, state, actions)` function owns mode-aware keyboard routing and accepts narrow callbacks from main. It is directly unit-tested without a browser DOM.
- `bindGameControls(actions)` owns DOM/window listeners, pointer capture, run button rendering, blur/visibility cleanup, and click bindings for Interact, Dialogue Next, and Opening Next. It returns the state, a binding-level `releaseAll` that also clears DOM presentation, and a disposer. UI mode transitions use this binding-level method rather than the state object's data-only `releaseAll`.
- Main supplies predicates and callbacks for opening, gallery, dialogue, and interaction; game state transitions remain in existing modules.
- Main's animation loop consumes `resolveDirection()` and `isRunning()`. The debug hook reads snapshots of keys and directions.

## Constraints and non-goals
- No changes to movement speed, collision, animation, camera zoom/pinch, story progression, battle, save/load, gallery camera behavior, or CSS appearance.
- No dependency additions, React conversion, global event bus, or generalized input framework.
- Preserve all selectors and debug field names used by E2E tests.
- Keep the implementation under `src/ui/`; do not create artificial DDD layers.
- Verify Chromium Desktop and WebKit Mobile E2E plus the seven-character visual review; physical iPhone Safari remains a separate manual verification and must not be claimed.
