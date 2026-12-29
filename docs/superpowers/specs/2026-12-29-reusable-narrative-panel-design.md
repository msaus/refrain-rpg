# Reusable Narrative Panel UI Boundary Design

Date: 2026-12-29
Status: Approved to proceed by user instruction ("はい、どんどん進めて")
Tracking: #184 — Introduce a reusable narrative panel for opening, dialogue, and event screens
Architecture tracker: #125

## Intent

Opening and dialogue screens currently render the same narrative concepts through separate UI modules. The opening extraction is still opening-specific, so future event and cutscene screens would either duplicate the same presentation logic or need another extraction. Introduce one small, presentation-only narrative panel contract that those screens can share while keeping screen-specific composition and game progression in their existing owners.

## Goals

- Add `src/ui/narrative-panel.ts` with a typed, framework-free renderer.
- Support speaker text, body text, an already-formatted progress label, an optional action label, and optional panel visibility.
- Keep opening and dialogue adapters responsible for converting their own screen/session state into the shared view.
- Keep event/cutscene screens able to use the shared renderer without adding an opening- or dialogue-specific dependency.
- Preserve existing Japanese copy, DOM IDs, visibility timing, and visible behavior.
- Cover the shared contract and existing adapters with Vitest tests.

## Non-goals

- Do not introduce a universal screen registry, configuration-driven template engine, or generic lifecycle framework.
- Do not move story data, dialogue domain types, session state, progression, input handling, timers, transitions, or scene orchestration into UI.
- Do not move HUD, menus, settings, gameplay controls, or Three.js/world visibility into the narrative panel.
- Do not add React, a UI framework, dependencies, CSS/HTML changes, or an app-wide UI barrel.

## Approaches

1. **Keep separate opening and dialogue renderers.** Rejected: it preserves duplicated speaker/text/progress/visibility behavior and makes the next event screen repeat the same work.
2. **Create a universal screen/template framework.** Rejected: unrelated screens such as HUD, menus, and settings do not share one lifecycle or layout; this would add abstraction before multiple concrete use cases justify it.
3. **Share a narrative presentation renderer and retain screen adapters.** Selected: a small typed renderer owns only common text/visibility assignments. Opening and dialogue adapters map their existing data to it; event/cutscene screens can call it directly. This removes duplication without coupling UI to game state.

## Proposed interface

- `NarrativePanelContent`: readonly `speaker`, `text`, optional `progressLabel`, and optional `actionLabel` strings.
- `NarrativePanelElements`: readonly speaker/text elements, optional progress/action-label elements, and an optional panel element exposing `hidden`.
- `renderNarrativePanel(content, elements): void`: when content is present, assign provided labels and show an optional panel; when content is null, hide an optional panel and leave prior text untouched. The renderer performs no DOM lookup, state mutation, formatting of game progress, or domain imports.
- `opening-panel.ts` maps opening line/index data to the shared content and maps `nextButton` to `actionLabel`.
- `dialogue-panel.ts` maps the current `DialogueSession` to the shared content and retains its null-session hide behavior.

## Constraints

- Follow `docs/AI_OUTPUT_VERIFICATION.md` and the TDD/review workflow in Issue #125.
- Add shared-renderer tests before implementation and confirm the exact RED reason in CI.
- Keep this issue separate from HUD extraction tracked by #182.
- No local test claims without a local checkout; require exact-head CI, browser checks, and review before merge.
- Keep all presentation modules free of Three.js imports and game-state ownership.
