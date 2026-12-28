# CI Weighted Shards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve every required browser and visual check while distributing the E2E workload across weighted, isolated GitHub Actions runner groups.

**Architecture:** Tag each smoke test with one Chromium shard and one WebKit shard, then use a workflow matrix to run each tagged group on a separate runner with one Playwright worker. Split the seven-character visual capture into three disjoint groups while preserving all 14 character frames and the gallery controls image.

**Tech Stack:** GitHub Actions, Playwright, TypeScript, Vitest, Node.js 24, Turborepo / Vercel Remote Cache.

**Spec:** `docs/superpowers/specs/2026-12-29-ci-weighted-shards-design.md`

## Global Constraints

- Preserve every current E2E test, assertion, asset validation, glTF validation, typecheck, unit test, and production build.
- Keep Playwright CI `workers: 1`; do not raise in-runner browser concurrency.
- Preserve all seven character models, front/back screenshots for each (14 total), and the gallery controls screenshot.
- Continue using GitHub Actions and Vercel Remote Cache; do not change Cloudflare Workers asset delivery or introduce R2.
- Measure runner queue/startup and actual end-to-end wall time; the 3-minute target is not a guarantee.
- Use the repository's existing main branch as the base; keep implementation on `perf/ci-weighted-shards`.

## Review Focus

- A test is accidentally absent from one browser's tag groups; the validator must catch missing coverage.
- A test is assigned to two groups for the same browser; the validator must catch duplicate execution.
- A visual group omits or duplicates a character; the visual coverage validator must require exactly seven IDs.
- A capture failure leaves an incomplete artifact; the workflow must fail rather than silently accept fewer than 14 frames.
- Runner concurrency causes queue delays or WebGL contention; measure the actual wall time and preserve one worker per runner.

---

### Task 1: Add shard and visual-evidence coverage validation

**Files:**
- Create: `src/architecture/e2e-shard-coverage.ts`
- Create: `src/architecture/e2e-shard-coverage.test.ts`

**Interfaces:**
- A pure validator accepts a typed manifest containing test-to-browser-shard assignments, visual character groups, and workflow groups. A later integration step must compare that manifest with the actual smoke test declarations and CI matrix.
- Validator exits non-zero if any smoke test lacks exactly one Chromium and one WebKit tag, any tag group is empty, or visual groups do not cover exactly `leon, seria, rize, gran, gear, asha, zelevan` once each.

- [ ] **Step 1: Write failing validator tests first.** Cover missing browser tag, duplicate browser tags, empty group, duplicate visual character, and missing visual character.
- [ ] **Step 2: Run the focused Vitest file and verify RED** because the validator module/export does not yet exist.
- [ ] **Step 3: Implement the smallest parser/validator** using Node built-ins only; do not add dependencies.
- [ ] **Step 4: Run focused and full unit tests; verify GREEN.**

### Task 2: Tag the 25 browser smoke tests with measured weighted groups

**Files:**
- Modify: `e2e/smoke.spec.ts`
- Modify: `src/architecture/e2e-shard-coverage.test.ts`

**Interfaces:**
- Each of the 25 browser E2E tests gets exactly one `@chromium-NN` and one `@webkit-NN` tag. The 28 declarations comprise 25 browser tests and three separate visual-capture tests, assigned to the visual groups in Task 4.
- Exact-head run #873 measured all 25 browser tests: approximately 934s Chromium total and 226s WebKit total.
- Greedy weighted packing estimates ten Chromium groups at 82–98s and three WebKit groups at 74.9–75.8s. Exact title-to-group assignments are recorded in `e2e/ci-shard-groups.json`.

- [ ] **Step 1: Add failing coverage assertions** for every test having exactly one tag per browser.
- [ ] **Step 2: Verify RED** before editing the test declarations.
- [ ] **Step 3: Add tags to all 25 browser test declarations** using the measured group assignment recorded in the manifest.
- [ ] **Step 4: Run the validator and Playwright `--list` for every tag; verify 25 unique tests per browser and no overlap.**

### Task 3: Validate the real source and workflow against the manifest

**Files:**
- Modify: `src/architecture/e2e-shard-coverage.ts`
- Modify: `src/architecture/e2e-shard-coverage.test.ts`
- Create: `e2e/ci-shard-groups.json`

- [ ] Add a failing integration test that reads all 28 declarations, separates the three visual-capture tests from the 25 browser tests, verifies exact title coverage, and checks the current workflow matrix against the manifest.
- [ ] Verify RED against the current source and matrix.
- [ ] Add the explicit manifest and minimal parser/validator integration.
- [ ] Verify GREEN and ensure the manifest has no unknown or missing smoke test titles.

### Task 4: Split visual capture into three coverage-preserving groups

**Files:**
- Modify: `e2e/smoke.spec.ts`
- Modify: `src/architecture/e2e-shard-coverage.test.ts`

**Interfaces:**
- Visual group 1: `leon, seria, rize`.
- Visual group 2: `gran, gear`.
- Visual group 3: `asha, zelevan`.
- Each humanoid character and Gear must still produce front/back evidence; the controls screenshot is captured once.

- [ ] **Step 1: Add failing visual-group coverage assertions** for the exact seven IDs and unique frame names.
- [ ] **Step 2: Verify RED.**
- [x] **Step 3: Extract a small shared capture helper** and implement three visual test cases. Load/select each character individually and wait for the camera transition before capturing both views.
- [ ] **Step 4: Run the visual tests and verify all 14 named images plus one controls screenshot are uploaded across the three groups.**

### Task 5: Update the GitHub Actions matrix

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- E2E matrix: ten `chromium-desktop` entries with their matching `@chromium-NN` grep, and three `webkit-mobile` entries with their matching `@webkit-NN` grep.
- Visual review matrix: three entries with `@visual-NN` grep and unique artifact names.
- Every matrix entry continues to use one runner and the existing Playwright worker setting.

- [ ] **Step 1: Extend the validator tests** to assert all workflow group IDs are present and match the source tags.
- [ ] **Step 2: Verify RED** against the current two-Chromium/one-WebKit/one-visual matrix.
- [x] **Step 3: Implement the matrix and exact `--grep` selection** without changing the existing browser setup, asset validation, cache, or Vercel Remote Cache steps.
- [ ] **Step 4: Run validator, typecheck, unit suite, and production build.**

### Task 6: Verify complete CI coverage and measure wall time

**Files:**
- Modify: `docs/superpowers/plans/2026-12-29-ci-weighted-shards.md` (record results)
- Modify: `docs/superpowers/reports/ci-shard-measurements.md` (create measured report)

- [ ] **Step 1: Run exact-head PR CI** and verify all 25 browser tests pass in both Chromium and WebKit groups, all 14 visual images plus controls screenshot exist across the visual groups, and all other required checks pass.
- [ ] **Step 2: Repeat on at least three exact heads** or rerun the full workflow to account for runner variance; record queue/startup and job duration separately.
- [ ] **Step 3: Compare median and slowest PR wall time** with the baseline run #867; state clearly whether the 3-minute goal was met.
- [ ] **Step 4: If the 10+3+3 fan-out increases queue time or causes failures, re-balance based on measured results while retaining complete coverage.**
- [ ] **Step 5: Perform Superpowers self-review (no reviewer subagent tool available), resolve all critical/important findings, and leave the PR Draft until exact-head CI is fully green.**

## Self-review checklist

- Every requirement in the spec maps to a task.
- Every test/visual group has an explicit non-overlap and completeness assertion.
- No task changes production game behavior.
- The 3-minute goal is measured across repeated runs, not claimed from a single fast run.


## Execution update (2026-12-29)
- Exact-head test-only RED run #52405451152: 259 tests passed; the three expected integration assertions failed because the source still had 26 declarations, the real visual workflow matrix had zero groups, and the visual test declarations were absent.
- Implementation now contains three tagged visual tests and a three-entry Actions matrix. Each selected character is loaded on demand and produces front/back canvas frames; only visual group 01 captures the controls screenshot.
- Exact-head GREEN verification is pending; do not mark Task 4/5 verification complete until the latest head passes all CI and the three visual artifacts are inspected.
