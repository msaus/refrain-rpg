# Reuse the Playwright Runtime in Standard CI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove repeated Playwright browser and Linux dependency installation from trusted standard CI jobs by consuming one browser-specific immutable GHCR runtime image per workflow run.

**Architecture:** Add one conditional image-build job after change detection. It builds and publishes Chromium and WebKit images from the existing pinned runtime Dockerfile, exposing digest-pinned references. E2E and visual-review jobs use a shared local composite action to pull and run tests in the matching image. Fork PRs skip image publication and retain the current host installation path.

**Tech Stack:** GitHub Actions, Docker Buildx, GHCR, Ubuntu 24.04, Node.js 24.22.1, npm 11.19.1, Playwright 1.66.1, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-31-reuse-playwright-runtime-in-ci.md`

## Global Constraints
- Preserve all existing E2E and visual-review matrix selections and artifact names.
- Pin runtime image references by digest, never mutable tags in consumer steps.
- Build/push only for trusted same-repository PRs and pushes; fork PRs must retain a safe host-runner fallback.
- Scope `packages: write` to the image-build job and `packages: read` to consumers.
- Run containers as the hosted runner UID/GID and use a container-local npm cache.
- Keep checkout and artifact upload on the hosted runner.
- Do not introduce R2 or paid storage.

## Review Focus
- Fork PRs must not be blocked by a skipped image-build dependency.
- Image-build job must not execute untrusted fork-controlled Dockerfile code with package-write permission.
- The browser and OS dependency versions in the image must match the existing lockfile and Playwright version.
- Container-generated artifacts must remain writable by the host runner.
- Digest outputs must be nonempty before consumers start.
- Visual-review jobs must use Chromium, not WebKit.

---

### Task 1: Add workflow contract tests (RED)

**Files:**
- Create: `src/architecture/ci-playwright-runtime.test.ts`

- [ ] Assert a conditional `build-playwright-runtime` job exists and is required by E2E and visual-review jobs.
- [ ] Assert the build job is restricted to pushes and same-repository PRs and has package-write permission only locally.
- [ ] Assert E2E and visual-review consumers use the shared composite action and digest outputs.
- [ ] Assert the fork fallback retains `npx playwright install --with-deps`.
- [ ] Assert the shared action runs Docker as the runner UID/GID, uses `/tmp/npm-cache`, mounts the workspace, and runs the original project/grep selection.
- [ ] Run the focused Vitest file and verify it fails for the missing CI integration.

### Task 2: Add a shared runtime consumer action (GREEN)

**Files:**
- Create: `.github/actions/run-playwright-in-runtime/action.yml`

- [ ] Define required inputs for image digest, project, and grep selection.
- [ ] Pull the digest-pinned image and run `npm ci`, `npm run copy:basis`, and the selected Playwright test inside it.
- [ ] Preserve test output and write `test-results/` to the bind-mounted workspace.
- [ ] Verify focused workflow contract tests pass.

### Task 3: Integrate image build and runtime consumers

**Files:**
- Modify: `.github/workflows/ci.yml`

- [ ] Add a build job after change detection, only for non-fork events, with scoped `packages: write`.
- [ ] Build and push browser-specific images from the existing Dockerfile, using GitHub Actions cache and commit-specific tags.
- [ ] Export immutable digest references as job outputs.
- [ ] Update E2E and visual-review jobs to use the shared action when images are available.
- [ ] Preserve a host-runner fallback for fork PRs, including setup-node, npm cache, browser cache, and `playwright install --with-deps`.
- [ ] Preserve artifact upload steps, names, and retention exactly.
- [ ] Run focused tests and full Vitest suite.

### Task 4: Verify and compare

**Files:**
- Verify: `ci.yml`, composite action, contract test, existing runtime Dockerfile.

- [ ] Run full unit tests, typecheck, and production build.
- [ ] Verify workflow YAML syntax and inspect permissions/expressions.
- [ ] Run CI on the branch; verify all Chromium, WebKit, and visual-review groups execute in the expected image.
- [ ] Compare install/environment setup duration with the previous run, including image build and pull overhead.
- [ ] Inspect logs and artifact ownership; verify fork fallback logic statically and through contract tests.
- [ ] Self-review the full diff; resolve all Critical and Important findings before pushing/PR.
- [ ] Create PR with `Closes #227`; do not merge until CI and review are clean.
