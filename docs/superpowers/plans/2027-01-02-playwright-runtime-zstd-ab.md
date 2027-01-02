# Playwright GHCR zstd A/B Benchmark Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement the plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a manual gzip-versus-zstd benchmark for the existing browser-specific Playwright runtime images without changing production CI.

**Architecture:** Extend the existing manual runtime benchmark with a second sequential GHCR build and consumer path. Build zstd images using the registry exporter at level 3 with force-compression, verify every published linux/amd64 layer media type, then run the same three-repetition Chromium/visual/WebKit test matrix through the existing GHCR consumer action. Record image bytes, build/push duration, pull milliseconds, test seconds, and total workflow duration.

**Tech Stack:** GitHub Actions, Docker Buildx, GHCR, Docker 28, Playwright 1.66.1, Vitest.

**Spec:** docs/superpowers/specs/2027-01-02-playwright-runtime-zstd-ab-design.md

## Global Constraints

- Keep the benchmark workflow_dispatch-only.
- Do not change production .github/workflows/ci.yml or the runtime Dockerfile.
- Use the same browser-specific Dockerfile, build args, platform, and test selections as gzip.
- Use compression=zstd, compression-level=3, force-compression=true, and OCI media types.
- Verify every published linux/amd64 layer is application/vnd.oci.image.layer.v1.tar+zstd.
- Reuse the existing GHCR consumer composite action and digest pinning.
- Keep three repetitions per test selection, Chromium max-parallel 3, and WebKit max-parallel 1.
- Run zstd after gzip consumers to avoid cross-approach runner and registry contention.
- Do not adopt zstd in production unless all consumers pass and end-to-end measurements improve.

## Review Focus

- Missing force-compression must be caught because inherited base layers could remain gzip.
- A mixed-media-type image must fail verification rather than be reported as zstd.
- A zstd image that publishes but cannot be pulled by Docker must fail the consumer jobs.
- Chromium and WebKit must use separate image tags, cache scopes, and digest outputs.
- The zstd jobs must not run concurrently with gzip consumers.
- Existing baseline/artifact/gzip benchmark selections and outputs must remain intact.
- The production CI workflow and Dockerfile must remain unchanged.

---

### Task 1: Add failing benchmark contract tests

**Files:**
- Modify: src/architecture/ci-runtime-benchmark.test.ts

- [ ] Assert the manual workflow contains zstd build and consumer jobs for both browsers.
- [ ] Assert the zstd build runs after the gzip consumer jobs and retains the baseline/artifact success guard.
- [ ] Assert registry exporter options include zstd level 3, force-compression, and OCI media types.
- [ ] Assert zstd tags and GHA cache scopes are distinct from gzip.
- [ ] Assert raw manifest inspection resolves linux/amd64 and fails unless every layer uses the OCI zstd media type.
- [ ] Assert the same representative test selections and three repetitions run for zstd consumers.
- [ ] Assert WebKit zstd consumers remain serial and Chromium/visual zstd consumers retain max-parallel 3.
- [ ] Assert production ci.yml and the Dockerfile contain no zstd compression change.
- [ ] Run the focused Vitest file and verify the expected missing-zstd-job assertions fail.

### Task 2: Add zstd image build and manifest verification

**Files:**
- Modify: .github/workflows/ci-runtime-benchmark.yml

- [ ] Add build-ghcr-zstd-image after baseline, artifact consumers, and gzip consumers; use always() with explicit baseline/artifact success checks so a gzip consumer failure does not prevent zstd diagnostics.
- [ ] Build separate Chromium and WebKit tags with the registry exporter, zstd level 3, force-compression, and OCI media types.
- [ ] Use distinct zstd GHA cache scopes.
- [ ] Export image names and digests for the consumer jobs.
- [ ] Resolve linux/amd64 child manifests and assert every layer's mediaType is application/vnd.oci.image.layer.v1.tar+zstd.
- [ ] Record total compressed layer bytes and digest per browser.

### Task 3: Add zstd consumer matrix

**Files:**
- Modify: .github/workflows/ci-runtime-benchmark.yml

- [ ] Add Chromium/visual zstd consumers with the same six matrix entries and max-parallel 3.
- [ ] Add WebKit zstd consumers with the same three matrix entries and max-parallel 1.
- [ ] Use the existing GHCR consumer composite action, image digest pinning, and unique artifact names.
- [ ] Preserve the gzip consumer jobs unchanged.
- [ ] Verify focused benchmark tests turn GREEN.

### Task 4: Execute and analyze the manual A/B benchmark

- [ ] Temporarily add a push trigger restricted to branch perf/issue-420-playwright-runtime-zstd-benchmark and path .github/workflows/ci-runtime-benchmark.yml; this is only to execute the benchmark from the connected GitHub workflow integration.
- [ ] Run the workflow on a commit containing no production Dockerfile change.
- [ ] Remove the temporary branch-scoped push trigger after the run; keep workflow_dispatch as the only trigger in the merged default branch.
- [ ] Verify both zstd image manifests have only zstd layers.
- [ ] Verify all nine zstd consumer jobs pull and pass.
- [ ] Collect all gzip/zstd compressed byte counts, build/push durations, pull milliseconds, test seconds, and total wall times.
- [ ] Calculate medians from the three repetitions for each test selection and browser.
- [ ] Recommend production adoption only if Docker pulls work and end-to-end CI time improves; otherwise retain gzip and document why.

### Task 5: Review

- [ ] Complete Superpowers review and classify Critical / Important / Minor.
- [ ] Fix valid Critical and Important findings.
- [ ] Leave zero unresolved review threads.
- [ ] Update Issue #420 with raw run evidence and the zstd decision.
