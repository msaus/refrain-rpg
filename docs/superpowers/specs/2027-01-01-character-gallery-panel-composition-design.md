# Character Gallery Panel Composition Design

## Intent
Complete the character gallery's DOM composition boundary by resolving the panel root, geometry elements, and focus target through the existing gallery composition root. Keep gallery state and interaction orchestration in their current owners.

## Goals
- Resolve `#character-gallery`, its `.character-gallery-toolbar`, and its `.character-gallery-panel` once through `createCharacterGalleryUiComposition`.
- Resolve `#character-gallery-view-front` as the existing focus target.
- Expose exact typed element references to `main.ts`.
- Preserve current geometry calculations, focus timing, visibility, and camera behavior.

## Non-goals
- Do not move gallery state, open/close decisions, camera framing, animation, or layout calculations into composition.
- Do not change markup, CSS, accessibility, focus order, or user-visible behavior.
- Do not add a generic DOM composition framework.

## Approaches
1. **Keep querying the panel from `main.ts`:** rejected because the gallery composition root already owns the gallery DOM contract and the remaining queries duplicate that responsibility.
2. **Extend `createCharacterGalleryUiComposition` with the root, toolbar, panel, and focus target:** selected. This is a narrow extension of the existing composition contract.
3. **Create a new gallery controller that owns geometry and focus:** rejected because it would move behavior and timing out of the current runtime without a demonstrated need.

## Design
- Extend the existing composition return type with required `panel`, `toolbar`, `contentPanel`, and `viewFrontButton` references.
- Resolve `#character-gallery` first, then resolve the toolbar and content panel relative to that root to preserve the current scoping behavior.
- Resolve `#character-gallery-view-front` through the document composition root.
- Reuse the existing `required` helper: missing required gallery markup throws a selector-specific error during composition.
- Replace `main.ts` lookups with the exact composed references. Keep `getBoundingClientRect`, geometry math, `.hidden` changes, and `.focus()` calls in their current runtime functions.

## Constraints
- Implementation is queued behind Issue #262 and the current shared composition slices; rebase on latest main before implementation.
- Follow Superpowers TDD: tests first, observed RED in GitHub Actions, then minimum production change.
- Inspect all gallery selectors in source, tests, fixtures, mocks, snapshots, exports, and E2E tests.
- Verify exact-head CI; do not claim local execution or physical iPhone Safari verification.
