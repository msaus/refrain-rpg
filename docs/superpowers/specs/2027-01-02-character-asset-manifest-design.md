# Character Asset Manifest Design

Date: 2027-01-02
Issue: #348

## Intent

Make the Character feature the single public owner of character asset classification metadata. The generated manifest is character-specific data, but it currently lives beside the Character feature and is imported directly by the application composition root. Moving it inside the feature removes that split ownership without changing which assets load or how they load.

## Current state

- `scripts/generate-character-assets-manifest.mjs` scans the seven party GLB paths and writes `src/game/character-assets.generated.ts`.
- The generated module contains `RIGGED_CHARACTER_ASSETS`, `STATIC_CHARACTER_ASSETS`, `isStaticCharacterAsset`, and `isBundledCharacterAsset`.
- It imports `CharacterDesignId` through the Character barrel even though the generated module is outside the feature folder.
- `src/main.ts` imports Character runtime/design APIs from `./game/character`, then imports the two manifest predicates separately from `./game/character-assets.generated`.
- No other production consumer or generated-manifest test imports the root-level file.

## Selected design

Move the generated module to `src/game/character/assets.generated.ts`. Keep the Node generator in `scripts/`, change its output path, and make the generated file import `CharacterDesignId` from `./designs`. Re-export the arrays and predicates from `src/game/character/index.ts`; `main.ts` then imports all Character APIs from the existing public entry point.

The generated data, predicate implementations, ID order, source GLB paths, and asset-existence detection remain unchanged.

## Approaches considered

1. **Move the generated output into Character and publish it through the existing barrel — selected.** This aligns ownership, keeps one generated source, and lets the application use one stable Character API.
2. Keep the file at the game root and add a forwarding export from Character — rejected because the root-level generated module would remain a second implementation surface and the feature would not own its own asset metadata.
3. Merge generated IDs into `designs.ts` — rejected because the file is generated from physical asset availability while character design metadata is authored source; combining them would make the generator overwrite authored domain definitions.

## Goals

- Keep generated asset classification under `src/game/character/`.
- Route the application import through `src/game/character/index.ts`.
- Keep the generator reproducible and ensure its generated relative type import resolves.
- Add behavior-focused tests for the public Character manifest contract.

## Non-goals

- No GLB/GLTF changes, regeneration of models, asset renaming, animation changes, or asset loading changes.
- No changes to character definitions, playable-character order, fallback logic, or asset validation rules.
- No new abstraction, dependency, runtime service, or compatibility re-export at the old path.
- No changes to Party ownership or the shared AssetManager.

## Constraints

- Preserve the current rigged/static ID lists and their authored order.
- Preserve the current `isStaticCharacterAsset` and `isBundledCharacterAsset` semantics.
- Generator output must remain a UTF-8 TypeScript source file with the existing generated-file header.
- Production consumers outside Character must not deep-import `assets.generated.ts`.

## Verification

1. RED: add Character public-entry tests importing the manifest constants and predicates; confirm they fail because the public barrel does not yet export them.
2. GREEN: move the generated module, update the generator output path and local type import, re-export all four symbols, and switch `main.ts` to the Character barrel.
3. Run typecheck, complete unit suite, production build, character asset validation, and exact-head CI.
4. Inspect the diff for stale references to `character-assets.generated`, compare generated lists and predicate bodies, and verify the old file path is absent.
5. Keep the PR Draft until exact-head CI, Preview and review gates are clear.

## Review focus

- Generator path: does running the script create `src/game/character/assets.generated.ts` and not recreate the old root file?
- Type ownership: does the generated module import `CharacterDesignId` from `./designs`, avoiding a barrel cycle?
- Public API: are all four manifest exports available through `./game/character`?
- Asset contract: are the current rigged/static IDs and classification results preserved?
- Import graph: does any production code still refer to the old root-level path?
