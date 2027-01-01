# Local Game Save Persistence Feature Boundary Design

Date: 2027-01-01
Issue: #319
Parent: #125

## Intent

Place the existing local-game-save storage adapter and its focused tests behind one Persistence feature entry point. This is a structural boundary refactor only; save data and error behavior remain unchanged.

## Current state

- `src/app/persistence/local-game-save.ts` defines the established storage key, storage interface, save operation, and raw read operation.
- `src/app/persistence/local-game-save.test.ts` verifies the save key/payload, storage write and access failures, missing/empty reads, and read exception propagation.
- `src/main.ts` is the sole external consumer. It imports `readGameSave` and `saveGameState` through `./app/persistence/local-game-save`.
- Persistence currently has no folder-level public index.

## Selected design

- Move source to `src/app/persistence/local-game-save/local-game-save.ts`.
- Move focused test to `src/app/persistence/local-game-save/local-game-save.test.ts`.
- Add `src/app/persistence/local-game-save/index.ts` exporting `GAME_SAVE_STORAGE_KEY`, `GameSaveStorage`, `readGameSave`, and `saveGameState`.
- Keep the `main.ts` import specifier unchanged; after deleting the root file it resolves to the same-named folder's `index.ts`.
- Change the focused test adapter import from `./local-game-save` to `./index` and update its `INITIAL_STATE` import from `../../game/state` to `../../../game/state` to account for the additional directory level.
- PR #316 has merged and PR #326 currently owns the shared architecture-test file while adding the Composition public-entry assertion. After #326 integrates, add the Persistence public-entry assertion in this PR's follow-up implementation step; do not edit the shared file concurrently.

## Ownership and behavior constraints

Persistence owns only storage-key selection, serialization write, and raw storage read. Preserve:
- key `refrain-ch1`;
- serialization via the existing `serializeState`;
- save returning `false` when storage access or write throws;
- raw read returning `null` for missing/empty strings;
- read storage exceptions propagating to the caller;
- the existing type contract for `GameSaveStorage`.

Keep JSON deserialization, validation, UI error messaging, autosave/button interaction, and state orchestration in their existing layers. No changes to save format, storage key, localStorage ownership, main runtime, dependencies, or abstractions.

## Alternatives considered

1. Group the adapter and tests beneath `local-game-save/` and add a narrow index — selected for a cohesive Persistence feature boundary and minimal change.
2. Put save/read behavior into a general persistence service or repository class — rejected because this module is already a small adapter and a new abstraction adds no value.
3. Move UI deserialization/error display into Persistence — rejected because the existing contract deliberately returns raw serialized data and lets the application decide how to handle it.

## Verification

Use TDD: change the focused test import to `./index` and verify the expected TS2307 RED in GitHub Actions before moving the production source. Then move the source/test, add the barrel, and keep main's import specifier unchanged. Preserve the source and test behavior. Since both files move one directory deeper, update their relative imports to `src/game/state` to `../../../game/state`; the test also targets the public `./index`. GitHub should recognize high-similarity renames. Confirm focused tests, typecheck, full unit suite, production build, and exact-head Preview. After PR #326's Composition architecture-test update integrates, add and verify the Persistence architecture boundary assertion in this PR before merge. Self-review Critical / Important / Minor and resolve valid review threads before merging.

No local execution or physical iPhone Safari verification is claimed.


## Parallel branch synchronization (2027-01-02)
- Main is now at `1546cbb30fab119456b1c7945502eacd93c979e1`, including merged PR #316 (House Interior Session) and PR #328 (World Props).
- Persistence branch sync merge commit: `02ff2de1678651c4e46f30144df2187a2f9aa9db`.
- Compared with current main, the branch contains only the five intended Persistence files; main's House Interior, Props, Battle and other feature updates are retained.
- PR #326 currently owns the shared architecture test. Persistence's architecture entry assertion will be added after #326 merges.
