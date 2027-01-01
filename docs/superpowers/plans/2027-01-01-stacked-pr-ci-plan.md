# Stacked Pull Request CI Trigger Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run the existing GitHub Actions CI for pull requests targeting any base branch, including stacked PRs.

**Architecture:** Keep the current workflow graph and all job-level conditions intact. Remove only the base-branch filter from the `pull_request` event and pin that behavior with a Node built-in test in the existing change-classification test suite.

**Tech Stack:** GitHub Actions YAML, Node.js built-in test runner, TypeScript/Vitest project CI.

**Spec:** `docs/superpowers/specs/2027-01-01-stacked-pr-ci-design.md`

## Global Constraints
- Preserve `push.branches: [main]`.
- Preserve all CI jobs, permissions, fork guards, cache configuration, change classification, E2E and visual-review behavior.
- Add no dependencies.
- Do not claim local test execution; use exact-head GitHub Actions evidence.
- Do not merge until all required checks pass and review threads are resolved.

## Review Focus
- The `pull_request` trigger must include base branch names containing slashes.
- Pushes to non-main branches must remain excluded.
- Fork PRs must continue to skip OIDC and GHCR write paths.
- Existing path classification must continue to select core and E2E jobs correctly.
- YAML indentation and event nesting must remain valid.

---

### Task 1: Add a regression test (RED)

**Files:**
- Modify: `scripts/classify-e2e-changes.test.mjs`
- Test: `scripts/classify-e2e-changes.test.mjs`

- [x] Import `readFileSync` from `node:fs`.
- [x] Add a test that reads `.github/workflows/ci.yml` relative to the test file.
- [x] Extract the top-level `pull_request` event block and assert it does not contain a `branches` filter.
- [x] Run the existing `node --test scripts/classify-e2e-changes.test.mjs` in GitHub Actions and verify the new assertion fails against the current `branches: [main]` configuration (PR #292 RED run `53117179650`: 8 passed, 1 failed exactly on the missing stacked-PR trigger).

### Task 2: Apply the minimal workflow change (GREEN)

**Files:**
- Modify: `.github/workflows/ci.yml`

- [x] Remove only `branches: [main]` under `pull_request`.
- [x] Leave `push.branches: [main]` unchanged.
- [x] Do not modify job-level permissions, fork conditions, cache, or change classification.
- [x] Verify the regression test passes in GitHub Actions (run `53117264520`, Detect relevant changes: all 9 Node tests passed, 0 failed).

### Task 3: Verify behavior and review

**Files:**
- Review: `.github/workflows/ci.yml`
- Review: `scripts/classify-e2e-changes.test.mjs`

- [ ] Confirm a main-targeted PR creates the normal CI run.
- [ ] Confirm a non-main-targeted stacked PR creates a CI run after the trigger change is available on its base branch.
- [ ] Confirm main push trigger remains restricted to `main`.
- [ ] Inspect exact-head check-runs and all job results.
- [ ] Perform Superpowers code review; classify Critical / Important / Minor with evidence and fix valid Critical / Important findings.
- [ ] Resolve all review threads.
- [ ] Merge only after all required CI checks are green and the PR remains mergeable.
