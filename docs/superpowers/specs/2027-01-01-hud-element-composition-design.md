# HUD Element Composition Design

## Intent
Complete the existing HUD presentation boundary by moving repeated DOM element resolution out of `main.ts`, while keeping all game-state and world-interaction decisions in the runtime.

## Goals
- Resolve `#hp`, `#mp`, `#memory`, `#objective`, and `#interact` through the app composition root.
- Reuse the existing `HudPanelElements` presentation contract for the four rendered status fields.
- Expose the interaction label element as a nullable typed composition reference.
- Preserve the current presentation text, proximity calculations, and update cadence.

## Non-goals
- Do not move HP/MP/memory/objective calculation or proximity checks into UI.
- Do not change HUD markup, styling, accessibility, wording, or game behavior.
- Do not refactor keyboard/touch controls or their event listeners.
- Do not add a generic HUD controller or abstraction layer.

## Approaches
1. **Resolve DOM elements on each HUD update:** rejected because it repeats lookup work and leaves DOM ownership in application orchestration.
2. **Resolve nullable typed HUD elements once in app composition and inject them into the existing renderer:** selected. Missing DOM nodes remain `null`; rendering skips only the missing targets. Reuse the existing renderer and do not add a domain layer.
3. **Move HUD state and proximity logic into a UI controller:** rejected because those decisions depend on game state and world positions.

## Design
- Extend `GameUiComposition` with nullable references for the five existing IDs.
- Resolve each ID exactly once in `createGameUiComposition`.
- Make the existing `HudPanelElements` fields nullable and make `renderHudPanel` update each present element independently; add focused tests for all-present, all-missing, and partial-missing inputs.
- In `main.ts`, pass the stable references to `renderHudPanel` and update the interaction label only when its element exists.
- Preserve the existing world marker visibility updates in `updateHud`; they are not UI composition.
- Missing HUD elements are safe no-ops; the presence of one missing field must not suppress updates to other fields.

## Constraints
- Queue implementation after Issues #262 and #263 to avoid concurrent edits to `create-game-ui.ts` and `main.ts`.
- Follow Superpowers TDD and verify RED before production changes.
- Search E2E selectors, fixtures, mocks, snapshots, exports, and types.
- Verify exact-head CI; do not claim local execution or physical iPhone Safari verification.
