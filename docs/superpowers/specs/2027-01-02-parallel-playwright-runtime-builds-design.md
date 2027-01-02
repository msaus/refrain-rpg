# Parallel Playwright Runtime Build Design

## Goal

Shorten the browser-test critical path by allowing Chromium and WebKit runtime image publication to proceed concurrently, and remove the unnecessary WebKit build dependency from Chromium-only visual review.

## Current behavior

`.github/workflows/ci.yml` has a single `build-playwright-runtime` job. It initializes Buildx and publishes the Chromium runtime, then publishes the WebKit runtime in the same job. The full E2E matrix and the visual-review matrix both wait for this combined job. The visual-review matrix consumes only the Chromium image, so its wait includes unrelated WebKit build time.

## Proposed structure

- `build-chromium-runtime` publishes the Chromium image and exposes its immutable image digest.
- `build-webkit-runtime` publishes the WebKit image and exposes its immutable image digest.
- These jobs have identical trust, permissions, runner and timeout constraints, and use the existing distinct BuildKit cache scopes.
- The E2E matrix waits for both image jobs because its matrix contains both Chromium and WebKit projects. Its image selection remains based on the matrix browser and the matching digest output.
- The visual-review matrix waits only for `build-chromium-runtime`, which is the only image it consumes.
- Fork pull requests continue to skip image publication and use the existing browser-install fallback. E2E fallback is permitted only when both image builds were skipped; a failed image build must not silently fall back.

## Coverage and behavior constraints

- Do not delete or reduce any browser test, visual-review test, assertion, shard, tag, screenshot or artifact.
- Keep all 10 Chromium and 3 WebKit E2E shard assignments unchanged.
- Keep all three visual-review groups unchanged.
- Preserve immutable digest pinning, trusted-repository-only GHCR publication, least-privilege package permissions, and the current Playwright image definition.
- Do not modify gameplay code, test timeouts, browser worker count, or test semantics.

## Expected effect and measurement

The two image builds can run in parallel instead of sequentially. The E2E matrix still waits until both browser runtimes are available, while visual review can begin as soon as Chromium is available. Measure per-job start/end timestamps and end-to-end workflow duration before and after. Runner queue time must be separated from job execution time. The three-minute target is not considered achieved until a representative exact-head CI run demonstrates it.

## Rejected alternatives

- Removing the three visual-review tests: rejected because those tests capture separate character groups and are not assigned to the browser E2E matrix.
- Merging visual-review tests into arbitrary browser shards: rejected for this change because it changes shard scheduling and artifact organization, making it harder to isolate the effect of parallel image builds.
- Reducing browser shards or test assertions: rejected because it risks lengthening the longest serialized shard or reducing coverage.
- Replacing the pinned GHCR runtime with ad hoc browser installation: rejected because the previous benchmark established that GHCR execution can pass all 27 baseline/artifact/GHCR representative jobs after the container environment fixes.

## Acceptance criteria

1. Architecture tests prove Chromium and WebKit builds are separate jobs.
2. Architecture tests prove E2E waits for both builds and visual review waits only for Chromium.
3. Architecture tests prove the fork fallback remains restricted to both image jobs being skipped.
4. Production workflow preserves image tags, digests, BuildKit scopes, permissions, tests and artifacts.
5. Full exact-head CI passes and workflow timing is compared against the current sequential-build baseline.
