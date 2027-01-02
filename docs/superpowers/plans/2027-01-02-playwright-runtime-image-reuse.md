# Content-addressed Playwright Runtime Reuse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Skip redundant Chromium/WebKit runtime image builds and Buildx setup when identical runtime inputs already exist in GHCR, while measuring image pulls and preserving digest pinning.

**Architecture:** Each trusted browser image job hashes the Dockerfile and Node/npm/Playwright dependency manifests, derives a browser-specific tag, and inspects GHCR before Buildx setup. A valid existing manifest supplies the immutable digest output; only a confirmed missing manifest triggers setup-buildx and build/push. Unexpected lookup errors fail closed. The shared consumer action records pull duration. zstd remains a manual benchmark experiment until validated.

**Tech Stack:** GitHub Actions, Docker 28 / Buildx, GHCR, Bash, Node.js, Vitest, Playwright 1.66.1.

**Spec:** docs/superpowers/specs/2027-01-02-playwright-runtime-image-reuse-design.md

## Global Constraints

- Hash exactly .github/ci/playwright-runtime.Dockerfile, package.json, and package-lock.json.
- Keep browser names distinct in content-addressed tags.
- Consumers must continue to use immutable digest references.
- Only explicit manifest-not-found is a cache miss; auth/network/parse failures fail the job.
- Keep package-write permission only on trusted build jobs; consumers remain package-read only.
- Preserve 10 Chromium, 3 WebKit, and 3 visual-review jobs and all filters/artifacts.
- Fork fallback is permitted only when both image-build jobs are skipped.
- Do not introduce R2 or paid storage.
- Do not enable zstd in production in this PR.

## Review Focus

- A registry authentication failure must not be mistaken for a missing tag.
- A malformed or missing digest on an existing tag must fail rather than build or fall back.
- The same content hash must produce stable tags independent of the commit SHA.
- Chromium and WebKit tags must not collide.
- The consumer image reference must remain digest-pinned.
- BuildKit cache export must run only on an actual image build.
- A failed image lookup/build must not activate fork fallback.

---

### Task 1: Add failing workflow contract tests

**Files:**
- Modify: src/architecture/ci-playwright-runtime.test.ts

**Interfaces:**
- Each build job computes a runtime-input SHA-256 and browser-specific content tag.
- Each build job inspects the tag before docker/setup-buildx-action.
- Existing digest output is selected on a cache hit; build action digest is selected on a cache miss.
- The shared consumer action records pull milliseconds.

- [ ] Add tests asserting the hash inputs and browser-specific tags are content-derived, not commit-derived.
- [ ] Add tests asserting registry inspection precedes Buildx setup and build/push.
- [ ] Add tests asserting Buildx setup, build/push, and GHA cache export are conditional on a confirmed cache miss.
- [ ] Add tests asserting only missing-manifest output is a cache miss and unexpected errors exit nonzero.
- [ ] Add tests asserting the output digest chooses existing registry digest on hit and build output on miss.
- [ ] Add tests asserting consumers still receive digest-pinned references and record pull duration.
- [ ] Run the focused Vitest file and verify RED for the missing cache-hit contract, not a test setup error.

### Task 2: Implement content-addressed GHCR reuse

**Files:**
- Modify: .github/workflows/ci.yml

- [ ] Compute a deterministic hash from the three declared runtime input files.
- [ ] Construct browser-specific chromium-<hash> / webkit-<hash> tags.
- [ ] Inspect each tag with preinstalled Buildx before running the Buildx setup action.
- [ ] Parse and validate the existing sha256 digest.
- [ ] Treat only a registry-reported missing manifest as a cache miss; fail for other errors.
- [ ] Run Buildx setup and build/push only on cache miss.
- [ ] Export the selected existing-or-new digest from each build job.
- [ ] Preserve package permissions, trusted-event guard, E2E dependencies, and fork fallback semantics.
- [ ] Verify the focused contract tests turn GREEN.

### Task 3: Record actual Docker pull time

**Files:**
- Modify: .github/actions/run-playwright-in-runtime/action.yml

- [ ] Measure wall-clock milliseconds around docker pull "$IMAGE".
- [ ] Emit a stable DOCKER_PULL_MILLISECONDS=<n> log line.
- [ ] Add the measured value to GITHUB_STEP_SUMMARY.
- [ ] Preserve digest-pinned image input, container launch flags, UID/GID, npm cache, workspace mount, tests, and cleanup.

### Task 4: Verify and measure

**Files:**
- Verify: ci.yml, consumer action, architecture tests, classifier tests, runtime Dockerfile.

- [ ] Run focused contract tests, full unit tests, typecheck, and production build.
- [ ] Verify YAML parsing and review shell conditions for cache-hit, cache-miss, auth-error, and malformed-digest cases.
- [ ] Run exact-head CI; all 10 Chromium, 3 WebKit, and 3 visual-review groups must pass.
- [ ] Confirm cache-hit PR CI skips both Buildx setup and build/push jobs while still passing all consumers.
- [ ] Record exact per-job pull times and compare with baseline median 19.482s.
- [ ] Compare image-build job durations and total workflow wall time against the pre-change run.
- [ ] Complete Superpowers review, classify Critical / Important / Minor, fix valid findings, and ensure zero unresolved review threads.
- [ ] Update Issue #420 with exact tested SHA, run ID, hit/miss evidence, pull timings, and zstd decision.

### Task 5: Controlled zstd A/B experiment (separate PR if needed)

**Files:**
- Modify only the manual benchmark workflow and its contract tests.

- [ ] Add gzip vs zstd level-3 image variants using identical browser runtime inputs.
- [ ] Force recompression for all inherited layers and inspect every published layer media type.
- [ ] Run three identical repetitions for Chromium, WebKit, and visual review.
- [ ] Record image bytes, build/push time, cold pull time, test time, and workflow wall time.
- [ ] Adopt zstd only if all Docker pulls and Playwright tests pass and the measured end-to-end result improves reliably.
