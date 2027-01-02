# Opening Dialogue Content Ownership Design

Date: 2027-01-02
Issue: #360

## Intent

Move the six authored opening-scene dialogue lines out of `src/main.ts` into the existing game Dialogue feature. The opening story is domain content; the current application root should retain only progression and transition behavior.

## Current behavior

`src/main.ts` owns a local `openingLines` array and passes it to `narrativeScreens.renderOpening(openingIndex, openingLines)`. The UI composition and `OpeningPanelLine` types already accept readonly speaker/text records. The Dialogue feature owns the `DialogueLine` shape and pure session progression rules.

## Selected design

Add `OPENING_DIALOGUE_LINES: readonly DialogueLine[]` in `src/game/dialogue/opening-lines.ts` and re-export it from `src/game/dialogue/index.ts`.

The exported data contains the existing six lines in their exact order and with their exact Japanese text. No runtime helpers or mutable progression state are added to the Dialogue feature.

## Ownership constraints

- Dialogue owns authored line data and the existing dialogue/session value types/rules.
- `main.ts` retains `openingIndex`, `openingTransitioning`, `renderOpening`, `advanceOpening`, the 900 ms warp timer, DOM visibility, HUD updates, character positions and scene changes.
- Narrative UI remains responsible only for rendering the provided line.
- Preserve the six speaker names, Japanese punctuation, exact text and order.

## Approaches considered

1. **Move the immutable opening line data into Dialogue — selected.** Minimal change and aligns authored dialogue with the existing Dialogue feature.
2. Move all opening progression/timers into Dialogue — rejected because it would pull application orchestration and screen/scene ownership into the domain.
3. Create a generic story-content registry — rejected as unnecessary infrastructure for the existing authored sequence.

## Verification

- RED imports `OPENING_DIALOGUE_LINES` from the existing `./index`; exact-head CI should report TS2305 for the absent named export, while existing Dialogue tests pass.
- GREEN tests pin six speakers and exact text in order.
- `main.ts` imports the public constant and deletes only the old inline array. All opening state and side effects remain unchanged.
- Run typecheck, unit tests, production build and exact-head CI.
