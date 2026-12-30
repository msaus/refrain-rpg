# Narrative UI Feature Boundary

## Context
Narrative presentation currently spans four flat modules under `src/ui/`:
- `narrative-screen-composition.ts` composes the opening and dialogue presentation APIs.
- `opening-panel.ts` and `dialogue-panel.ts` render the two narrative views.
- `narrative-panel.ts` contains the shared DOM presentation primitive used by both views.

The composition module is the only production entry imported by `src/main.ts`. The other three modules are internal collaborators. Their focused tests sit beside the flat files.

The Battle UI boundary now establishes the project convention: cohesive UI feature modules and their tests live under a named feature directory, while application composition imports the feature through its `index.ts`.

## Goal
Move the narrative presentation implementation and focused tests into `src/ui/narrative/`, expose the composition API through a public feature entry point, and keep `src/main.ts` dependent only on that entry point.

## Design
- Move `narrative-screen-composition.ts` and its test to `src/ui/narrative/`.
- Move `narrative-panel.ts` and its test to `src/ui/narrative/`.
- Move `opening-panel.ts` and its test to `src/ui/narrative/`.
- Move `dialogue-panel.ts` and its test to `src/ui/narrative/`.
- Add `src/ui/narrative/index.ts` that re-exports:
  - `createNarrativeScreenComposition`
  - `NarrativeScreenComposition`
  - `NarrativeScreenCompositionElements`
- Change the single `src/main.ts` import from `./ui/narrative-screen-composition` to `./ui/narrative`.
- Keep panel modules as feature internals; their tests remain colocated and may use local relative imports.
- Extend the architecture boundary test to require the public narrative entry point and forbid the old flat composition import and external deep imports.

## Behavior and compatibility
This is a structural refactor only. Preserve all exported function signatures, types, DOM element contracts, IDs, CSS classes, text, visibility behavior, and rendering behavior. The composition must continue delegating to `renderOpeningPanel` and `renderDialoguePanel` exactly as it does today. No story rules or application state move into the UI feature.

## Out of scope
- No visual redesign, markup/CSS changes, copy changes, animation changes, gameplay or dialogue-state changes.
- No new dependencies, generic component framework, or additional abstraction layer.
- No broad extraction or reduction of `src/main.ts` beyond the one import path.

## Verification
- Add the architecture assertion first and verify it fails against the current flat import.
- Move the modules and tests, add the public barrel, and update the main import.
- Search all source, tests, fixtures, mocks, snapshots, scripts, and configuration for stale paths.
- Run focused narrative tests, architecture tests, typecheck, full unit tests, production build, Chromium/WebKit E2E, and review the full diff.
