# CI Runtime Change Detection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Avoid unnecessary browser E2E runs for docs, architecture-only, and unrelated workflow changes while preserving core validation.

**Architecture:** A pure Node ESM classifier owns the changed-path policy and exposes both a testable function and a stdin-to-GitHub-outputs CLI. The CI workflow only gathers changed paths and delegates classification to that helper, eliminating duplicated shell path rules.

**Tech Stack:** Node.js 24 ESM, Vitest, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-29-ci-runtime-change-detection-design.md`

## Global Constraints
- `run_core=true` for every non-empty changed-path set.
- `run_e2e=true` only for the explicit browser-runtime inputs in the spec.
- `src/architecture/**`, docs, and non-CI workflows must skip browser E2E.
- `.github/workflows/ci.yml` itself must trigger browser E2E.
- Preserve all existing browser tests, one Playwright worker per runner, asset validation, and Vercel Remote Cache.

## Review Focus
- A mixed change set containing one runtime path must still trigger E2E.
- `.github/workflows/ci.yml` must be distinguished from `.github/workflows/cloudflare-preview.yml`.
- Windows-style separators and leading `./` must normalize consistently.
- Empty path lists and blank lines must not trigger jobs.
- Read-only/CI helper scripts must not be confused with runtime asset scripts.

---

### Task 1: Pure change-classification contract

**Files:**
- Create: `scripts/ci/classify-changes.test.mjs`
- Modify: `vitest.config.ts`

**Interfaces:**
- Test the future export `classifyChangedFiles(paths: string[]): { runCore: boolean; runE2E: boolean }`.
- The module under test will be `scripts/ci/classify-changes.mjs`.

- [ ] **Step 1: Add Vitest discovery for the new Node ESM test file** by including `scripts/ci/**/*.test.mjs` alongside the existing `src/**/*.test.ts` pattern.
- [ ] **Step 2: Write failing tests** for empty input, docs/architecture/unrelated-workflow changes, every runtime path family, mixed paths, and slash normalization. Use a safe dynamic import fallback so RED is an assertion failure rather than a module-resolution error.
- [ ] **Step 3: Run the targeted test to verify RED.**

Run: `npm test -- scripts/ci/classify-changes.test.mjs`

Expected: the new behavior assertions fail because the classifier export is not implemented.

### Task 2: Implement the pure classifier and CLI

**Files:**
- Create: `scripts/ci/classify-changes.mjs`
- Test: `scripts/ci/classify-changes.test.mjs`

**Interfaces:**
- Export `classifyChangedFiles(paths)` returning `{ runCore, runE2E }`.
- CLI reads newline-separated paths from stdin and writes exactly two GitHub Actions output lines.

- [ ] **Step 1: Implement path normalization and runtime-path classification** using only the spec's explicit allowlist.
- [ ] **Step 2: Run the targeted classifier tests to verify GREEN.**

Run: `npm test -- scripts/ci/classify-changes.test.mjs`

Expected: all classifier tests pass.

### Task 3: Delegate the Actions detector to the classifier

**Files:**
- Modify: `.github/workflows/ci.yml`
- Test: `scripts/ci/classify-changes.test.mjs`

- [ ] **Step 1: Replace both shell grep expressions** in `detect-changes` with `printf '%s\\n' "$changed" | node scripts/ci/classify-changes.mjs >> "$GITHUB_OUTPUT"`.
- [ ] **Step 2: Verify workflow-only and architecture-only cases** are represented in tests and no path glob remains duplicated in YAML.
- [ ] **Step 3: Run the full core test suite and typecheck.**

Run: `npm test` and `npm run typecheck`

Expected: all unit/architecture tests and typecheck pass.

### Task 4: Exact-head CI and merge

**Files:**
- Review: all files above.

- [ ] **Step 1: Rebase onto the latest `main` after PR #148 merges** so the classifier is integrated with the weighted browser/visual matrices.
- [ ] **Step 2: Verify the actual workflow outputs** for docs-only, architecture-only, non-CI workflow-only, and runtime-change sets.
- [ ] **Step 3: Require exact-head CI green and zero valid review findings.**
- [ ] **Step 4: Merge only when GitHub reports the PR mergeable and all required checks pass.**
