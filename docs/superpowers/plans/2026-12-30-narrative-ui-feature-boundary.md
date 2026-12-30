# Narrative UI Feature Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Group narrative presentation modules and their tests under `src/ui/narrative/` and expose the composition API through `./ui/narrative`.

**Architecture:** The narrative feature owns opening and dialogue DOM presentation plus their shared presentation primitive. Its public barrel exposes only the composition factory and its public types; individual panel modules remain internal. `src/main.ts` remains the application composition owner and changes only its narrative import path.

**Tech Stack:** TypeScript, Vitest, existing TypeScript module resolution, GitHub Actions CI.

**Spec:** `docs/superpowers/specs/2026-12-30-narrative-ui-feature-boundary-design.md`

## Global Constraints
- Preserve all existing exported function signatures and public type contracts.
- Preserve DOM IDs, CSS classes, text, visibility behavior, and rendering behavior.
- Do not change story rules, dialogue state, gameplay state, markup, CSS, layout, or copy.
- Do not add dependencies or generic UI abstractions.
- Keep each module's focused test beside its implementation.

## Review Focus
- Public API: the barrel must expose the composition factory and both public composition types.
- Internal references: opening and dialogue panels must resolve the shared narrative renderer within the feature.
- Test locality: all moved tests must resolve their implementation modules with local relative paths.
- Boundary enforcement: production consumers outside the feature must not deep-import narrative internals.
- Runtime compatibility: the main composition must preserve opening and dialogue render calls and their element contracts.

---

### Task 1: Add and verify the failing architecture assertion

**Files:**
- Modify: `src/architecture/dependency-boundaries.test.ts`

**Interfaces:**
- Consumes: existing `featureEntrypoints`, `collectModuleReferences`, `resolveModule`, and `findFeatureDeepImports`.
- Produces: a regression test requiring `src/main.ts` to import `./ui/narrative` exactly once, resolving to `src/ui/narrative/index.ts`.

- [x] Add `src/ui/narrative` and its `index.ts` to `featureEntrypoints`.
- [x] Add an assertion for the single `./ui/narrative` import and absence of `./ui/narrative-screen-composition`.
- [x] Run the architecture test on the test-only commit and confirm RED because the new entry point does not yet exist.

**RED evidence:** PR #206, commit `bae9f5b7e8b1d898333283167ca5932152791899`, CI run #1081. The new test failed at the public-import count assertion: expected one `./ui/narrative` import, received zero. The run reported 1 failed test and 306 passed.

### Task 2: Move the narrative modules and focused tests

**Files:**
- Move: `src/ui/narrative-screen-composition.ts` → `src/ui/narrative/narrative-screen-composition.ts`
- Move: `src/ui/narrative-screen-composition.test.ts` → `src/ui/narrative/narrative-screen-composition.test.ts`
- Move: `src/ui/narrative-panel.ts` → `src/ui/narrative/narrative-panel.ts`
- Move: `src/ui/narrative-panel.test.ts` → `src/ui/narrative/narrative-panel.test.ts`
- Move: `src/ui/opening-panel.ts` → `src/ui/narrative/opening-panel.ts`
- Move: `src/ui/opening-panel.test.ts` → `src/ui/narrative/opening-panel.test.ts`
- Move: `src/ui/dialogue-panel.ts` → `src/ui/narrative/dialogue-panel.ts`
- Move: `src/ui/dialogue-panel.test.ts` → `src/ui/narrative/dialogue-panel.test.ts`

**Interfaces:**
- Consumes: existing exports and intra-module relative imports.
- Produces: the same modules and APIs at their new paths, with only path changes where required.

- [x] Preserve implementation and assertion content exactly except necessary import paths.
- [x] Keep internal references between composition, opening, dialogue, and narrative panel modules within `./`.
- [x] Search the production import graph and source UI module inventory for old module paths; the only production consumer was `src/main.ts`, and internal module references were moved together.

### Task 3: Add the public entry point and update application composition

**Files:**
- Create: `src/ui/narrative/index.ts`
- Modify: `src/main.ts`

**Interfaces:**
- Produces:
  ```ts
  export {
    createNarrativeScreenComposition,
    type NarrativeScreenComposition,
    type NarrativeScreenCompositionElements
  } from './narrative-screen-composition';
  ```

- [x] Add the barrel with the exact public API above.
- [x] Replace the old `src/main.ts` import with `import { createNarrativeScreenComposition } from './ui/narrative';`.
- [x] Update the existing Opening/Dialogue architecture assertion to require the public narrative entry point and run the architecture test plus all four focused narrative test files.

**Follow-up RED evidence:** CI #1082 found the pre-existing architecture assertion still expected the old flat composition path. The assertion was updated to the new public path; no runtime test failure was involved.

### Task 4: Verify and review

**Files:**
- Verify: all moved modules, `src/architecture/dependency-boundaries.test.ts`, and `src/main.ts`.

- [x] Confirm old flat paths no longer exist and no stale imports remain.
- [x] Run focused narrative tests, architecture tests, typecheck, full unit suite, and production build.
- [x] Run all required Chromium and WebKit E2E shards.
- [x] Inspect the full diff to ensure only structural changes occurred.
- [x] Perform Superpowers self-review; validate findings and resolve all valid Critical/Important issues.
- [x] Open a PR with `Closes #205`; merge only when exact-head CI is fully green and the PR is mergeable.

**Verification evidence:** Exact-head CI #1086 for `05aa92ef6fbe1f8e0236ebd102db187747f92e3a` completed successfully with all 18 jobs passing, including typecheck, unit tests, production build, three visual-review jobs, ten Chromium E2E shards, and three WebKit E2E shards.

**Self-review:** Compared `2ee44925c0f4174c7c9b2b5ab5bc45ebcf2201c7`.. `05aa92ef6fbe1f8e0236ebd102db187747f92e3a`. The PR diff contains only the narrative feature documentation, boundary assertion, main composition import, and the eight moved modules/tests plus public barrel. Public exports and internal relative paths were checked; no runtime behavior changes or unresolved Critical/Important findings were identified. GitHub review submissions and inline review threads were both empty. No independent reviewer subagent was available, so this is recorded as a self-review, not an external approval.

**Acceptance:** The narrative UI has one stable public entry point, no external deep imports, unchanged runtime behavior, and all required checks passing.
