# Character Leon Fallback Model Boundary Design

Date: 2026-12-29
Issue: #156
Parent tracker: #125

## Intent

Complete the existing Character feature boundary by colocating the canonical Leon fallback model implementation with `src/game/character/party-models.ts`, its only verified production consumer.

## Current behavior

`src/game/character/party-models.ts` imports `createLeonV2Protagonist` from `../leon-v2-protagonist`. The model is an internal implementation detail used to construct Leon's party presentation. `main.ts` imports `createPartyModel` from the Character public entry point and does not import the fallback constructor directly. Existing party-model tests already exercise Leon's authored signature geometry.

## Approaches

1. **Move the implementation into Character (selected).** Move the file unchanged to `src/game/character/leon-v2-protagonist.ts` and update the internal import to `./leon-v2-protagonist`. This makes the implementation live beside its owner and keeps the helper private to the feature.
2. **Export the helper from the Character entry point but leave the file at the game root.** Rejected because the feature would still depend on an implementation outside its ownership folder and the public API would expose an internal construction detail.
3. **Create a shared character-models or presentation layer.** Rejected because only the Character feature consumes this fallback, so a new shared layer would add no real reuse.

## Goals

- Keep the canonical Leon fallback model within the Character feature folder.
- Keep the implementation byte-for-byte identical.
- Keep the constructor internal; preserve the public Character API.
- Add an architecture regression test that verifies the import resolves inside the Character folder.
- Preserve existing party-model behavior and all authored geometry, names, materials, pivots, proportions, and equipment.

## Non-goals

- Do not move `mechanic-protagonist.ts` or any other legacy model without verified consumers and an ownership decision.
- Do not change model design, geometry, materials, animations, GLBs, normalization, grounding, gameplay transforms, asset lifecycle, or public exports.
- Do not create new DDD layers or shared abstractions.

## Acceptance criteria

- A test-first architecture assertion fails on the current parent-folder import and passes after the move.
- Existing Character party-model tests continue to validate Leon's signature parts and all seven character models.
- Typecheck, all unit tests, build, asset validation, relevant Chromium/WebKit E2E, and exact-head CI pass.
- No local test or physical iPhone Safari verification is claimed unless actually run.
