# Local Game Save Persistence Feature Boundary Implementation Plan

> Execute in order using Superpowers TDD and verification-before-completion.

**Goal:** Place the existing local game save storage adapter behind a focused Persistence feature entry point with no behavior changes.

**Architecture:** The subfeature owns only storage-key selection, serialization write, and raw save reads. Application composition/UI remains responsible for localStorage access injection, read/deserialization error handling, save UI, and game-state coordination.

**Spec:** `docs/superpowers/specs/2027-01-01-local-game-save-feature-design.md`

## Global constraints
- Preserve key `refrain-ch1`, serializer call, return values, exception boundaries, and public types.
- Keep `main.ts` import specifier unchanged; directory resolution should select the new index after root-file deletion.
- Do not edit `src/architecture/dependency-boundaries.test.ts` until PR #315 merges.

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
1. Preserve the implementation Git blob SHA exactly.
2. Test file changes only its relative import to `./index`.
3. Delete the legacy root-level source and test; verify Git detects renames.
4. Keep main import unchanged and verify TypeScript resolves it to the new directory index.

## Task 3 — Architecture and verification
1. After PR #315 integrates, add the Persistence public-entry assertion to the shared architecture tests.
2. Verify all existing storage tests, including write failures, blocked storage, empty/missing read, and propagated getItem error.
3. Run exact-head typecheck, full unit suite, production build and relevant CI.
4. Verify exact-head Cloudflare Preview.
5. Perform self-review Critical / Important / Minor; resolve valid review threads.
6. Update Issue #319 and parent Issue #125 with exact evidence.

## Completion criteria
- One public local-game-save feature entry point.
- No direct imports of the implementation module.
- Existing save key, payload, return behavior and error boundary unchanged.
- No extra repository/service abstraction.
