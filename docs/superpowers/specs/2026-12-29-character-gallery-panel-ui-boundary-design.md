# Character Gallery Panel UI Boundary Design

Date: 2026-12-29
Issue: #154

## Intent

Extract the character gallery's DOM presentation from `src/main.ts` into `src/ui/character-gallery-panel.ts`, following the dialogue panel boundary established by PR #147.

## Current behavior

`updateGalleryStatus()` currently writes selected character name and role, model loading/failure status, static-model note visibility, and `disabled` / `aria-pressed` state for motion, character, and view buttons. It also derives some presentation inputs from runtime state and animation controllers.

## Goals

- Move DOM writes into a focused UI renderer with injected element references.
- Keep the UI module independent from Three.js, camera-controls, scene state, asset loading, and animation controller implementations.
- Keep state ownership and derivation in `src/main.ts`; pass already-derived presentation values to the renderer.
- Preserve exact HTML/CSS, IDs, selectors, button order, accessibility attributes, and user-visible wording.
- Add contract tests and an architecture assertion preventing gallery panel DOM writes from returning to `main.ts`.

## Design

Export a renderer accepting a presentation object (selected character ID/name/role, status text, static-note visibility, selected view, selected motion, and available motion IDs) and injected references for the name/role/status/static-note elements and the motion/character/view buttons. Button references carry their stable IDs rather than requiring the UI module to query the document.

The renderer only updates `textContent`, `hidden`, `disabled`, and `aria-pressed`. It does not query the DOM, attach event handlers, import game modules, or calculate asset/animation state.

`main.ts` retains all gallery state, derives loading and motion availability from existing actor/animator state, gathers the current DOM elements, and calls the renderer. Selection, asset loading, animation playback, camera framing, scene visibility, transform save/restore, and event wiring remain untouched.

## Non-goals

- No changes to gallery HTML/CSS, IDs, labels, layout, or accessibility semantics.
- No changes to 3D scene, CameraControls, camera framing, GLBs, character definitions, gameplay transforms, or model normalization.
- No DDD-wide folder migration in this task.

## Acceptance criteria

- Renderer contract tests cover selected labels/status, static note visibility, motion disabled and pressed state, character pressed state, and view pressed state.
- Tests demonstrate intended RED before implementation and GREEN afterward.
- An architecture test confirms `main.ts` delegates gallery panel DOM presentation and no longer writes the extracted panel fields/attributes directly.
- Existing unit tests, typecheck, build, E2E, and asset checks remain enabled and pass on the exact PR head.
- No local or physical iPhone Safari verification is claimed unless actually performed.
