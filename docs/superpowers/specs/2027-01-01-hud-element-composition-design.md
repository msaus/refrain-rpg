# HUD Element Composition Design

## Intent
Complete the existing HUD presentation boundary by moving repeated DOM element resolution out of `main.ts`, while keeping all game-state and world-interaction decisions in the runtime.

## Goals
- Resolve `#hp`, `#mp`, `#memory`, `#objective`, and `#interact` through the app composition root.
- Reuse the existing `HudPanelElements` contract for the four rendered status fields.
- Expose the interaction label element as a typed composition reference.
- Preserve the current presentation text, proximity calculations, and update cadence.

## Non-goals
- Do not move HP/MP/memory/objective calculation or proximity checks into UI.
- Do not change HUD markup, styling, accessibility, wording, or game behavior.
- Do not refactor keyboard/touch controls or their event listeners.
- Do not add a generic HUD controller or abstraction layer.

## Approaches
1. **Resolve DOM elements on each HUD update:** rejected because it repeats lookup work and leaves DOM ownership in application orchestration.
2. **Resolve typed HUD elements once in app composition and inject them into the existing renderer:** selected. The current `HudPanelElements` already models this boundary and requires no new domain layer.
3. **Move HUD state and proximity logic into a UI controller:** rejected because those decisions depend on game state and world positions.

## Design
- Extend `GameUiComposition` with `HudPanelElements` and the interaction-label text element.
- Resolve the five existing IDs exactly once in `createGameUiComposition`.
- In `main.ts`, pass the stable references to `renderHudPanel` and update the interaction label through the composed element.
- Preserve the existing world marker visibility updates in `updateHud`; they are not UI composition.
- Add composition tests for lookup order/count and element identity.

## Constraints
- Queue implementation after Issues #262 and #263 to avoid concurrent edits to `create-game-ui.ts` and `main.ts`.
- Follow Superpowers TDD and verify RED before production changes.
- Search E2E selectors, fixtures, mocks, snapshots, exports, and types.
- Verify exact-head CI; do not claim local execution or physical iPhone Safari verification.
