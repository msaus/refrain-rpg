# HUD Panel UI Boundary Design

Date: 2026-12-29
Status: Proposed for Issue #182
Tracking: #182 — Extract HUD status and objective rendering behind a UI feature boundary
Architecture tracker: #125

## Intent
Move the HUD's four text-field DOM writes (HP, MP, memory, objective) out of `src/main.ts` into a focused UI presentation module. This makes the UI boundary explicit while leaving game state, objective selection, world interaction, and scene visibility with their existing owners.

## Goals
- Provide a small `renderHudPanel(presentation, elements)` function in `src/ui/hud-panel.ts`.
- Render HP, MP, memory, and objective text from already-computed presentation values.
- Keep objective selection from `chapterStage` and all gameplay/world behavior in `main.ts`.
- Add focused colocated Vitest coverage for all four fields and the element contract.
- Preserve the current text, DOM IDs, update timing, and visible output.

## Non-goals
- Do not move `updateHud()` wholesale.
- Do not move `updateInteractLabel()`, proximity calculations, marker visibility, or character visibility.
- Do not change game state, objective progression, copy, CSS/HTML, Tailwind, assets, or save behavior.
- Do not introduce generic rendering abstractions or an unnecessary UI-wide barrel.

## Approaches
1. **Move all of `updateHud()` into UI.** Rejected: it currently updates interaction labels and Three.js world/character visibility, which are not UI panel ownership.
2. **Extract only the four DOM text assignments.** Selected: the UI module receives primitive presentation values and typed text elements; `main.ts` remains responsible for selecting the objective and coordinating world behavior. This is the narrowest real boundary and matches the existing dialogue/opening panel pattern.
3. **Introduce a generic HUD renderer/configuration framework.** Rejected: one small panel does not justify a reusable framework.

## Proposed interface
- `HudPanelPresentation`: readonly `hp`, `mp`, `memory`, and `objective` strings.
- `HudPanelElements`: readonly `hp`, `mp`, `memory`, and `objective` elements exposing `textContent: string | null`.
- `renderHudPanel(presentation, elements): void`: assigns each value to its corresponding element and owns no game state or DOM lookup.

## Constraints
- Follow `docs/AI_OUTPUT_VERIFICATION.md` and Issue #125.
- Add failing tests before implementation and verify the exact RED reason in GitHub Actions.
- Keep this change isolated from PR #185; create the implementation branch only after PR #185 is integrated.
- Do not claim local tests without a local checkout. Require exact-head CI, self-review, and all required browser/build checks before merge.
