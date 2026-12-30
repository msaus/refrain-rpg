# Character Runtime Boundary Design

## Intent
Place character-specific runtime APIs inside the Character feature and make `src/game/character/index.ts` their public entrypoint. This continues the existing feature-boundary migration without changing game behavior.

## Current state
`src/game/character/` already owns character designs, motion rules, the visual `CharacterComponent`, party model definitions, and model normalization. The remaining `src/game/external-character-runtime.ts` owns character GLTF loading, cloned GPU-resource ownership, animation controllers, late-load cleanup, and character scene lifecycle registration. `src/main.ts` imports that root-level module directly. Its dedicated test is `src/game/external-character-runtime.test.ts`.

The runtime depends on shared `AssetManager` helpers and `SceneLifecycle`; those remain shared infrastructure. The generated asset manifest `character-assets.generated.ts` also remains where it is unless the complete reference inventory demonstrates a direct feature-boundary reason to move it.

## Approaches
1. Move only the runtime file: smallest diff, but leaves the test and imports split across the old boundary.
2. Move runtime and focused test into `src/game/character/`, export runtime APIs through `character/index.ts`, and update consumers: selected because it completes one cohesive ownership boundary without changing internals.
3. Split loading, animation, and disposal into multiple modules: potentially useful later, but expands the migration and introduces avoidable behavior risk.

## Goals
- Character-specific runtime implementation and tests live under `src/game/character/`.
- Consumers outside the feature import through `./game/character`.
- Dependency-boundary tests guard the public entrypoint.
- Existing behavior and shared infrastructure ownership remain unchanged.

## Non-goals
No redesign of GLTF loading, animation, caching, resource disposal, scene lifecycle, gameplay, character assets, CSS, or dependencies. No broad decomposition.

## Constraints and implementation choices
- Preserve exported names and signatures.
- Preserve runtime asset paths and generated manifest location.
- Keep `AssetManager` and `SceneLifecycle` shared.
- Move tests, update all imports, and search for stale paths, fixtures, mocks, type references, and configuration references.
- Use TDD: establish a failing boundary assertion before production relocation; verify RED and GREEN through the existing CI workflow.

## Acceptance
No production or test reference remains to the old root runtime path; main consumes runtime exports from the Character entrypoint; Character tests, full CI, typecheck, and build pass on the exact PR head; no valid unresolved review findings remain.
