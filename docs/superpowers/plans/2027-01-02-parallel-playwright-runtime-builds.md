# Parallel Playwright Runtime Builds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce CI critical-path latency by running browser-specific Playwright runtime image builds independently and unblocking Chromium visual review without waiting for WebKit.

**Architecture:** Replace the combined runtime build job with two independently published jobs. The E2E matrix waits for both outputs, while visual review waits only for the Chromium output. Existing image digest pinning, fork fallback, test matrices, artifacts and permissions remain unchanged.

**Tech Stack:** GitHub Actions, Docker Buildx, GHCR, Playwright, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2027-01-02-parallel-playwright-runtime-builds-design.md`

## Global Constraints

- Use `ubuntu-24.04` and the existing 40-minute image-build timeout.
- Publish images only for trusted same-repository PRs or pushes, with `contents: read` and `packages: write`.
- Preserve immutable digest outputs, browser-specific image tags and `playwright-chromium` / `playwright-webkit` BuildKit cache scopes.
- Do not modify the Dockerfile, test filters, shard counts, screenshots, test assertions, worker count or application code.
- E2E uses the existing fallback only when both image builds are skipped for an untrusted fork PR; a build failure must fail closed.
- Visual review uses the Chromium runtime only and must not depend on WebKit image publication.

## Review Focus

- A failed Chromium build must not permit visual-review to run its fork fallback.
- A failed WebKit build must prevent the mixed-browser E2E matrix from silently falling back.
- Fork PRs must still run the existing fallback after both trusted-image jobs are skipped.
- Every matrix browser must resolve its own immutable digest output.
- Image cache scopes must remain browser-specific so parallel builds do not overwrite each other's cache.

---

### Task 1: Specify the new dependency graph with a failing architecture test

**Files:**
- Modify: `src/architecture/ci-playwright-runtime.test.ts`

**Interfaces:**
- Consumes the current workflow at `.github/workflows/ci.yml`.
- Requires jobs `build-chromium-runtime` and `build-webkit-runtime`.
- E2E consumes both jobs' digest outputs.
- Visual review consumes only the Chromium digest output.

- [ ] Add a test proving both image build jobs exist independently and retain browser-specific tags/cache scopes.
- [ ] Add a test proving E2E waits for both image jobs, while visual review waits only for Chromium.
- [ ] Add a test proving the safe fork fallback runs only when both image jobs are skipped.
- [ ] Verify RED against the current combined workflow: the new contract must fail because the two independent jobs do not yet exist.

### Task 2: Split browser runtime publishing into parallel jobs

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- `build-chromium-runtime` produces `outputs.image_chromium`.
- `build-webkit-runtime` produces `outputs.image_webkit`.
- Each output is the exact image name plus the digest returned by its own Buildx publish step.
- E2E references both outputs in its `needs` and chooses the correct digest from `matrix.browser`.
- Visual review references only `needs.build-chromium-runtime.outputs.image_chromium`.

- [ ] Split the existing build job without changing image definitions, tags, permissions or cache scopes.
- [ ] Update E2E dependency conditions to require both successful builds, or both skipped builds for fork fallback.
- [ ] Update visual-review dependency and image expression to depend only on Chromium.
- [ ] Preserve all E2E and visual-review matrices, fallbacks and artifact upload steps.

### Task 3: Verify and review

**Files:**
- Verify: `src/architecture/ci-playwright-runtime.test.ts`, `.github/workflows/ci.yml`.
- Update: GitHub Issue #390 progress and this plan with measured results.

- [ ] Verify the new architecture assertions pass after the workflow change.
- [ ] Run the complete unit suite, typecheck, production build, character asset validation and glTF validation through exact-head CI.
- [ ] Inspect all CI jobs and verify the E2E/visual-review coverage and artifacts are unchanged.
- [ ] Review the complete diff and classify findings as Critical / Important / Minor; resolve valid Critical and Important findings and leave zero unresolved review threads.
- [ ] Compare exact job start/end times and workflow wall time against the sequential-build baseline; do not claim the three-minute target without evidence.
