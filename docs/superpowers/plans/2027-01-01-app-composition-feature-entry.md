# App Composition Feature Entry Implementation Plan

> Follow Superpowers writing-plans, test-driven-development, systematic-debugging, and verification-before-completion.

**Goal:** Expose the two existing application UI DOM composition helpers through one public entry point without changing behavior.

**Architecture:** src/app/composition/ owns assembling existing UI feature element bundles from the application's static DOM. UI features retain rendering and interaction ownership; main.ts remains the composition root.

**Spec:** docs/superpowers/specs/2027-01-01-app-composition-feature-entry-design.md

## Global constraints

- Preserve DOM selectors/IDs, lookup order, validation, error messages, data mapping, and returned object shape.
- Keep both implementation modules unchanged.
- Do not move rendering, event handling, or UI feature ownership.
- No service/container/DI framework or new dependencies.
- After PR #316 merged, this branch incorporated the latest main architecture test; the Composition feature registry and public-entry assertions are included in this PR.

## Task 1 — Public entry contract (TDD RED)

Files:
- src/app/composition/create-game-ui.test.ts
- src/app/composition/create-character-gallery-ui.test.ts

Steps:
1. Change function imports to ./index.
2. Import/use GameUiComposition and GameUiCompositionRoot via ./index in the game UI test.
3. Import/use CharacterGalleryUiCompositionRoot via ./index in the gallery test.
4. Do not add a barrel or modify production source.
5. Confirm exact-head CI reports only the expected TS2307 missing ./index.

## Task 2 — Public entry implementation (GREEN)

Files:
- Add src/app/composition/index.ts.
- Update src/main.ts to replace the two implementation imports with one ./app/composition import.

Steps:
1. Export createGameUiComposition, GameUiComposition, and GameUiCompositionRoot.
2. Export createCharacterGalleryUiComposition and CharacterGalleryUiCompositionRoot.
3. Keep both implementation modules byte-for-byte unchanged.
4. Preserve all call sites and composition ordering in main.ts.
5. Verify the two tests compile and run through the public entry.

## Task 3 — Verification and review

1. Search for direct imports of the two implementation filenames; external consumers should use the public entry.
2. Verify focused tests, typecheck, full unit suite, production build, and exact-head E2E/visual CI.
3. Verify exact-head Cloudflare Preview.
4. Self-review Critical / Important / Minor; validate review comments and resolve fixed threads.
5. The Composition public-entry architecture assertion is included here: register app/composition/index.ts and verify main.ts imports through ./app/composition. Keep the shared assertion synchronized when later DDD slices merge.
6. Update Issue #325 and parent Issue #125 with exact evidence.

## Completion criteria

- main.ts imports both helpers from ./app/composition.
- Focused tests import from ./index and use the exported interfaces.
- Public entry exports only the existing APIs/types.
- The two implementation blobs remain unchanged.
- Exact-head required CI and Preview pass; no unresolved valid review threads remain.
- main.ts retains the already-integrated ./app/battle and ./app/bootstrap public imports.
