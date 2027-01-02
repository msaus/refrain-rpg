# Game Dialogue Session Lifecycle — Design

Date: 2027-01-02
Issue: #418

## Intent

Make Game Dialogue the single owner of the active dialogue-session lifecycle. The current `DialogueSessionController` has no browser, UI, storage, or application-service dependency; it only holds the current `DialogueSession` and delegates to `beginDialogue` / `advanceDialogue`. Those data and functions already belong to `src/game/dialogue`, while the controller is currently split into `src/app/narrative/dialogue-session`.

## Current Structure

- `src/game/dialogue/index.ts` owns `DialogueSession`, `beginDialogue`, and `advanceDialogue`.
- `src/app/narrative/dialogue-session/dialogue-session.ts` owns the current-session state and its start / advance / clear lifecycle.
- `src/main.ts` imports the dialogue data API and the controller from separate feature roots.
- The architecture boundary test explicitly routes the controller through the App Narrative feature entry point.

This split gives the application layer ownership of pure game dialogue state despite having no application-side effects.

## Approaches

1. **Move the session lifecycle into Game Dialogue (chosen):** place the session type, begin/advance functions, and controller in one pure Game Dialogue module; export them through the existing public index. This preserves the current API and behavior while aligning ownership.
2. **Keep the controller in App Narrative:** this preserves current file boundaries but leaves the stateful dialogue lifecycle split between App and Game. Rejected because the controller has no use-case orchestration or I/O.
3. **Replace the controller with a functional reducer:** this could make the lifecycle fully immutable, but would change the call-site API and broaden the refactor. Rejected for this behavior-preserving DDD move.

## Design

- Add `src/game/dialogue/dialogue-session.ts` to own `DialogueSession`, `beginDialogue`, `advanceDialogue`, and `DialogueSessionController`.
- Make `src/game/dialogue/index.ts` a public re-export for those APIs alongside `DialogueLine` and `OPENING_DIALOGUE_LINES`.
- Update `src/main.ts` to import the controller from `./game/dialogue`.
- Move the controller tests to `src/game/dialogue/dialogue-session.test.ts` and keep them importing from the public index.
- Register the new module as pure and remove the obsolete App Narrative feature-entrypoint registration.
- Delete the old App Narrative controller, barrel, and test; do not leave a forwarding facade or duplicate owner.

## Invariants

- Preserve `start(lines)`, `current`, `isActive`, `advance()`, and `clear()` signatures and behavior.
- Starting a dialogue copies the supplied lines; subsequent caller mutation must not affect the active session.
- Empty dialogue stays inactive; advancing after the final line closes the session.
- Clearing an active session leaves it inactive, and advancing while inactive returns `null`.
- Keep all text, UI rendering, DOM access, input handling, and application orchestration outside Game Dialogue.
- Game Dialogue must remain free of browser, UI, Three.js, and storage dependencies.

## Validation

Use TDD. First add the new Game Dialogue test importing `DialogueSessionController` through the public entry point and confirm the expected missing-export failure. Then add the module and exports, update composition and architecture boundaries, run focused tests, the complete unit suite, typecheck and production build, and verify exact-head CI plus Cloudflare Preview.
