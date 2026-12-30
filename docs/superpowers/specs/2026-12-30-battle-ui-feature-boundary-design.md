# Battle UI Feature Boundary Design

Date: 2026-12-30
Issue: #201
Status: Proposed for incremental execution under the approved feature-oriented architecture design.

## Intent
Group the Battle DOM presentation modules as one cohesive UI feature and give application composition a stable public import path. This is an ownership and navigation change only; Battle rules remain in `src/game/battle/`.

## Current state
- `src/ui/battle-action-panel.ts` owns Battle action button listeners, visibility, and listener cleanup.
- `src/ui/battle-status-panel.ts` renders enemy status presentation data into supplied DOM elements.
- Their focused tests are colocated only by filename in the flat `src/ui/` directory.
- `src/main.ts` imports each module directly.
- Neither module owns Battle state or game rules. The UI layer translates already-computed state/actions into DOM behavior.

## Approaches considered
1. Keep both modules flat: smallest change, but leaves cohesive Battle presentation separated from the other UI features and gives consumers no explicit Battle UI entry point.
2. Move each panel into separate folders: creates unnecessary folder and entrypoint overhead for two related panels.
3. Move both panels and tests into `src/ui/battle/`, add one `index.ts`, and update the composition import: selected because it creates one clear UI ownership boundary with minimal structural change and no new abstraction.

## Goals
- Place Battle action/status presentation modules and their focused tests under `src/ui/battle/`.
- Export their existing public APIs through `src/ui/battle/index.ts`.
- Route `src/main.ts` through `./ui/battle`.
- Extend architecture checks to prevent direct deep imports by external consumers.
- Preserve existing UI and event behavior exactly.

## Non-goals
- No change to Battle rules, ATB, enemy AI, or `src/game/battle/`.
- No markup, CSS, copy, layout, event, state, or gameplay changes.
- No Tailwind adoption, generic panel framework, or global UI folder reorganization.
- No broad reduction of `main.ts` beyond the two import paths.

## Constraints and implementation choices
- Keep exported names, signatures, DOM IDs, CSS classes, and callbacks unchanged.
- Move implementation and tests together; update only relative imports required by the new directory.
- Use the existing TypeScript/Vitest and architecture-boundary test patterns.
- Add a test-first architecture assertion that verifies both `main.ts` imports resolve to `src/ui/battle/index.ts`.
- Do not change Battle state ownership or the data supplied to the panel renderers.

## Acceptance
- No old `./ui/battle-action-panel` or `./ui/battle-status-panel` consumer imports remain outside the moved feature.
- The public entry point exports `BattleActionPanel`, its types, `renderBattleStatusPanel`, and its types.
- Existing focused tests pass unchanged apart from import paths.
- Architecture test, typecheck, unit suite, production build, and relevant Chromium/WebKit E2E pass on exact PR head.
- No valid unresolved Critical/Important self-review findings remain; independent review is not claimed unless a reviewer subagent becomes available.
