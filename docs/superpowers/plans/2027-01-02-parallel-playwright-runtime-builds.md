# CI Runtime and Visual Review Scheduling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce CI wall time and runner contention by parallelizing browser runtime builds and skipping character-gallery visual-review jobs for changes that cannot affect character presentation.

**Architecture:** Publish Chromium and WebKit images in separate jobs. Keep full E2E dependent on both browser jobs; let visual review depend only on Chromium. Add an explicit `run_visual_review` classifier output that is narrower than `run_e2e`, and use it to gate the three visual-review jobs.

**Tech Stack:** GitHub Actions, Docker Buildx, GHCR, Node.js, Playwright, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2027-01-02-parallel-playwright-runtime-builds-design.md`

## Global Constraints

- Use `ubuntu-24.04` and the existing 40-minute image-build timeout.
- Publish images only for trusted same-repository PRs or pushes, with `contents: read` and `packages: write`.
- Preserve immutable digest outputs, browser-specific image tags and `playwright-chromium` / `playwright-webkit` BuildKit cache scopes.
- E2E requires both successful image jobs; fork fallback is allowed only when both jobs are skipped.
- Visual review uses only the Chromium runtime.
- Every visual-review-triggering path also enables core checks and the full browser E2E matrix.
- Do not modify the Dockerfile, browser test filters, shard counts, screenshots, assertions, worker count, gameplay behavior or timeouts.
- Do not remove any existing E2E or visual-review test.

## Review Focus

- A failed Chromium build must not permit E2E or visual-review fallback.
- A failed WebKit build must not permit the mixed-browser E2E matrix to fall back.
- Fork PRs must still run the existing fallback after both trusted image jobs are skipped.
- Visual review must not be skipped for character model, animation, renderer, gallery camera, shared styling, asset, Playwright or runtime action changes.
- Gameplay-only paths must continue to run E2E while skipping only the unrelated gallery visual suite.
- Every matrix browser must resolve its own immutable digest output.

---

### Task 1: Specify independent browser build jobs with failing architecture tests

**Files:**
- Modify: `src/architecture/ci-playwright-runtime.test.ts`

**Interfaces:**
- Requires jobs `build-chromium-runtime` and `build-webkit-runtime`.
- E2E consumes both jobs' digest outputs.
- Visual review consumes only the Chromium digest output.

- [x] Add assertions for independent jobs, digest outputs and browser-specific cache scopes.
- [x] Add assertions for E2E/visual-review job dependencies and fail-closed fork fallback.
- [x] Verify RED on PR #391, run `53273747620`: the three new tests failed exactly because the independent jobs and dependency graph were missing; 70 test files and 517 tests passed.

### Task 2: Specify selective visual-review classification with failing tests

**Files:**
- Modify: `scripts/classify-e2e-changes.test.mjs`
- Modify: `src/architecture/ci-playwright-runtime.test.ts`

**Interfaces:**
- `classifyChangedPaths(paths)` returns `runCore`, `runE2E` and `runVisualReview`.
- CLI output includes `run_visual_review=<true|false>`.
- Workflow exposes `detect-changes.outputs.run_visual_review` to the visual-review job.

- [x] Add path tests for character assets, models, animation/runtime, gallery/camera UI, renderer/bootstrap, E2E/Playwright config and runtime action.
- [x] Add path tests proving chapter, battle, world props, HUD and narrative-only changes still run E2E but skip visual review.
- [x] Add an architecture assertion that visual-review uses the explicit output.
- [x] Observe RED on PR #391 run `53274108940`: the new visual classification contract failed because `runVisualReview` was not implemented yet.

### Task 3: Implement parallel browser image publishing

**Files:**
- Modify: `.github/workflows/ci.yml`

- [x] Split the sequential build job into independent Chromium and WebKit jobs.
- [x] Preserve trust conditions, image tags, digest outputs, permissions, BuildKit cache scopes and Dockerfile inputs.
- [x] Make E2E wait for both successful images, with fork fallback only when both builds are skipped.
- [x] Make visual review wait only for Chromium.

### Task 4: Implement selective visual-review scheduling

**Files:**
- Modify: `scripts/classify-e2e-changes.mjs`
- Modify: `.github/workflows/ci.yml`

- [x] Add a conservative visual-sensitive path classifier.
- [x] Ensure every visual-sensitive change also enables core checks and browser E2E.
- [x] Emit the new `run_visual_review` output from change detection.
- [x] Gate only the three visual-review matrix jobs on the new flag.
- [x] Keep the visual-review matrix and all test/asset artifacts unchanged.

### Task 5: Verify, review and measure

**Files:**
- Verify: classifier tests, architecture tests and `.github/workflows/ci.yml`.
- Update: GitHub Issue #390 progress and this plan with exact-head results.

- [x] Verify all classification tests turn GREEN on CI run `53274649076` Detect job.
- [ ] Run full unit tests, typecheck, build, character asset validation and glTF validation through exact-head CI.
- [ ] Verify 10 Chromium, 3 WebKit and 3 visual-review groups remain defined and unchanged.
- [ ] Inspect all CI jobs and failure logs; confirm E2E fallback and image permissions are correct.
- [ ] Review the full diff, classify Critical / Important / Minor, resolve valid Critical/Important issues and leave zero unresolved review threads.
- [ ] Compare job timings and end-to-end wall time against baseline; do not claim the three-minute target without evidence.
