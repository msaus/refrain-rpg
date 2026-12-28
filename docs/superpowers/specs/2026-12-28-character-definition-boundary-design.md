# Character Definition Boundary Design

Date: 2026-12-28
Status: Proposed; implementation is gated on PR #133 merging.

## Intent
Move the existing playable-character design catalogue and villager appearance catalogue behind a small Character feature entry point. Preserve every current value and runtime consumer. This is a behavior-preserving source move, not a character redesign or runtime rewrite.

## Current findings
- `src/game/character-designs.ts` exports `CharacterDesignId`, `CharacterDesign`, `CHARACTER_DESIGNS`, and `PLAYABLE_CHARACTER_ORDER`; it contains seven playable-character definitions.
- `src/game/villager-appearances.ts` exports `VillagerProp`, `VillagerAppearance`, and `VILLAGER_APPEARANCES`; it contains eight NPC appearance definitions.
- Both modules are pure TypeScript data with no runtime imports. `src/main.ts` imports both directly.
- `character-motion.ts`, `party-models.ts`, and `external-character-runtime.ts` use Three.js/rendering/runtime concerns and are out of scope.

## Goals
- Establish `src/game/character/index.ts` as the stable public entry point.
- Preserve all exported names, types, literal data, order, and runtime behavior.
- Extend architecture tests to enforce pure-module dependencies and prevent external deep imports.
- Keep the migration small and separate from Three.js character runtime work.

## Non-goals
- No changes to character appearances, canonical Leon, GLB/VRM assets, animation clips, normalization, grounding, fallback, asset URLs, or resource ownership.
- No movement of character-motion, party-models, character-component, or external-character-runtime.
- No new DDD layers, entities, repositories, value objects, dependencies, or runtime abstractions.
- No Tailwind, UI, gameplay, save-data, or world changes.

## Approaches considered
1. **Feature entry point with two focused definition modules (recommended):** move to `src/game/character/designs.ts` and `src/game/character/villager-appearances.ts`; re-export the current API from `src/game/character/index.ts`. This gives one stable boundary while keeping the catalogues distinct.
2. **One combined catalogue file:** fewer paths, but combines playable cast design and NPC appearance configuration and obscures ownership.
3. **Move the full character runtime now:** rejected because Three.js, GLTF, animation, and asset-lifecycle ownership are higher risk and unrelated to a pure data move.

## Design
- Preserve each module's declarations and data byte-for-byte where practical; change only paths and import specifiers.
- Add explicit re-exports for the seven existing public symbols from `src/game/character/index.ts`.
- Update `src/main.ts` to import from `./game/character`.
- Extend `src/architecture/dependency-boundaries.test.ts` with Character pure-module paths, a feature entrypoint, and fixtures proving external deep imports are rejected and the public entrypoint resolves.
- Do not change runtime code or catalogue records.

## Constraints and acceptance
- Preserve the seven playable IDs and `PLAYABLE_CHARACTER_ORDER` exactly.
- Preserve all eight villager IDs and all appearance values exactly.
- Keep all seven existing exports/types available through the public entry point.
- Pure definition modules must not import Three.js, DOM/browser globals, GLTF loaders, or infrastructure.
- External consumers must not deep-import `src/game/character/*`.
- No dependency, generated asset, manifest, or save-data change.
- Typecheck, unit tests, build, Chromium desktop, WebKit mobile, and required CI pass.
- Implementation begins only after PR #133 merges and main is rechecked.
