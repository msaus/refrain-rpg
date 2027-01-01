# Character Gallery UI Composition Design

Date: 2027-01-01
Issue: #258

## Intent
Continue Phase 5 UI/composition separation by extracting the character gallery panel's DOM element lookup into `src/app/composition/create-character-gallery-ui.ts`. This removes repeated selector work from `src/main.ts:updateGalleryStatus()` while keeping runtime state and behavior in their existing owners.

## Current behavior
- `src/main.ts` derives selected character identity, load state, and available animation motions in `updateGalleryStatus()`.
- The function currently queries the selected name, role, load-status and static-note elements, plus the character, view and motion button groups, on every refresh.
- `src/ui/character-gallery/panel.ts` already owns the pure presentation renderer. It accepts `CharacterGalleryPanelPresentation` and injected `CharacterGalleryPanelElements`, then updates text, hidden, disabled and `aria-pressed` only.
- Gallery event handlers, camera/scene state and asset/animation loading remain in main.

## Goals
- Resolve existing panel element references once through a small app composition factory.
- Return the existing `CharacterGalleryPanelElements` type from `src/ui/character-gallery/panel.ts`; do not duplicate its interface.
- Preserve DOM order for all three button groups and the exact existing selectors.
- Keep state derivation and the call to `renderCharacterGalleryPanel` in main, with the same presentation values.
- Add focused factory tests and an architecture assertion for the new composition boundary.

## Approaches
1. **App composition factory (recommended):** a factory receives a `Document`-like root and returns typed panel element references. This centralizes DOM wiring in `src/app/composition`, matches PR #257, and keeps the existing UI renderer unchanged.
2. **Move lookup into the UI renderer:** this would make a UI feature query global DOM and blur the existing injected-element boundary; reject.
3. **Keep querying in main:** no additional module or tests, but repeated lookup and UI wiring remain coupled to the large bootstrap file; reject.

## Design
Export `createCharacterGalleryUiComposition(root: CharacterGalleryUiCompositionRoot = document): CharacterGalleryPanelElements`. The root contract exposes `querySelector` and `querySelectorAll` with the DOM generic overloads needed by the existing selectors. Resolve:
- `#character-gallery-selected-name`
- `#character-gallery-selected-role`
- `#character-gallery-load-status`
- `#character-gallery-static-note`
- `[data-gallery-motion]`, mapping `dataset.galleryMotion` to `motion`
- `[data-gallery-character]`, mapping `dataset.galleryCharacter` to `characterId`
- `[data-gallery-view]`, mapping `dataset.galleryView` to `view`

Keep existing selector semantics and document order. No event listeners are attached by the factory. Main creates the composition once and passes it to the existing renderer. The gallery toolbar and panel shell references used by camera and open/close behavior stay in main.

## Constraints and non-goals
- No HTML/CSS, selector, DOM ID, wording, ordering, interaction, accessibility, game-state, asset-loading, animation, camera, scene or Three.js lifecycle changes.
- Do not move `renderCharacterGalleryPanel` or derive game state in the composition factory.
- Do not include Tailwind work or broader folder migration.
- Use GitHub MCP; no local test execution claims. Physical iPhone Safari is not covered by CI.

## Acceptance criteria
- Tests verify the exact selectors are queried once and that element arrays preserve document order and data values.
- Missing/empty query results follow an explicit, type-safe behavior consistent with the existing non-null gallery markup contract; the factory must fail with a descriptive error rather than later failing inside the renderer.
- Main performs no repeated gallery panel selector queries inside `updateGalleryStatus()`.
- Existing renderer behavior and all existing gallery interactions remain unchanged.
- Exact-head CI passes all required checks; review findings are resolved before merge.