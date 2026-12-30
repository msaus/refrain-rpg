# Narrative Screen Composition Design

Date: 2026-12-30
Status: Approved incremental direction; implementation tracked by Issue #196 and parent Issue #125.

## Intent

Make narrative screen presentation easier to reuse as more game screens are added. Opening and Dialogue already share the leaf renderer `narrative-panel.ts`, but `main.ts` still assembles DOM references and calls the two panel renderers directly.

## Decision

Introduce one small `src/ui/narrative-screen-composition.ts` module. It accepts typed Opening and Dialogue element references once and exposes two screen-specific render operations. It delegates to the existing `renderOpeningPanel` and `renderDialoguePanel` functions.

This is a composition boundary, not a new rendering framework. It does not discover DOM nodes, own event listeners, retain story state, or coordinate game transitions. The application entry point continues to own progression and gameplay decisions.

## Responsibilities

- `narrative-panel.ts`: shared low-level speaker/text/progress/action-label presentation.
- `opening-panel.ts`: Opening-specific data-to-presentation mapping.
- `dialogue-panel.ts`: Dialogue-session-to-presentation mapping.
- `narrative-screen-composition.ts`: binds the two existing panel APIs into one reusable screen composition surface.
- `main.ts`: owns DOM lookup, composition construction, story indices/session state, transition timers, scene changes, and game state.

## Non-goals

- No universal UI manager, screen registry, event bus, lifecycle abstraction, or dependency injection framework.
- No movement of game rules, dialogue progression, opening progression, timers, scene state, or persistence.
- No CSS/Tailwind changes, visual redesign, new gameplay, or asset changes.
- No broad bootstrap rewrite.

## Compatibility

Keep all existing DOM IDs, selectors, labels, visibility semantics, and event behavior. Null Dialogue session continues to hide the panel without clearing prior content. Opening keeps its current progress format and final/non-final button labels. The module must not depend on Three.js, game state, or browser globals.

## Acceptance

- Opening and Dialogue presentation are invoked through one composition instance from `main.ts`.
- Leaf renderers remain independently testable.
- Composition contract has focused unit tests and architecture-boundary coverage.
- Existing unit, typecheck, build, Chromium and WebKit E2E checks pass.
- Exact-head CI is green before merge; no physical iPhone Safari verification is implied by browser CI.
