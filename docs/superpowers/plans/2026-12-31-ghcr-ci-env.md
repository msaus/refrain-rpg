# GHCR Playwright CI Environment Propagation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ensure GHCR Playwright containers inherit CI mode and therefore use the same single-worker configuration as ordinary GitHub Actions jobs.

**Architecture:** Keep the existing composite action and Docker argument array. Add an executable contract assertion to the existing CI diagnostics test, then pass `CI=true` into the container environment. No game runtime or timeout changes.

**Tech Stack:** GitHub Actions composite action, Docker, Node.js built-in test runner.

**Spec:** GitHub Issue #232.

## Global Constraints
- Preserve `--rm`, `--init`, unique container naming, and scoped cleanup.
- Keep `--ipc=host` Chromium-only.
- Do not change game movement/rendering logic or test timeouts.
- Verify the test fails before implementation and passes after it.

## Review Focus
- Missing CI environment propagation must be caught by the contract test.
- Chromium-only IPC behavior must remain unchanged.
- Container cleanup and resource diagnostics must remain intact.
- WebKit must run with one worker under the containerized CI environment.
- The focused WebKit group must pass repeatedly without masking failures.

---

### Task 1: Add a failing CI environment contract

**Files:**
- Modify: `scripts/ci/runner-resource-diagnostics.test.mjs`
- Test: existing `node --test scripts/ci/runner-resource-diagnostics.test.mjs` workflow step

**Interfaces:**
- Consumes: existing GHCR composite action contract test conventions.
- Produces: a test requiring the GHCR Docker argument array to include `-e CI=true`.

- [ ] Add the assertion that the run step passes `CI=true` to Docker.
- [ ] Run the existing test and verify it fails specifically because CI propagation is missing.
- [ ] Implement the minimal `docker_args` addition in `.github/actions/ghcr-e2e-consumer/action.yml`.
- [ ] Run the contract test and the full unit test suite; verify all pass.

### Task 2: Verify the runtime behavior

**Files:**
- No further production files unless the focused run reveals another root cause.

- [ ] Run all three GHCR WebKit group 2 repetitions.
- [ ] Confirm each reports one Playwright worker and passes all 11 tests.
- [ ] Compare frame intervals, render duration, CPU pressure, and elapsed time with baseline.
- [ ] Run full required CI and resolve any valid review findings before merge.
