# Official Playwright container benchmark Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Determine whether Microsoft's official Playwright container improves CI wall-clock time after including image initialization.

**Architecture:** Add a temporary three-job benchmark matrix on the experiment PR only. Existing host-runner E2E and visual-review jobs remain unchanged as the control group.

**Tech Stack:** GitHub Actions, Playwright 1.66.1, `mcr.microsoft.com/playwright:v1.66.1-noble`, Ubuntu 24.04.

**Spec:** `docs/superpowers/specs/2026-12-30-official-playwright-container-benchmark-design.md`

## Global Constraints

- Pin the container to Playwright 1.66.1 and Ubuntu 24.04 Noble.
- Preserve existing host-runner E2E and visual-review jobs unchanged.
- Do not install browser binaries or OS browser dependencies inside benchmark jobs.
- Preserve existing Playwright test commands, tags, browser projects, and worker count.
- Use `--ipc=host` for the container.

## Review Focus

- The benchmark condition must restrict extra jobs to this experiment PR branch only.
- The image tag must match the package-lock Playwright version exactly.
- The project Playwright package must still be installed through `npm ci`.
- Chromium shared-memory configuration must be present.
- Total duration must include image pull/initialization, not only test runtime.

---

### Task 1: Add an isolated official-container benchmark

**Files:**
- Modify: `.github/workflows/ci.yml`
- Modify: `docs/superpowers/specs/2026-12-30-official-playwright-container-benchmark-design.md`
- Modify: `docs/superpowers/plans/2026-12-30-official-playwright-container-benchmark.md`

**Interfaces:**
- Benchmark image: `mcr.microsoft.com/playwright:v1.66.1-noble`.
- Matrix entries: Chromium group 8, WebKit group 2, visual-review group 1.
- The existing host-runner matrix remains the control.

- [ ] **Step 1: Restore the previous WebKit-only experiment to baseline** — replace its conditional install steps with the exact original `npx playwright install --with-deps ${{ matrix.browser }}` step.
- [ ] **Step 2: Add the benchmark-only matrix** — gate it on pull requests from `perf/webkit-skip-deps-install`; set the official container image and `--ipc=host`.
- [ ] **Step 3: Install project dependencies only** — keep Node 24.22.1/npm 10.9.2 and `npm ci`; verify preinstalled browsers with `npx playwright install --list`; do not invoke browser installation or browser cache actions.
- [ ] **Step 4: Run representative suites** — execute the three matrix entries using the existing project/tag selectors.
- [ ] **Step 5: Validate workflow behavior** — confirm only the experiment PR gets the extra jobs and that the host-runner jobs are unchanged.
- [ ] **Step 6: Push and collect exact-head CI** — record each container job's total time and test time, then compare against matching host-runner jobs from run #1092.
- [ ] **Step 7: Self-review and decide** — keep only evidence-backed findings; do not migrate all jobs unless the measured result supports it.
