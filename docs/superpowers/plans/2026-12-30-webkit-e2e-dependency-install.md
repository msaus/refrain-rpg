# WebKit E2E dependency setup experiment Implementation Plan

> **For agentic workers:** Follow the steps in order; this is a focused workflow-only experiment.

**Goal:** Determine whether WebKit E2E can run on GitHub's `ubuntu-24.04` runner without repeating Playwright's system dependency installation.

**Architecture:** Keep the current three WebKit matrix jobs and browser cache. Change only the WebKit install command; preserve `--with-deps` for Chromium.

**Tech Stack:** GitHub Actions, Playwright 1.66.1, Ubuntu 24.04.

**Spec:** `docs/superpowers/specs/2026-12-30-webkit-e2e-dependency-install-design.md`

## Global Constraints

- Keep the three WebKit matrix groups and existing browser cache.
- Do not change browser versions, test selection, worker count, or application code.
- Preserve Chromium's existing dependency installation.

## Review Focus

- WebKit browser binaries must still be installed/restored before test execution.
- All three WebKit groups must launch WebKit successfully without APT dependency setup.
- Chromium E2E and visual-review setup must remain unchanged.

---

### Task 1: Isolate WebKit browser installation

**Files:**
- Modify: `.github/workflows/ci.yml`

- [x] **Step 1: Record baseline** — cache hits and approximately 32 seconds of APT setup observed in WebKit group 1 and 3 on run #1090.
- [x] **Step 2: Change only the WebKit install step** — use `npx playwright install webkit` when `matrix.browser == 'webkit'`; retain `--with-deps` for other browser jobs.
- [ ] **Step 3: Run exact-head CI** — verify all three WebKit groups, Chromium groups, visual-review groups, and core checks.
- [ ] **Step 4: Compare logs** — record WebKit setup durations and check for missing-library or browser-launch errors.
- [ ] **Step 5: Self-review and decide** — retain the change only if CI is green and setup savings are confirmed; otherwise revert.
