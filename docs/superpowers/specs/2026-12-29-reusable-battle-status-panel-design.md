# Reusable Battle Status Panel Design

## Intent
Extract the enemy status display into a reusable, presentation-only TypeScript component. Forest encounters, the time-ring guardian, and future boss encounters should supply different enemy data to the same renderer without duplicating DOM presentation logic.

## Goals
- Render enemy name, current/max HP text, HP bar width, next-intent label, and panel visibility from explicit input.
- Keep the current visual structure, CSS, DOM IDs, forest enemy copy, and battle timing unchanged; label the party trial's guardian `時環の守護獣` so each encounter supplies its own enemy identity.
- Make the renderer reusable by passing a different presentation object and element references for each enemy/panel instance.
- Keep the renderer independent of the browser DOM implementation and game runtime.

## Non-goals
- Do not extract battle buttons, action dispatch, turn resolution, enemy AI, timer logic, or world/Three.js behavior.
- Do not introduce React, a UI framework, generic progress-bar abstractions, or new dependencies.
- Do not change enemy balance, labels, encounter flow, save data, or styling.

## Approaches
1. **Reusable presentation renderer (selected):** `renderBattleStatusPanel(presentation, elements)` receives an enemy name, current/max HP, and already-selected intent label plus references to the panel/name/HP/fill/intent elements. The renderer formats the HP label, clamps the visual percentage to 0–100, writes the presentation, and reveals the panel. A null presentation hides the panel. This follows the existing `NarrativePanel` and `HudPanel` render-function pattern and supports multiple encounters without game dependencies.
2. **Move `updateEnemyHud()` into a UI module:** this would leave global game state and DOM lookup coupled to the component, so it would not be independently reusable.
3. **Generic status/progress framework:** could cover unrelated party and objective bars, but adds abstraction beyond the current enemy-panel requirement.

## Design
- Add `src/ui/battle-status-panel.ts` with readonly `BattleStatusPanelPresentation` and `BattleStatusPanelElements` interfaces and a pure `renderBattleStatusPanel` function.
- Presentation fields: `enemyName: string`, `hp: number`, `maxHp: number`, and `intentLabel: string`.
- Element contract: optional visibility element, text elements for enemy name / HP label / intent, and a style-width element for the HP fill.
- For a non-null presentation, render `hp / maxHp`, compute `maxHp > 0 ? (hp / maxHp) * 100 : 0`, clamp the bar width to 0–100%, then reveal the panel. For null, hide the panel and preserve existing child content.
- `main.ts` remains responsible for selecting the current enemy name (`時蝕の獣` for the forest encounter and `時環の守護獣` for the party trial), current/max HP, and intent label. It passes these values and cached element references to the renderer. The battle flow continues to control when the panel is hidden or shown.
- Keep the existing `enemy-status` markup and CSS appearance; add the enemy-name element reference without changing its visible copy.
- Test the renderer with at least two distinct enemy presentations, 0 HP, over-max HP, invalid/non-positive max HP, and null/hide behavior.

## Constraints
- Follow `docs/AI_OUTPUT_VERIFICATION.md`, existing project TypeScript/Vitest conventions, and the current `src/ui` boundary.
- No DOM query, global state, game imports, or Three.js imports in the renderer.
- No new dependencies or unrelated file moves.
- TDD: add tests first and observe the expected missing-module failure in exact-head CI before implementing.

## Verification
- Exact-head CI must pass typecheck, all unit tests, build/asset validation, Chromium desktop E2E, and WebKit mobile E2E required by the repository workflow.
- Self-review the full diff and ensure the shared renderer remains presentation-only.
- Report merge, CI, deployment, and physical iPhone Safari status separately; do not claim physical-device verification unless performed.
