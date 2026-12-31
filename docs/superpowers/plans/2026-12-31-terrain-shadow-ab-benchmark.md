# Terrain Shadow A/B Benchmark Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a repeatable, same-commit A/B benchmark that quantifies the terrain shadow-caster setting without changing production runtime behavior.

**Architecture:** A benchmark-only Playwright test samples the existing frame and renderer diagnostics. A manual GitHub Actions workflow runs caster-on and caster-off variants sequentially and in alternating order on one runner, using a temporary source rewrite that is restored before completion.

**Tech Stack:** GitHub Actions, Node.js 24, Playwright, TypeScript, existing `window.__gameDebug()` diagnostics.

**Spec:** `docs/superpowers/specs/2026-12-31-terrain-shadow-ab-benchmark-design.md`

## Global Constraints

- Base benchmark code on the exact checked-out commit; do not compare unrelated historical source revisions.
- Do not commit changes to `src/main.ts` or add a permanent runtime toggle.
- Use WebKit mobile at `?diagnostic-dpr=1`, one worker, and one Actions runner for both modes.
- Keep the benchmark test skipped unless `TERRAIN_SHADOW_BENCHMARK=1`.
- Keep normal CI shard coverage metadata consistent with all E2E test titles.
- Require `groundShadow.receiveShadow === true` in both modes.
- Restore `src/main.ts` and verify no tracked source diff before artifact upload.

## Implementation rulings

- Ruling: Keep the benchmark test in the existing `e2e/smoke.spec.ts` instead of creating a separate spec file — the current architecture integration test intentionally parses that one file as the canonical test-title inventory; keeping the new title there avoids broadening unrelated test-discovery infrastructure. Cost if wrong: the smoke spec becomes slightly larger, but the benchmark is environment-gated and skipped in ordinary runs.

## Review Focus

- The temporary rewrite must match exactly one `ground.castShadow = false;` line and fail rather than silently benchmarking the wrong source.
- A benchmark run must fail if frame diagnostics or renderer counters are absent or non-finite.
- Samples must represent distinct rendered frames, not repeated reads of the same frame.
- Asset loading and warm-up must complete before sampling starts.
- Each mode must use the same viewport, DPR, test, runner, and browser version.

---

### Task 1: Add the gated terrain-shadow benchmark test

**Files:**
- Modify: `e2e/smoke.spec.ts` (keep the benchmark alongside the existing smoke tests so the established title parser remains authoritative)
- Modify: `e2e/ci-shard-groups.json`

**Interfaces:**
- Consumes: `window.__gameDebug()` fields `runtimeReady`, `requestAllPartyAssets`, `characterAssets`, `frameDiagnostics`, `rendererInfo`, and `groundShadow`.
- Produces: one JSON file per invocation at `TERRAIN_SHADOW_OUTPUT_PATH`, plus a Playwright screenshot attachment and a structured log line.

- [x] **Step 1: Add the benchmark test**
  - Gate with `test.skip(process.env.TERRAIN_SHADOW_BENCHMARK !== '1')`.
  - Require `TERRAIN_SHADOW_EXPECTED_CAST_SHADOW` to be either `true` or `false`.
  - Open `/?diagnostic-dpr=1`, wait for `runtimeReady`, hide the opening overlay/show the HUD as the existing smoke tests do, and await `requestAllPartyAssets()`.
  - Warm up for 2 seconds.
  - Collect 30 distinct frame samples by waiting for `frameDiagnostics.frameIndex` to advance before each read.
  - Record `lastInterval`, `renderDuration`, `callbackDuration`, `movementUpdateDuration`, `rendererInfo.render`, and `rendererInfo.memory`.
  - Assert the observed caster flag equals the expected mode and receiver remains enabled.
  - Attach the raw JSON and a full-page PNG screenshot; write the JSON to the supplied output path.
- [x] **Step 2: Register the title in CI shard coverage**
  - Add the exact test title to `testTitles`.
  - Add a browser assignment using Chromium shard `09` and WebKit shard `02`, with tags `@chromium-09` and `@webkit-02` plus `@terrain-shadow-benchmark`.
- [ ] **Step 3: Verify test coverage and normal-CI skip behavior**
  - Run: `npm test -- --run src/architecture/e2e-shard-coverage.integration.test.ts`
  - Expected: PASS; the new test is present in the coverage manifest.
  - Run the normal WebKit group 2 E2E selection with no benchmark environment variables.
  - Expected: the benchmark test is reported skipped and does not perform benchmark sampling.

### Task 2: Add the paired manual GitHub Actions workflow

**Files:**
- Create: `.github/workflows/terrain-shadow-ab-benchmark.yml`

**Interfaces:**
- Consumes: `e2e/terrain-shadow-benchmark.spec.ts`, current checkout's `src/main.ts`, `scripts/ci/collect-runner-resources.mjs`, and the existing Playwright project configuration.
- Produces: six per-run JSON files and screenshots, resource snapshots, and a job summary with median/p95 comparisons.

- [x] **Step 1: Add the manual workflow**
  - Trigger only on `workflow_dispatch`; use `ubuntu-24.04`, Node `24.22.1`, `npm ci`, `npm run copy:basis`, and `npx playwright install --with-deps webkit`.
  - Run all six measurements in one job on the same runner.
  - Alternate pair order: repetition 1 caster-on then caster-off; repetition 2 caster-off then caster-on; repetition 3 caster-on then caster-off.
  - For caster-on, require exactly one `ground.castShadow = false;` line, replace it with `true`, and verify the replacement before running Playwright.
  - For caster-off, restore `src/main.ts` from Git and verify the original `false` assignment.
  - Pass `TERRAIN_SHADOW_BENCHMARK=1`, the expected caster flag, and a unique output path to each Playwright invocation.
  - Capture runner resource diagnostics before and after each mode.
  - Restore `src/main.ts` in an `always()` cleanup step and require `git diff --exit-code -- src/main.ts`.
  - Upload JSON, screenshots, and resource diagnostics with 14-day retention.
- [x] **Step 2: Add the summary calculation**
  - Read all six JSON outputs.
  - Calculate per-mode median and p95 for frame interval, render duration, callback duration, and renderer counters.
  - Report absolute and percentage differences, sample counts, run SHA, and repetition order to `GITHUB_STEP_SUMMARY`.
  - Do not label a change as an improvement if either mode has missing or invalid samples.
- [ ] **Step 3: Verify workflow structure**
  - Run repository CI workflow checks and E2E shard coverage tests.
  - Confirm the workflow has no push/deploy side effects and no production source changes.
  - Confirm the workflow is manually runnable after it exists on the default branch.

### Task 3: Review and evidence gate

**Files:**
- Review all changed files in this branch.
- Update: GitHub Issue #234 with workflow and run evidence.

- [ ] **Step 1: Run the complete required CI**
  - Confirm all required jobs succeed on the PR commit.
- [ ] **Step 2: Perform Superpowers review**
  - Validate each review finding against the diff and tests.
  - Resolve all valid findings; require zero outstanding review comments.
- [ ] **Step 3: Merge only after the repository's merge conditions are satisfied**
  - Verify CI success, review cleanliness, mergeability, and current base SHA.
- [ ] **Step 4: Dispatch the benchmark from default-branch Actions UI**
  - GitHub only exposes `workflow_dispatch` after the workflow file is on the default branch.
  - The current GitHub MCP connection does not expose a workflow-dispatch write action; if still unavailable after merge, run it from the Actions tab.
- [ ] **Step 5: Analyze and record the six runs**
  - Compare medians and p95 values, inspect resource pressure, and review both mode screenshots.
  - Report the measured effect and limitations in Issue #234; do not infer visual or performance improvement without evidence.
