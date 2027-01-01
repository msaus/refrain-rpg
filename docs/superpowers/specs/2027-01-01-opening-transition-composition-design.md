# Opening Transition UI Composition Design

## Intent
Make the opening container, HUD container, and era label explicit dependencies of the app composition root. Remove their direct DOM lookup from `main.ts` without moving story or gameplay orchestration into UI.

## Goals
- Resolve `#opening`, `#hud`, and `#era` once in `createGameUiComposition`.
- Expose the exact element references through the existing `GameUiComposition` contract.
- Replace the direct lookups in opening transition, game-controls gating, and startup setup.
- Preserve current transition and visibility behavior.

## Non-goals
- Do not move `openingIndex`, `openingTransitioning`, opening line selection, or story progression into UI.
- Do not change the 900ms transition, `warping` class, era text, character placement, dialogue sequence, gallery opening, or HUD update ordering.
- Do not change game controls behavior beyond consuming the same opening element reference.
- Do not add a generic screen-transition controller.

## Approaches
1. **Keep selectors in `main.ts`:** rejected because the composition boundary remains incomplete and selector lookups are repeated.
2. **Resolve three elements in the existing app composition root and expose typed references:** selected. It follows the current `createGameUiComposition` role and is the smallest change.
3. **Move the full opening transition into a new UI controller:** rejected because the transition coordinates narrative progression, character placement, dialogue, gallery, and HUD orchestration, which remain application/runtime responsibilities.

## Design
- Add nullable composition fields: `openingElement: HTMLElement | null`, `hudElement: HTMLElement | null`, and `eraLabelElement: HTMLElement | null`.
- Resolve the three IDs exactly once via the existing `GameUiCompositionRoot.getElementById`.
- In `main.ts`, use those references in `advanceOpening`, the `bindGameControls` `isOpening` callback, and startup visibility setup.
- Keep all existing operations and their order in `main.ts`.
- Tests assert lookup order/count and exact reference identity; missing-element behavior follows the existing composition contract.
- The runtime replacement points are the nine direct selector expressions currently at `main.ts` lines 2489, 2496, 2498–2500, 2641, 3105–3106, and 3113 (line numbers are an audit snapshot and must be rechecked at implementation time).

## Constraints
- Implementation is queued behind Issues #262–#266 because they modify the same composition/runtime files.
- Follow Superpowers TDD: add tests, observe expected RED in GitHub Actions, then implement.
- Inspect every selector reference and relevant tests, fixtures, mocks, snapshots, exports, and E2E selectors.
- Verify exact-head CI; do not claim local test execution or physical iPhone Safari verification.
