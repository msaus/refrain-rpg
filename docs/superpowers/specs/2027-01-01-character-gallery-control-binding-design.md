# Character Gallery Control Binding Design

## Intent
Move only the character-gallery DOM event registration out of `src/main.ts` into a typed UI binding module. Keep gallery state transitions, camera and actor behavior, and focus management in the game runtime. This makes listener ownership explicit and gives the binding a testable lifecycle without changing player-visible behavior.

## Goals
- Bind the existing character, view, motion, open, and close buttons through already-resolved DOM elements.
- Inject callbacks so the binding module does not own game state or Three.js objects.
- Return an idempotent disposer that removes every listener it registered.
- Preserve current click behavior and callback order.

## Non-goals
- No changes to gallery state, animation, camera, focus, scene visibility, or gameplay.
- No general input-system rewrite or migration of unrelated controls.
- No visual changes, new dependencies, or new selectors in the binding module.

## Approaches
1. **Re-query DOM inside a binding module:** simple extraction, but duplicates selectors and breaks the composition boundary introduced by PR #259.
2. **Extend the existing gallery composition with open/close elements and bind those typed elements:** reuses the single DOM lookup boundary and keeps event wiring independently testable. **Selected recommendation.**
3. **Move all gallery state and camera logic into a new controller:** too broad for Issue #260 and risks coupling UI binding to Three.js runtime behavior.

## Design
- Extend `CharacterGalleryPanelElements` (or introduce a narrowly named control-elements interface alongside it) to include the gallery open and close buttons.
- Add `src/ui/character-gallery/controls.ts` exporting `bindCharacterGalleryControls(elements, actions)`. The actions are callbacks for selecting a character ID, selecting a view, selecting a motion, opening the gallery, and closing the gallery.
- Register click listeners on the provided elements only. Return `{ dispose }`; calling dispose more than once is safe and removes all registered listeners.
- Keep the existing casts and callback semantics at the integration boundary unless tests demonstrate a safe typed alternative. The binding module must not import Three.js or game state.
- In `main.ts`, pass the existing gallery handlers to the binding and register its disposer with `worldLifecycle`. Opening/closing focus behavior remains inside the existing callbacks.
- Tests exercise real event dispatch on lightweight DOM elements and verify each callback receives the exact selected value, and that disposed listeners no longer fire.

## Constraints
- Follow `docs/AI_OUTPUT_VERIFICATION.md`, existing Vitest conventions, and the project's Superpowers TDD workflow.
- No local checkout or local test execution is assumed; use GitHub Actions evidence and report physical iPhone Safari verification as outstanding unless actually performed.
- Preserve the current mobile-first behavior and existing public data attributes.
