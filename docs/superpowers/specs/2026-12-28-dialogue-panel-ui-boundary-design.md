# Dialogue Panel UI Boundary Design

Date: 2026-12-28
Status: Prepared for Issue #146; implementation is gated on main CI for merge SHA `361d612edda46a3d9006a122427143e076327c44`.

## Intent

Move only the dialogue panel's DOM presentation out of `src/main.ts` into `src/ui/dialogue-panel.ts`. Keep dialogue content, active session, progression, game-state flags, interaction routing, save/load, debug output, and movement gating where they currently belong.

## Current behavior to preserve

- Existing DOM IDs: `dialogue`, `dialogue-speaker`, `dialogue-text`, `dialogue-progress`.
- When the session is `null`, set only the panel's `hidden` property to `true`; do not clear the last speaker/text/progress values.
- When a session is active, display the current line's speaker and text, set progress to `<index + 1> / <line count>`, then unhide the panel.
- `state.dialogueOpen` remains synchronized with whether `activeDialogue` is non-null.
- Existing CSS, mobile layout, `aria-live`, accessible label, next button, and click/keyboard progression remain unchanged.

## Approaches

1. **Injected DOM-element renderer (selected).** Export a small `renderDialoguePanel(session, elements)` function. Main passes the four existing elements. This is easy to unit-test with plain objects and keeps UI presentation separate from dialogue rules.
2. **Renderer queries global document by ID.** Rejected because it hides dependencies and makes unit tests require a DOM environment.
3. **Move the full dialogue session/controller into UI.** Rejected because `activeDialogue` is consumed by game interaction, debug, save/load, and movement gating. Session/progression belongs in the existing Dialogue feature/main composition.

## Design

- `DialoguePanelElements` is a structural interface with `panel.hidden` and `speaker/text/progress.textContent` fields; no browser globals are required by the renderer.
- `renderDialoguePanel(session: DialogueSession | null, elements: DialoguePanelElements)` performs only the DOM writes listed above.
- Main keeps `activeDialogue`, `showDialogue`, and `advanceDialogueView`; `renderDialogue()` delegates element updates and then sets `state.dialogueOpen = Boolean(activeDialogue)`.
- The UI module imports `DialogueSession` as a type from the existing `../game/dialogue` public entry point.
- Unit tests use simple fake element objects and cover null/active session rendering. Existing mobile dialogue E2E remains unchanged and verifies layout.

## Constraints and non-goals

- No changes to dialogue lines, session creation/advance semantics, story text, timers, interaction, keyboard routing, save/load, or state serialization.
- No changes to HTML, CSS, DOM IDs, accessibility attributes, next-button event binding, or mobile layout.
- No new dependencies, global document lookup inside the UI renderer, or generalized UI framework.
- Keep all state/progression consumers of `activeDialogue` in their existing locations.
- Verify typecheck, unit tests, production build, Chromium Desktop, WebKit Mobile, seven-character visual review, exact-head Workers preview, and main push CI/deploy.
- Physical iPhone Safari remains a separate manual verification and must not be claimed.
