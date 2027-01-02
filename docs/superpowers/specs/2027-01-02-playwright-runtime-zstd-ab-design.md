# Playwright GHCR zstd A/B Benchmark — Design

Date: 2027-01-02
Issue: #420

## Intent

Measure whether zstd-compressed Chromium and WebKit Playwright runtime images improve GHCR cold-pull and total E2E time enough to justify the additional compression work. This is a manual benchmark only. Production CI remains on the current gzip/default image output until all real Docker consumers have pulled and executed the zstd images successfully and the measurements show a reliable end-to-end improvement.

## Current Evidence

- The existing benchmark workflow is manual (workflow_dispatch) and compares host-installed browsers, a shared artifact, and gzip GHCR runtime images.
- The representative matrix covers three repetitions each of Visual Review group 2, Chromium E2E group 1, and WebKit E2E group 2.
- The gzip GHCR benchmark previously measured compressed layers at 564,232,188 bytes for Chromium and 495,448,752 bytes for WebKit.
- The latest 16-consumer CI baseline recorded Docker pull durations of 8.017–23.417 seconds, median 19.482 seconds.
- The current Ubuntu 24.04 hosted runner image lists Docker 28.0.4, Docker Buildx 0.39.1, and zstd 1.6.0. Actual GHCR pulls by the runner's Docker daemon remain the compatibility test; installed tool versions alone do not prove compatibility.
- Docker's registry exporter supports zstd compression, configurable compression levels, and force-compression for layers reused from base images. Level 3 maps to the default balanced zstd setting. See Docker exporter documentation.

## Chosen Design

### 1. Keep the benchmark manual and production unchanged

Add zstd images only to .github/workflows/ci-runtime-benchmark.yml. Do not alter .github/workflows/ci.yml or the production Playwright Dockerfile. The default-branch workflow remains workflow_dispatch-only. For the one-time benchmark in this PR, temporarily add a push trigger restricted to this exact feature branch and this workflow file; remove that temporary trigger after the benchmark completes and before merge.

### 2. Build a second, separately tagged image pair

After the baseline, artifact, and existing gzip GHCR consumers finish, build:
- <repository>/refrain-rpg-playwright-runtime:<commit>-chromium-zstd
- <repository>/refrain-rpg-playwright-runtime:<commit>-webkit-zstd

Use the same Dockerfile, platform, Node/npm/Playwright pins, and build args as the gzip image. Use the registry exporter with:
- compression=zstd
- compression-level=3
- force-compression=true
- oci-mediatypes=true

Use separate GHA cache scopes for zstd exports to avoid concurrent writers overwriting the gzip cache. The zstd build runs after the gzip consumers so the approaches do not contend for the same runners or registry bandwidth.

### 3. Verify the published manifest, not just the build flags

Resolve the linux/amd64 child manifest from the top-level image index. Read every layer entry and require its mediaType to equal application/vnd.oci.image.layer.v1.tar+zstd. Fail the benchmark if any layer remains gzip or another format; force-compression is required because base-image layers may otherwise retain their original gzip blobs.

Record each browser's total compressed layer bytes and digest.

### 4. Run real consumers

Run the exact same representative test selections used by the gzip GHCR approach:
- Visual Review group 2, Chromium desktop, three repetitions.
- Chromium E2E group 1, Chromium desktop, three repetitions.
- WebKit E2E group 2, WebKit mobile, three repetitions.

Reuse the existing GHCR consumer composite action so the only variable is the image compression. Keep Chromium/visual consumers at max-parallel 3 and WebKit at max-parallel 1. The consumer action already records PULL_MILLISECONDS and TEST_SECONDS and uploads resource diagnostics.

A successful image build is not sufficient: every zstd image must be pulled by the hosted runner's Docker daemon and the Playwright suite must run successfully inside it.

## Measurements

For gzip and zstd, compare:
- Total compressed layer bytes per browser.
- Build and push job duration.
- Cold Docker pull milliseconds from all three repetitions.
- Playwright TEST_SECONDS for the same three test selections.
- Full workflow wall time.

Use medians for the three repeated samples and show each raw value. Do not infer improvement from image size alone. If pull time decreases but build/push or test/decompression time increases enough to make total CI slower, do not adopt zstd.

## Non-goals

- No production compression change.
- No Dockerfile cleanup or dependency pin changes.
- No shard-count, grep, or coverage changes.
- No R2 or paid storage.
- No zstd fallback in production if a pull fails.

## Acceptance

1. The workflow remains manual and isolated from production CI.
2. Both zstd images publish successfully using the same runtime inputs as gzip.
3. Every linux/amd64 layer has the expected OCI zstd media type.
4. All nine zstd consumers pull and run successfully.
5. Compressed bytes, build/push duration, pull milliseconds, test seconds, and total workflow duration are recorded and compared with gzip.
6. A production adoption recommendation is evidence-based; if Docker pull compatibility or end-to-end performance is not proven, retain gzip.
