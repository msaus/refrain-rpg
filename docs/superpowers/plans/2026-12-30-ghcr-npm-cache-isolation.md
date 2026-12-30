# GHCR Benchmark npm Cache Isolation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make GHCR benchmark consumers run npm with a container-local writable cache, eliminating host cache ownership coupling.

**Architecture:** Keep the container running as the hosted runner UID/GID and preserve the pinned image digest. Remove the host npm-cache bind mount and set npm's cache path to `/tmp/npm-cache` inside each ephemeral container.

**Tech Stack:** GitHub Actions, Docker, Node.js 24.22.1, npm 11.19.1, Playwright 1.66.1, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-30-ci-runtime-reuse-benchmark-design.md`

## Global Constraints

- Do not modify `.github/workflows/ci.yml`.
- Preserve the benchmark's three test selections and three repetitions.
- Preserve host UID/GID execution and immutable GHCR image digests.
- Do not mount host `~/.npm` into the container.

## Review Focus

- A non-root container user must be able to create and write the npm cache directory.
- npm must use the isolated cache for both `npm ci` and subsequent npm scripts.
- The cache path must be ephemeral per container and must not affect the checked-out workspace.
- Browser binaries remain readable from `/ms-playwright`.

---

### Task 1: Add a failing architecture regression assertion

**Files:**
- Modify: `src/architecture/ci-runtime-benchmark.test.ts`

- [x] Require `npm_config_cache=/tmp/npm-cache` in GHCR consumer configuration.
- [x] Assert that the host `$HOME/.npm` bind mount is absent.
- [x] Run the targeted test and verify it fails against the current workflow for the missing isolated cache contract.

**RED evidence:** PR #220 CI Run #1174 (`52785425824`) failed exactly as intended: 1 benchmark architecture assertion failed because `npm_config_cache=/tmp/npm-cache` was absent; 40 other test files and 327 tests passed.

### Task 2: Isolate the GHCR consumer npm cache

**Files:**
- Modify: `.github/workflows/ci-runtime-benchmark.yml`

- [x] Add `-e npm_config_cache=/tmp/npm-cache` to the container invocation.
- [x] Remove the host npm cache bind mount.
- [x] Preserve all other runtime, identity, and test parameters.

### Task 3: Verify and review

**Files:**
- Verify: `src/architecture/ci-runtime-benchmark.test.ts`, `.github/workflows/ci-runtime-benchmark.yml`.

- [x] Run targeted architecture test, full unit suite, typecheck, and production build (CI #1175: 41 files, 328 tests passed; production build passed).
- [x] Validate workflow YAML through the successful GitHub Actions workflow parse and inspect the exact diff.
- [x] Confirm `.github/workflows/ci.yml` is unchanged (not present in PR changed files).
- [x] Perform Superpowers self-review: no valid Critical/Important findings remain.
- [x] Open PR #220 with `Closes #219`; exact-head CI #1175 passed and review threads are 0.

### Task 4: Re-run the benchmark

- [ ] Trigger the manual benchmark after the fix is merged.
- [ ] Verify all 9 GHCR consumer jobs pass.
- [ ] Compare Baseline, Artifact, and GHCR medians, transfer/setup overhead, sizes, and reliability.
- [ ] Keep production CI unchanged unless evidence supports a separate, reviewed follow-up.
