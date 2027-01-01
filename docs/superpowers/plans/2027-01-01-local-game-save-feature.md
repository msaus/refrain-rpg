# Local Game Save Persistence Feature Boundary Implementation Plan

> Execute in order using Superpowers TDD and verification-before-completion.

**Goal:** Place the existing local game save storage adapter behind a focused Persistence feature entry point with no behavior changes.

**Architecture:** The subfeature owns only storage-key selection, serialization write, and raw save reads. Application composition/UI remains responsible for localStorage access injection, read/deserialization error handling, save UI, and game-state coordination.

**Spec:** `docs/superpowers/specs/2027-01-01-local-game-save-feature-design.md`

## Global constraints
- Preserve key `refrain-ch1`, serializer call, return values, exception boundaries, and public types.
- Keep `main.ts` import specifier unchanged; directory resolution should select the new index after root-file deletion.
- PR #326 has merged; add the Persistence feature registration and assertions in this PR, but do not overlap with PR #330's later World nested-entry work.

## Task 1 — TDD RED
Files:
- `src/app/persistence/local-game-save.test.ts`

Steps:
1. Change test import to `./index`.
2. Do not modify production source.
3. Run CI and confirm expected TS2307 for missing local-game-save/index.ts.

## Task 2 — GREEN
Files:
- Move `src/app/persistence/local-game-save.ts` to `src/app/persistence/local-game-save/local-game-save.ts`.
- Move its focused test into the same folder.
- Add `index.ts` exporting the existing key, interface and two functions.

Steps:
1. Preserve the implementation body and storage behavior; adjust only the `GameState` / `serializeState` import depth required by the nested directory.
2. Preserve all test cases and assertions; update the `INITIAL_STATE` import depth and import the production API from `./index`.
3. Delete the legacy root-level source and test; verify Git detects high-similarity renames and no caller remains on the old path.
4. Keep main import unchanged and verify TypeScript resolves it to the new directory index.

## Task 3 — Architecture and verification
1. PR #326's Composition guard has integrated. The RED Persistence public-entry assertion was verified in run #53183597490; add the featureEntrypoints registration without changing the failing test.
2. Verify all existing storage tests, including write failures, blocked storage, empty/missing read, and propagated getItem error; verify main resolves the same import specifier to the nested index.
3. Run exact-head typecheck, full unit suite, production build and relevant CI.
4. Verify exact-head Cloudflare Preview.
5. Perform self-review Critical / Important / Minor; resolve valid review threads.
6. Update Issue #319 and parent Issue #125 with exact evidence.

## Completion criteria
- One public local-game-save feature entry point.
- No direct imports of the implementation module.
- Existing save key, payload, return behavior and error boundary unchanged.
- No extra repository/service abstraction.


## Execution evidence (2027-01-01)

- TDD RED: test-only HEAD `3ac3ce6d57b3f959672a4bdab1cc45ddadfa55fd`, Actions run #53153419450. Typecheck failed as expected with `TS2307 Cannot find module './index'` in the root-level focused test. No production source was changed at that RED checkpoint.
- GREEN structure: moved adapter and tests into `src/app/persistence/local-game-save/`, added a narrow public `index.ts`, and kept the `main.ts` import specifier unchanged.
- Because both moved files are one directory deeper, only their relative imports to `src/game/state` changed from `../../game/state` to `../../../game/state`; all save/read logic and assertions remain unchanged. GitHub's PR diff recognizes both files as renames with 93% similarity.
- Exact-head CI run #53155537156 on HEAD `360f9589e808fbf195dd234af853210602387969` completed successfully: Detect Changes and TypeScript/unit/production build passed; Playwright runtime, E2E, and visual jobs were correctly skipped by the path filter for this Persistence-only refactor.
- Exact-head Cloudflare Preview run #53155998040 deployed `preview-dist-320` for this same HEAD at https://refrain-rpg-pr-320.mspipi.workers.dev.
- Review comment #5117122011 about test import-depth documentation was corrected and its thread resolved.


## Parallel branch synchronization (2027-01-02)
- Main baseline includes merged PR #316 and PR #328; sync merge commit is `02ff2de1678651c4e46f30144df2187a2f9aa9db`.
- Compare against current main shows exactly the five intended Persistence paths (two docs, one public index, and the implementation/test rename files); no unrelated source is part of this PR diff.
- The review's earlier plan/spec path-depth comment (#5117122011) is corrected and resolved.
- PR #326 is the current owner of `src/architecture/dependency-boundaries.test.ts`; add the Persistence feature registration and main import assertion after #326 merges, before closing this PR.


## TDD execution evidence (2027-01-02)
- Main sync includes PR #326 at `c256526820b40394e0e5621110d593c712d6bbaf`.
- Initial sync checkpoint `8679779ab5fe59d6fff187b2d7fa611220cd9d25` incorrectly retained the legacy root-level source/test. Exact CI #53183272969 detected that the import still resolved to `local-game-save.ts`; fixed by deleting both old paths in `d27b48db177e3651a556bd25859299db25ede420`.
- Corrected RED run #53183597490 then failed only at the missing `featureEntrypoints` registration; `resolveModule()` already resolved the main import to the new nested `index.ts`. 442/443 tests passed.
- GREEN step adds the feature registration and keeps the RED assertions unchanged.
