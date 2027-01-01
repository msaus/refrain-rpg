# Camera Zoom Button Composition and Binding Design

## Intent
Continue Phase 5 by removing camera zoom button DOM lookup and click-listener registration from `src/main.ts`. Preserve all camera behavior while making the UI boundary explicit and lifecycle-safe.

## Goals
- Resolve the existing `zoom-in`, `zoom-out`, and `zoom-level` elements once at the app composition boundary.
- Bind the two buttons through a small typed UI module that receives resolved elements and injected callbacks.
- Return an idempotent disposer and register it with the existing `worldLifecycle`.
- Preserve the existing zoom increments (`-0.12` and `+0.12`), callback order, readout formatting, clamping, and gallery-camera refresh.

## Non-goals
- Do not move camera state, camera limits, Three.js objects, or gallery-camera logic into UI.
- Do not change pinch/wheel input in `src/ui/camera-zoom-input.ts`.
- Do not change visual styling, labels, accessibility behavior, or gameplay.
- Do not introduce a generic event-binding framework.

## Approaches
1. **Only extract click listeners:** smallest diff, but leaves zoom DOM lookups in the composition root's caller and risks continuing selector duplication.
2. **Resolve controls in existing app composition and bind in a focused UI module:** selected. This follows the current `create-game-ui.ts` responsibility, separates DOM lookup from event wiring, and keeps camera policy in the app runtime.
3. **Move the full camera zoom controller into UI:** rejected because camera state, limits, and gallery camera updates are application/Three.js responsibilities, not presentation.

## Design
- Extend `GameUiComposition` with typed zoom-in, zoom-out, and readout element references resolved through the existing `GameUiCompositionRoot.getElementById` boundary.
- Add a narrowly scoped `src/ui/camera-zoom-controls.ts` module. Its binding function accepts the two button elements and callbacks for zoom-in/zoom-out; it must not query the DOM or import Three.js.
- Return a disposer that removes both listeners; repeated disposal is safe.
- In `main.ts`, consume the composition-resolved readout in `setCameraZoom`, bind the existing callbacks, and register cleanup with `worldLifecycle`.
- Keep existing selector IDs and exact callback values unchanged.

## Constraints
- Follow the repository's Superpowers TDD workflow: write focused tests first, observe the expected RED in GitHub Actions, then implement the minimum.
- Search tests, fixtures, mocks, snapshots, exports, and all references before changing contracts.
- Verify the exact PR head with GitHub Actions; do not claim local tests or physical iPhone Safari verification.
- Do not weaken tests or increase timeouts to hide failures.
