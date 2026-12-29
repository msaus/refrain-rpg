# Character Model Bounds Boundary Design

## Intent
Move character-specific model measurement and normalization behind the Character feature boundary. This clarifies ownership while preserving every existing runtime result, especially skinned-mesh bounds, model scale, centering, and rendered feet at ground level.

## Goals
- Place `getCharacterModelBounds`, `CharacterNormalizationResult`, and `normalizeCharacterModel` in `src/game/character/model-bounds.ts`.
- Expose the character APIs through `src/game/character/index.ts`.
- Keep `getStaticModelBounds` in `src/game/model-bounds.ts` as shared Three.js model utility.
- Move character-specific tests beside the Character implementation and keep static-bounds tests in the shared module.
- Update all consumers and prove no stale imports remain.

## Non-goals
- No changes to normalization formulas, validation, bounds traversal semantics, target heights, model assets, animations, scene lifecycle, or grounding behavior.
- No package/dependency changes or unrelated DDD migration.

## Constraints
- Preserve the current implementation of `getCharacterModelBounds` and `normalizeCharacterModel` byte-for-byte apart from module placement/imports unless a test-proven compile adjustment is required.
- Preserve `getStaticModelBounds` behavior and its shared ownership.
- Move related tests with the implementation; move shared static-bounds coverage to the shared test file.
- Include Issue #168 in the branch/PR relationship and PR body (`Closes #168`).

## Approaches
1. **Move only character-specific APIs (selected):** leave static bounds in the shared module and move the character APIs/tests into Character. This is the smallest ownership-correct slice and avoids changing shared callers.
2. Extract a generic bounds utility module for both static and character bounds. This would broaden the change and add another abstraction without a demonstrated second consumer, so it is not selected.

## Design
- New `src/game/character/model-bounds.ts` owns character-aware bounds traversal, skinned vertex evaluation, and the normalization contract.
- `src/game/character/index.ts` re-exports the public functions and result type.
- `src/game/model-bounds.ts` retains only `getStaticModelBounds` and its private visibility traversal.
- `src/game/character/model-bounds.test.ts` owns skinned bounds and normalization tests. It may import `getStaticModelBounds` from the shared module for comparison assertions.
- `src/game/model-bounds.test.ts` owns shared static-bounds tests, including hidden hierarchy behavior.
- `src/main.ts` imports Character APIs from `./game/character` and static bounds from `./game/model-bounds`.
- `src/game/external-character-runtime.ts` imports `normalizeCharacterModel` from its existing Character public entry point.

## Acceptance
- Existing character normalization/bounds assertions pass unchanged in meaning.
- Static bounds tests pass.
- Typecheck, unit tests, production build, and exact-head CI pass.
- Search confirms no character-specific API is imported from `src/game/model-bounds.ts`.
- Review finds no behavior or unrelated file changes.
