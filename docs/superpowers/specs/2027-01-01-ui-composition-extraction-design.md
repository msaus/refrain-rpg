# UI Composition Extraction — Phase 5 Slice 1

Date: 2027-01-01
Status: Approved for implementation under Issue #256; tracked by Issue #125.

## Intent

Move the concrete wiring of existing narrative and battle-status UI elements out of `src/main.ts` into `src/app/composition`. This is the first small Phase 5 step toward making `main.ts` an entry point while preserving all visible behavior and existing DOM contracts.

## Current findings

- `src/main.ts` currently owns the DOM lookup helper and constructs `createNarrativeScreenComposition` from eight existing narrative element IDs.
- The same file separately resolves five battle-status element IDs and passes that object to `renderBattleStatusPanel` from battle update/finish flows.
- `src/ui/narrative` already owns narrative rendering and exposes a composition API that accepts element references.
- `src/ui/battle` already owns battle-status rendering and accepts element references.
- These UI modules deliberately do not perform DOM lookup. The missing responsibility is application-level composition, not another UI renderer.

## Goals

- Add a focused `src/app/composition/create-game-ui.ts` factory that resolves the existing DOM elements and composes the existing narrative and battle-status UI APIs.
- Replace only the corresponding module-scope wiring in `src/main.ts`.
- Keep the current DOM IDs, render functions, event behavior, game state, and debug/E2E contracts unchanged.
- Test the wiring contract without introducing a generic dependency-injection framework.

## Non-goals

- Do not move game rules, state, input bindings, Three.js runtime, scene lifecycle, or resource ownership.
- Do not redesign UI or change HTML/CSS, DOM IDs, selectors, text, or visibility behavior.
- Do not extract every UI constructor in this slice; later candidates must be justified by actual ownership and dependencies.
- Do not adopt Tailwind or add dependencies.

## Approaches considered

1. **Put DOM lookup inside each `src/ui` component.** Rejected: it would couple presentation modules to global document lookup and make their existing explicit element contracts weaker.
2. **Create a broad application container that wires every UI and runtime service.** Rejected: it would be premature, large, and likely to mix unrelated ownership.
3. **Create one narrow app-level UI composition factory for the existing narrative and battle-status element references.** Selected: it centralizes only concrete wiring that currently lives in `main.ts`, preserves UI module boundaries, and can be tested independently.

## Design

- Add `createGameUiComposition(root = document)` in `src/app/composition/create-game-ui.ts`.
- Return the existing `NarrativeScreenComposition` and `BattleStatusPanelElements` contracts, without wrapping or reimplementing their behavior.
- Resolve exactly these existing IDs: `opening-speaker`, `opening-text`, `opening-progress`, `opening-next`, `dialogue`, `dialogue-speaker`, `dialogue-text`, `dialogue-progress`, `enemy-status`, `enemy-name`, `enemy-hp`, `enemy-hp-fill`, and `enemy-intent`.
- Keep `main.ts` responsible for consuming the returned composition and for all existing application/game workflows.
- Preserve current lookup semantics in this slice; do not introduce new startup failure behavior for missing elements.

## Acceptance

- Contract tests prove the factory requests the expected IDs and returns references wired to the existing UI APIs.
- Missing elements remain `null` without introducing a startup exception.
- Existing narrative and battle UI behavior remains unchanged.
- No new dependency direction from `ui` to `app` is introduced.
- The diff is limited to the new composition factory/test and the corresponding `main.ts` wiring.
- Exact-head CI, including typecheck, full unit tests, production build, and required E2E/visual checks, passes.
