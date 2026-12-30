# HUD UI Feature Boundary Design

## Intent
Group the existing HUD presentation module and its focused test behind a cohesive `src/ui/hud/` feature folder. This makes the HUD a discoverable UI feature and prevents application composition from depending on a flat implementation path.

## Goals
- Move `hud-panel.ts` and `hud-panel.test.ts` into `src/ui/hud/`.
- Add `src/ui/hud/index.ts` as the public entry point.
- Route `src/main.ts` through `./ui/hud` and enforce the boundary in architecture tests.
- Preserve current presentation behavior and public types.

## Non-goals
- Do not combine HUD with `message-toast`; the toast owns transient timing and visibility, while HUD renders persistent status text.
- Do not change markup, CSS, copy, state ownership, DOM lookup, gameplay, or rendering behavior.
- Do not introduce new abstractions or dependencies.

## Approaches
1. **Feature folder with a public barrel (chosen):** move the module and test together, expose only the renderer and presentation/element types from `index.ts`, and update consumers to import the feature directory. This matches the established Battle, Character Gallery, and Narrative UI boundaries.
2. **Keep flat files and add aliases:** avoids file movement but leaves the UI feature without a cohesive public boundary and diverges from established patterns.
3. **Combine HUD and toast into a shared overlay feature:** rejected because the modules have different responsibilities and lifecycles; combining them would expand scope without improving cohesion.

## Constraints
- Preserve `renderHudPanel(presentation, elements): void` and the existing interfaces.
- Keep the HUD feature independent of game state and DOM lookup.
- Keep the focused test adjacent to the implementation.
- No stale imports or references to the old flat path may remain.

## Implementation notes
The feature barrel exports `renderHudPanel`, `HudPanelTextElement`, `HudPanelPresentation`, and `HudPanelElements`. The application composition remains in `src/main.ts`; only its import path changes. Architecture coverage should require `./ui/hud` to resolve to `src/ui/hud/index.ts` and the feature-deep-import detector to remain empty.
