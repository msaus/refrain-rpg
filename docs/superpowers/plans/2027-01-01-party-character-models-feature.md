# Party Character Models Feature Boundary Implementation Plan

> **For agentic workers:** Execute in sequence with Superpowers test-driven-development, debugging, and verification-before-completion workflows.

**Goal:** Rehome the existing Party-specific initial fallback model construction from Character to Party with no visual/runtime changes.

**Architecture:** Party owns initial roster fallback model construction and depends one-way on Character's public design/type and canonical Leon model APIs. Character retains definitions, canonical Leon, GLB loading/replacement, motion, normalization, and lifecycle.

**Tech Stack:** TypeScript, Three.js, Vitest, existing architecture-boundary tests, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-01-party-character-models-feature-design.md`

## Global constraints

- Preserve all existing fallback geometry, material, transform, naming, signature-part, root/userData, and locomotion-pivot values. Do not add primitive geometry; bundled GLB loading/replacement remains the final character asset path.
- Do not duplicate or relocate the canonical Leon fallback source.
- No GLB/VRM loading, animation, grounding, gameplay, or save changes.
- No artificial DDD layers, extra abstractions, or dependencies.
- PR #310 merged into main at `759c62064fd8b7c2ce727755bfbeb1be7c3ba201`. This branch is based on that main and includes the merged UI architecture boundaries.
- The shared architecture test changes below are now part of this Party slice; no other open PR owns the same file.

## Task 0 — Party-side test placement contract (test-only RED)

Files:
- Add `src/game/party/party-models.test.ts`
- Original test source before the Party move: `src/game/character/party-models.test.ts`

Steps:
1. Copy the focused Party model tests into the Party feature and change imports to Party's public index plus Character's public design types.
2. Do not change production source or the architecture boundary test.
3. Verify the expected RED: Party's public index does not yet export `createPartyModel`.
4. Record the RED run before production implementation.

## Task 0 RED evidence (2027-01-01)

- Test-only checkpoint HEAD: `ff3e180409d0fe6f04bcdafa9c1122d15de1fa52`; exact-head GitHub run #53148909895.
- The TypeScript/unit/build job failed at the intended missing Party API: `TS2305: Module './index' has no exported member 'createPartyModel'`. The related TS7006 implicit-any diagnostics arise because the imported factory has no type until the Party export is added.
- Vitest ran the relocated Party test file and all seven cases failed at the missing implementation export; the existing Character test file's seven cases still passed. This is the planned RED, not a regression in the existing builder.
- The docs-only follow-up head `de78186b7d3f2b61446191c287eb7656c35a924a` also confirms the same expected typecheck failure in run #53149042700.
- Production source and `src/architecture/dependency-boundaries.test.ts` remained unchanged at the original RED checkpoint. Implementation and the explicit architecture guard were added only after PR #310 merged.

## Task 1 — Public boundary enforcement (post-move architecture guard)

Files:
- Modify `src/architecture/dependency-boundaries.test.ts`
- Party implementation: `src/game/party/party-models.ts`
- Party tests: `src/game/party/party-models.test.ts`
- Public entries: `src/game/character/index.ts`, `src/game/party/index.ts`

Steps:
1. Confirm PR #310 merged and refresh current main/CI — completed.
2. Require `main.ts` to import `createPartyModel` from `./game/party` and assert Party's index exports the factory — added in the current regression guard.
3. Require Party implementation to import Character APIs through `../character` and reject Character deep imports — added.
4. Require Character's public index not to re-export `createPartyModel` and no Character production module to import Party — added.
5. Run the complete architecture/unit suite after this post-move guard. This is a regression-contract addition after the original RED/GREEN move, not a second TDD RED cycle.

## Task 2 — Move model builder and tests (GREEN; completed before final rebase)

Files:
- Move `src/game/character/party-models.ts` → `src/game/party/party-models.ts`
- Move `src/game/character/party-models.test.ts` → `src/game/party/party-models.test.ts`
- Update `src/game/character/index.ts`
- Update `src/game/party/index.ts`
- Update `src/main.ts`

Steps:
1. Move implementation and tests. Preserve test content; modify only required public-entry import specifiers.
2. Change the implementation's Character dependencies to public `../character` imports.
3. Export `createLeonProtagonist` from Character's public entry point.
4. Export `createPartyModel` from Party's public entry point.
5. Remove `createPartyModel` from Character's exports.
6. Update `main.ts` so party visual models come from `./game/party`; keep Character types imported from Character.
7. Confirm Character does not import Party, and there is no dependency cycle.

## Task 3 — Verification and review

1. Search all imports/references to the old path and `createPartyModel`.
2. Verify Git detects pure renames with only intentional import adjustments.
3. Run focused Party model tests, architecture tests, full typecheck/unit/build, E2E, and visual review.
4. Confirm exact-head Cloudflare Preview deployment.
5. Self-review Critical / Important / Minor, validate findings, and resolve all valid review threads.
6. Merge only with exact-head CI green, Preview deployed, PR mergeable, and zero unresolved threads.
7. Update Issue #311 and parent Issue #125 with exact evidence.

## Completion criteria

- Party owns `createPartyModel` and its tests.
- Character owns canonical Leon and design definitions.
- Party depends on Character only through its public entry point.
- Character has no reverse Party dependency.
- Seven party models are behaviorally and visually unchanged.


## Implementation progress (2027-01-01)

- Test-first RED was recorded on test-only HEAD `ff3e180409d0fe6f04bcdafa9c1122d15de1fa52`, run #53148909895. TypeScript reports the expected missing `createPartyModel` export from Party's public index (TS2305); the related TS7006 diagnostics follow from that unresolved factory. The new Party-side 7 tests fail at the missing public export; the original Character-side 7 tests still pass.
- The implementation/test move and consumer/public-entry updates are now committed on branch HEAD `037e1eb9932103d706fb5f19ad7f27453b8436c7`:
  - `party-models.ts` moved to `src/game/party/party-models.ts`; only the two Character-local imports were replaced with the Character public entry import `../character`.
  - The focused test moved to `src/game/party/party-models.test.ts`; only its public import paths changed (Party's `./index` and Character's `../character`).
  - Party's public index now exports `createPartyModel`; Character's public index now exports `createLeonProtagonist` and no longer exports `createPartyModel`.
  - `main.ts` imports `createPartyModel` from `./game/party` and retains Character-owned types/definitions from `./game/character`.
  - Character's public API test now asserts canonical Leon is exposed and Party model assembly is not exposed by Character.
- GitHub compare identifies both implementation and test as renames with only the necessary import-path changes. Original/moved blobs: implementation `81597b8fa5f98cd3ec1d02ba267289ccb8d5f493` → `342e7b0aa23218424bf0d6df6107ea5fcba43613`; test `7f6a4db0407a577dae2b554617270d4dda26dc85` → `cd44dc8d4c8a6f2f088c0c64154f655bffb5a105`.
- A source inventory of all production files in `src/game/character/` found no reverse Character → Party imports. After PR #310 merged, the explicit automated architecture contract was added: main → Party public entry, Party → Character public entry, no Character → Party reverse dependency, and no feature deep imports.
- The first post-move CI run #53149566279 failed because the pre-existing canonical-Leon architecture test still opened the deleted `src/game/character/party-models.ts` path. The seven Party model tests passed; only the stale file-path assertion failed (55 test files passed; 438 tests passed, 1 failed). The stale path was corrected above and the Party public-boundary regression guard was added.
- The replacement PR #315 began at HEAD `409bc11c26dbf5ee99da490163efc22ea8c26e02`. Its run #53150880628 was an intermediate-head run before the canonical-path regression assertion was corrected and before the Party architecture guard was added; it is not final verification evidence.


## Current-main rebase and architecture guard (2027-01-01)

- PR #310 was merged as `759c62064fd8b7c2ce727755bfbeb1be7c3ba201`. The Party branch was recreated from that main commit as `feat/issue-311-party-models-boundary`; it is no longer based on the pre-#310 main.
- The Party model source/test, public exports, and `main.ts` consumer changes were replayed onto the fresh main branch. The legacy Character source/test paths were deleted.
- Added a post-move architecture regression test that verifies: main consumes Party through `game/party/index.ts`; Party model imports Character through `game/character/index.ts` only; Character's public index does not re-export Party model construction; and production Character modules have no reverse dependency into Party.
- This architecture guard is a follow-on boundary lock, not a claimed TDD RED cycle. The genuine TDD RED already observed for the missing Party `createPartyModel` export remains documented in Task 0.
- Fresh main-base exact-head CI and Cloudflare Preview must both be checked before merging. No current-main-based GREEN result is claimed yet.


## Current rebased checkpoint (2027-01-01)

- Fresh current-main-based branch: `feat/issue-311-party-models-boundary`, based on `759c62064fd8b7c2ce727755bfbeb1be7c3ba201` (PR #310 merge).
- Party model implementation/test, Character and Party public exports, `main.ts`, and design/plan were replayed onto this base. Old Character model source/test paths were deleted.
- Added `src/architecture/dependency-boundaries.test.ts` guard for main → Party public entry, Party → Character public entry, and no Character → Party production dependency.
- This current rebased implementation is PR #315. The SHA/run pair recorded in this paragraph is a historical checkpoint, not current verification evidence. Use the live PR #315 HEAD and linked Actions run for current status.


## Review follow-up (2027-01-01)

- Important review finding #5117002325 was valid. PR #315 now includes automated architecture guards for Party's public entry, Party → Character public dependency, no Character → Party dependency, and no deep imports.
- CI failure #53149566279 was investigated from the full job log. Root cause: the existing canonical-Leon test still read the deleted `src/game/character/party-models.ts`, producing ENOENT. The Party model test file itself passed 7/7. The assertion now inspects Character's public index and canonical `leon-protagonist.ts` instead.
- Minor review finding was valid: duplicate fallback constraint wording has been removed from the design document.
- This SHA/run pair is historical only. Verify the current PR #315 HEAD and its linked Actions run before making any GREEN claim.


## Review consolidation (2027-01-01)

- Minor review #5117108683 was valid in principle: the Party-specific dependency contract and the generic Party directory-entry assertion repeated the main → Party resolution check. Consolidated this by having the Party-specific contract also assert that Party's directory/index pair is registered in `featureEntrypoints`, then removed the standalone duplicate route test. The remaining Party contract now protects main → public Party, Party → public Character, public export ownership, no reverse dependency, and no feature deep imports without repeating the same route test.
- The Task 0 history now clearly distinguishes the original test path under Character from the current moved test destination under Party. Current verification references are intentionally fetched live rather than hardcoded in the plan.
