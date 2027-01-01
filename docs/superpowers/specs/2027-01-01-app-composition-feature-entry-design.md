# App Composition Feature Entry Design

Date: 2027-01-01
Issue: #325
Parent: #125

## Intent

Expose the current application UI DOM-composition functions through one stable feature entry. Composition owns resolving the existing DOM contract and assembling typed element bundles; UI feature modules continue to own rendering and interaction behavior, while main.ts remains the composition root.

## Current state

- src/app/composition/create-game-ui.ts resolves game UI DOM elements, preserves required/optional element behavior, and composes existing Narrative, Battle, Camera Zoom, Save/Load, HUD, MessageToast, and Game Controls feature APIs.
- src/app/composition/create-character-gallery-ui.ts resolves gallery panel DOM elements and maps the existing motion/character/view button data attributes.
- Each helper has a focused test suite.
- src/main.ts is the only known external consumer and imports both implementation files directly.

## Approaches considered

1. Add src/app/composition/index.ts — selected. Export the two current composition functions and their root/result interfaces. Route the two focused tests and main.ts through this stable entry. This is a narrow public boundary with no implementation changes.
2. Move DOM lookup into each UI feature — rejected. The two composers assemble multiple UI feature element contracts and bridge the static application DOM to those APIs; relocating them would duplicate composition or make UI features own app-level markup.
3. Introduce a generic DOM resolver/service/container — rejected. Existing functions already encapsulate lookup and validation without mutable state or resources, so another abstraction adds no value.

## Goals

- Add one public application Composition entry.
- Make main.ts depend on ./app/composition.
- Make both focused test files import the public ./index.
- Expose the existing function and root/result types without changing runtime behavior.

## Non-goals

- Do not move DOM lookup, rendering, UI event handling, or Three.js ownership into a new layer.
- Do not change IDs, selectors, lookup order, required/optional policies, error messages, data mapping, or result object shape.
- Do not add services, dependency containers, dependencies, or generic frameworks.
- Do not modify the shared architecture test while PR #316 is active. After #316 integrated, add the Composition registration and public-entry assertions in this PR.

## Behavior invariants

- Game UI resolution keeps the same DOM ID lookup sequence and same optional/required element policy.
- Required buttons remain runtime-validated as buttons; [data-dir] elements remain validated as buttons.
- Missing required elements throw the same selector-bearing errors.
- Optional save/load and panel elements remain null when absent.
- Gallery element selection order and button mapping order remain unchanged.
- Gallery data attributes still reject missing/blank values with the same index-specific error.
- UI rendering and behavior stay in the existing UI features.

## Verification

Use TDD: point both focused test modules to ./index; use GameUiComposition, GameUiCompositionRoot, and CharacterGalleryUiCompositionRoot through the public contract before creating the barrel; capture only the expected missing-module TS2307. Then add a minimal index and update the two main.ts imports into one ./app/composition import. Run focused tests, typecheck, full unit suite, production build, and exact-head Actions including E2E/visual checks because main.ts changes. Register `src/app/composition/index.ts` in `featureEntrypoints` and assert `main.ts` resolves `./app/composition` to that index. Keep existing `./app/battle` and `./app/bootstrap` public imports intact. Self-review Critical / Important / Minor and resolve valid comments.

No local execution or physical iPhone Safari verification is claimed.
