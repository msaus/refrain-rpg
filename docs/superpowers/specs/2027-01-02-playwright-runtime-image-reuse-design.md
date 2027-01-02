# Content-addressed Playwright Runtime Reuse — Design

Date: 2027-01-02
Issue: #420

## Intent

Avoid rebuilding and republishing identical Chromium and WebKit Playwright runtime images on every trusted CI run. Resolve an existing browser-specific image tag to its immutable digest before starting Docker Buildx, and skip Buildx setup, image build/push, and GHA cache export when the exact runtime inputs already exist in GHCR.

A second controlled experiment will measure zstd layer compression and pull time. It is not enabled in production until Docker pull compatibility and end-to-end measurements are green.

## Current Evidence

- Main CI currently runs separate Chromium and WebKit image-build jobs for every run where run_e2e is true.
- Each job always runs docker/setup-buildx-action@v3, docker/build-push-action@v6, pushes a commit-SHA-specific tag, and exports cache-to: type=gha,mode=max.
- The runtime inputs are stable across application-only changes: .github/ci/playwright-runtime.Dockerfile, package.json, and package-lock.json.
- The image already contains one browser per image, pinned Node.js 24.22.1, npm 11.19.1, and Playwright 1.66.1. The lockfile resolves @playwright/test to 1.66.1.
- A successful full CI run #53301638484 on 2027-01-02 used all 16 browser consumers. Parsing their exact action logs gives pull durations from 8.017s to 23.417s, with a median of 19.482s (the midpoint of the 8th and 9th sorted samples). This is a single-run baseline, not a claim about every run.
- The Chromium image job took 36s and WebKit took 32s. Each spent 12s on Buildx setup; build/push took 5s for Chromium and 4s for WebKit; checkout took 9s in each job.
- The earlier GHCR benchmark recorded compressed layer sizes of 564,232,188 bytes (Chromium) and 495,448,752 bytes (WebKit), and median pull time 19.288s in its benchmark consumers. That benchmark's first GHCR consumer attempt failed due to a host-mounted npm-cache permission bug; that issue was subsequently addressed by the container-local cache path used in production.
- GitHub's current Ubuntu 24.04 runner image manifest lists Docker 28.0.4 and Docker Buildx 0.39.1. These are sufficient to test the Buildx imagetools lookup without installing a new builder; the exact runner logs remain the authoritative evidence.

## Chosen Design

### 1. Stable browser-specific content tags

Compute a short SHA-256 key over the contents of:
- .github/ci/playwright-runtime.Dockerfile
- package.json
- package-lock.json

Use tags:
- chromium-<runtime-input-hash>
- webkit-<runtime-input-hash>

The browser name is part of the tag, so the two independent image definitions cannot collide. Application source files are intentionally excluded: they are mounted into the container at runtime and do not affect the browser image.

Any Dockerfile, Node/npm/Playwright pin, project dependency or OS-runtime-input change changes the tag and triggers a new build.

### 2. Resolve before Buildx setup

Each trusted build job logs in to GHCR, computes its content-addressed tag, then runs docker buildx imagetools inspect using the runner's preinstalled Buildx client.

- If the manifest exists, parse and validate its sha256:<64 hex> digest, expose the digest as the job output, and skip Buildx setup, build/push, and GHA cache export.
- If the registry explicitly reports that the tag/manifest does not exist, mark a cache miss, set up Buildx, and build/push as today.
- Authentication, network, malformed manifest, or other unexpected lookup errors must fail the job. They must not be mistaken for a cache miss and must never activate the fork fallback.
- Consumers continue to use image@sha256:..., never the mutable tag.

The hash tag is content-addressed; the digest output is the immutable consumer reference.

### 3. Least privilege and fail-closed behavior

- Keep build jobs restricted to pushes and same-repository pull requests.
- Keep contents: read and packages: write scoped to image-build jobs.
- Consumers keep contents: read and packages: read.
- Preserve the existing E2E dependency on both successful image jobs.
- Preserve the fork fallback only when both image jobs are skipped; a cache lookup or build failure must not fall back.
- No R2, paid storage, workflow coverage reduction, or changes to browser test selection.

### 4. Pull timing

Instrument the existing composite action to report DOCKER_PULL_MILLISECONDS and add the measurement to each job summary. This allows exact per-job pull-time comparisons rather than inferring from total E2E duration.

## zstd Experiment (separate gated follow-up)

Docker Buildx supports zstd export and configurable compression levels. Current Docker 28 runner compatibility appears sufficient, but image-layer media types must be inspected and every actual GHCR consumer must successfully pull and run the image before any production switch.

The manual benchmark should compare the existing gzip image with zstd level 3 using identical Chromium, WebKit, and visual test selections and repeated runs. Record compressed layer bytes by browser; build and push duration; pull duration on fresh runners; actual Playwright test duration and success; and full benchmark wall time.

Use force-compression=true when testing so inherited base-image layers are recompressed too. Inspect the registry manifest and require every layer to use the expected zstd media type. Do not assume a smaller compressed image automatically means a faster job; include compression time and decompression/pull time. If any Docker pull fails, revert the experiment and retain gzip.

## Explicit Non-goals

- Do not change the Dockerfile contents or delete runtime files without image-size evidence.
- Do not change the E2E / visual-review shard count or filters.
- Do not change BuildKit cache mode until the content-addressed hit path is measured.
- Do not change Docker image compression in production as part of the initial hash-reuse PR.

## Acceptance

1. Unchanged runtime inputs hit an existing GHCR tag and expose its verified digest without running setup-buildx, build-push, or cache-to.
2. Changed runtime inputs miss the cache and build/push both required browser images.
3. Only a confirmed missing manifest is treated as a cache miss; all other lookup errors fail closed.
4. E2E and visual review still consume digest-pinned images, and the existing fork behavior and least-privilege permissions remain unchanged.
5. All 10 Chromium E2E, 3 WebKit E2E, and 3 visual-review groups remain intact.
6. Exact-head CI is green and records pull timings.
7. The zstd experiment is separately measured before any production adoption.
