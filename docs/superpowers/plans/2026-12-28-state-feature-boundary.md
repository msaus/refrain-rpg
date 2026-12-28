# State Feature Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move pure game-state rules and save handling behind `src/game/state/index.ts` without changing runtime or save compatibility.

**Architecture:** Keep State as a cohesive feature-local pure module. Move its implementation and tests together, expose the existing API through the directory entry point, and enforce the entry point through the architecture dependency-boundary suite.

**Tech Stack:** TypeScript 5.7, Vitest 3, Vite 6, existing TypeScript module resolution and GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-28-state-feature-boundary-design.md`

## Global Constraints

- Preserve existing gameplay behavior, exported API, JSON save property names, and legacy save compatibility.
- Preserve validation error text `Invalid save data`.
- Preserve clamps: x [-22,22], z [-30,20], hp [0,100], mp [0,30], memory [0,4], chapterStage [0,8].
- Do not add dependencies, storage adapters, schema migrations, or artificial DDD layers.
- Keep State independent of Three.js, DOM, browser globals, loaders, and infrastructure.
- Preserve the `refrain-ch1` storage key, save/load sequence, debug hook, and E2E selectors.
- Keep the production dependency graph acyclic and prohibit cross-feature deep imports.
- Verify exact branch/head and all CI checks before merge; do not claim local commands or physical-device checks unless actually run.

## Review Focus

- Legacy save payloads without `dialogueOpen` and `savedAt` must still load with the same defaults.
- Malformed JSON, primitive/array/null roots, invalid field types, and non-finite numbers must still reject with the same error.
- Finite but out-of-range values must still clamp to the existing gameplay limits.
- `main.ts` must resolve `./game/state` to the new directory entry, not a stale flat file.
- State must remain pure and no consumer may import internal files under `game/state/`.

---

### Task 1: Specify the State public entry-point boundary test

**Files:**
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Consumes: existing `featureEntrypoints`, `resolveModule`, `findFeatureDeepImports`, and `pureModulePaths` helpers.
- Produces: a State feature entry-point rule matching Dialogue and Battle.

- [ ] **Step 1: Add State to the feature entry-point fixture and assertion.**

  Add `{ directory: resolve(gameRoot, 'state'), entry: resolve(gameRoot, 'state/index.ts') }` to `featureEntrypoints`. Add a test that confirms `main.ts` imports `./game/state`, that it resolves to the State entry point, and that `findFeatureDeepImports()` returns no violations.

- [ ] **Step 2: Run the focused architecture test to verify RED.**

  Run: `npm test -- --run src/architecture/dependency-boundaries.test.ts`

  Expected: FAIL because `./game/state` currently resolves to the flat `src/game/state.ts`, not `src/game/state/index.ts`.

### Task 2: Move State implementation and tests into the feature directory

**Files:**
- Create: `src/game/state/index.ts`
- Create: `src/game/state/index.test.ts`
- Delete: `src/game/state.ts`
- Delete: `src/game/state.test.ts`
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Consumes: the current State public API from `src/game/state.ts`.
- Produces: the same exports from `src/game/state/index.ts`, resolved by `./game/state`.

- [ ] **Step 1: Move the production module without changing its implementation.**

  Copy the current `state.ts` contents byte-for-byte to `state/index.ts`; do not alter function bodies, exported names, types, constants, save serialization, or validation.

- [ ] **Step 2: Move the existing tests alongside the implementation.**

  Move `state.test.ts` to `state/index.test.ts` and change only its import from `./state` to `./index`. Preserve all existing assertions.

- [ ] **Step 3: Update the architecture pure-module allowlist.**

  Replace the old `src/game/state.ts` path with `src/game/state/index.ts`. Keep the State directory in `featureEntrypoints`. Do not add any other State internals to the allowlist.

- [ ] **Step 4: Run focused tests and verify GREEN.**

  Run: `npm test -- --run src/game/state/index.test.ts src/architecture/dependency-boundaries.test.ts`

  Expected: PASS, including the new State entry-point assertion, pure dependency check, and deep-import guard.

- [ ] **Step 5: Verify the public import and type surface.**

  Run: `npm run typecheck`

  Expected: PASS with `main.ts` continuing to import `./game/state` unchanged.

### Task 3: Verify the complete behavior-preserving migration

**Files:**
- Review: `src/game/state/index.ts`
- Review: `src/game/state/index.test.ts`
- Review: `src/main.ts`
- Review: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Consumes: State API from `./game/state`.
- Produces: no new runtime API or save format.

- [ ] **Step 1: Check moved-file equivalence and diff scope.**

  Confirm the production implementation is unchanged from the pre-move file, the tests differ only in location/import path, and no save key or `main.ts` behavior changed.

- [ ] **Step 2: Run all unit tests.**

  Run: `npm test -- --run`

  Expected: PASS with all existing tests retained.

- [ ] **Step 3: Run the production build and validators.**

  Run: `npm run build`

  Expected: PASS, including the existing character asset validation invoked by the build.

- [ ] **Step 4: Review the complete branch and run required CI.**

  Verify the PR diff, exact head SHA, typecheck/unit/build, asset inspection, glTF validation, Chromium desktop E2E, WebKit mobile E2E, and character-gallery visual review. Independently validate every review finding; fix valid findings test-first and repeat review/verification until no valid Critical/Important finding remains.

- [ ] **Step 5: Commit the cohesive change and open/update a Draft PR.**

  Include `Refs #125` because this is one incremental slice of the larger architecture migration. Do not close Issue #125 until its full acceptance criteria are met.

- [ ] **Step 6: Merge only after all required checks pass on the unchanged PR head.**

  Use the repository's authorized merge policy only after confirming mergeability and exact-head green CI. Verify the resulting `main` SHA and deployment state separately.

## Completion Evidence

Report moved paths, unchanged API/save contract, focused/full test results, build/CI jobs, review findings and resolutions, PR/merge SHA, deployment status, and any unverified physical iPhone Safari checks separately.
