# Character Model Bounds Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move character-specific bounds and normalization APIs behind the Character feature boundary without changing runtime behavior.

**Architecture:** Character-aware skinned bounds and normalization move to `src/game/character/model-bounds.ts` and are exported through the Character public entry point. Shared `getStaticModelBounds` remains in `src/game/model-bounds.ts`; callers and tests are updated to reflect ownership.

**Tech Stack:** TypeScript, Three.js, Vitest, existing GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-29-character-model-bounds-design.md`

## Global Constraints
- Preserve the current normalization algorithm, validation messages, coordinate conventions, and ground alignment.
- Keep `getStaticModelBounds` in the shared game module.
- Do not change model assets, target heights, animation behavior, scene lifecycle, or dependencies.
- Link the work to Issue #168 and include `Closes #168` in the PR body.

## Review Focus
- Skinned meshes with bone transforms: character bounds must reflect current deformed vertices, while static bounds remain undeformed.
- Nested hidden/excluded ancestors: both bounds paths must retain the existing visibility/exclusion behavior.
- Models with no renderable geometry or invalid target heights: normalization must retain current errors and never partially normalize.
- Existing actor/model transforms: normalization must retain current scale multiplication, X/Z centering, and rendered feet at Y=0.
- Shared static-only consumers: moving character APIs must not change static bounds or leave imports pointing at a removed export.

---

### Task 1: Character bounds characterization tests

**Files:**
- Create: `src/game/character/model-bounds.test.ts`
- Modify: `src/game/external-character-runtime.test.ts`
- Modify: `src/game/model-bounds.test.ts`

**Interfaces:**
- Consumes: the planned Character module exports `getCharacterModelBounds(root: THREE.Object3D): THREE.Box3`, `normalizeCharacterModel(root: THREE.Object3D, targetHeight: number): CharacterNormalizationResult`, and `CharacterNormalizationResult`.
- Produces: focused Character tests for skinned bounds, normalization, invalid inputs, and static-vs-deformed comparison.

- [ ] **Step 1: Add the Character test file first.** Move the existing `shared character model normalization` cases from `external-character-runtime.test.ts` into `character/model-bounds.test.ts`. Import Character APIs from `./model-bounds` and static comparison behavior from `../model-bounds`. Keep the existing assertions and test names where practical.
- [ ] **Step 2: Move shared-only coverage.** Move the `ignores meshes nested under a hidden fallback model` case to `src/game/model-bounds.test.ts`, where it tests `getStaticModelBounds`.
- [ ] **Step 3: Run the focused test before implementation.** Run `npm test -- --run src/game/character/model-bounds.test.ts`. Expected: FAIL because the new Character module does not yet exist; record the exact failure as RED evidence.
- [ ] **Step 4: Remove moved cases and now-unused imports** from `external-character-runtime.test.ts`; do not change unrelated runtime tests.

### Task 2: Move implementation behind Character

**Files:**
- Create: `src/game/character/model-bounds.ts`
- Modify: `src/game/model-bounds.ts`
- Modify: `src/game/character/index.ts`
- Modify: `src/game/external-character-runtime.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Consumes: the test contract from Task 1.
- Produces: Character public exports `getCharacterModelBounds`, `normalizeCharacterModel`, and type `CharacterNormalizationResult`; shared export `getStaticModelBounds` remains unchanged.

- [ ] **Step 1: Move the character-only implementation.** Copy `getCharacterModelBounds`, `CharacterNormalizationResult`, its visibility traversal helper, and `normalizeCharacterModel` into `src/game/character/model-bounds.ts`. Preserve algorithm, comments, validation, and result shape.
- [ ] **Step 2: Reduce the shared module.** Retain `getStaticModelBounds` and only the helper code it requires in `src/game/model-bounds.ts`.
- [ ] **Step 3: Export the Character API.** Add the two functions and result type to `src/game/character/index.ts`.
- [ ] **Step 4: Update consumers.** In `main.ts`, import character APIs from `./game/character` and `getStaticModelBounds` from `./game/model-bounds`. In `external-character-runtime.ts`, import `normalizeCharacterModel` from `./character`.
- [ ] **Step 5: Run focused tests.** Run `npm test -- --run src/game/character/model-bounds.test.ts src/game/model-bounds.test.ts src/game/external-character-runtime.test.ts`. Expected: all focused tests pass (GREEN).

### Task 3: Boundary and regression verification

**Files:**
- Verify: all files changed in Tasks 1–2.

**Interfaces:**
- Consumes: final Character public exports and shared static utility.
- Produces: verified, reviewable boundary-only change linked to Issue #168.

- [ ] **Step 1: Search for stale imports and references.** Search the repository for `getCharacterModelBounds`, `normalizeCharacterModel`, and `CharacterNormalizationResult`; confirm all imports resolve through `src/game/character` or its local implementation and none import from `src/game/model-bounds.ts`.
- [ ] **Step 2: Run required checks.** Run the repository's documented typecheck, complete unit test, and production build commands; record exact outputs and exit codes. Do not claim local verification if no local checkout is available.
- [ ] **Step 3: Review the complete diff.** Verify moved tests/implementation, imports, public exports, and static utility behavior; check that no unrelated files or algorithm changes slipped in.
- [ ] **Step 4: Open a draft PR** linked to Issue #168 with `Closes #168`; verify exact-head CI and review threads before any merge consideration.

## Execution Notes
- The GitHub-connected environment may not provide a local checkout. If so, do not simulate local test output or claim local execution; use exact-head GitHub CI as the verification evidence and disclose the limitation.
- Follow the repository's established Superpowers review and merge gates. Do not merge until required CI is green, review findings are resolved, and the PR is mergeable.
