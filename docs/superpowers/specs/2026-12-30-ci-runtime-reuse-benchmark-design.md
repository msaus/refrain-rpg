# CI Runtime Reuse Benchmark Design

## Intent

Measure whether preparing Playwright once and reusing the runtime across isolated GitHub Actions jobs reduces end-to-end CI time without weakening test coverage or reliability.

The comparison is intended to inform a later production-CI decision. It must not change the production workflow while collecting evidence.

## Approaches

1. **Current cached setup (baseline):** each representative job independently installs npm dependencies, copies Basis assets, restores the Playwright browser cache, and runs `playwright install --with-deps`.
2. **Prepare job + artifact:** a preparation job installs npm dependencies, copies Basis assets, installs the lockfile-selected Chromium and WebKit browser binaries into a dedicated directory, and uploads one archive containing `node_modules`, `public/basis`, and browser binaries. Each consumer downloads the archive, installs its own OS-level browser dependencies, and runs the same test selection. Browser binaries can move between runners; apt-installed libraries cannot.
3. **Reusable minimal GHCR images:** build and publish separate immutable Chromium and WebKit images tagged by commit SHA. Each uses a multi-stage Ubuntu 24.04 Dockerfile: the build stage downloads checksum-verified Node.js 24.22.1, npm 11.19.1 and Playwright 1.66.1, and installs only the selected browser; the runtime stage copies Node and browser files, installs only the selected browser's runtime OS dependencies plus GNU time, and removes the temporary Playwright installer. Consumers pull only the image for their browser and run the same tests.

## Benchmark shape

- Manual-only `workflow_dispatch`; never runs automatically for pushes or pull requests.
- Use `ubuntu-24.04` for every hosted runner.
- Keep the representative test selections identical across approaches:
  - Character gallery visual review group 2: `@visual-02`.
  - Chromium desktop E2E group 1: `@chromium-01`.
  - WebKit mobile E2E group 2: `@webkit-02`.
- Run each selection three times per approach and compare medians.
- Preserve the existing Playwright test command, assertions, screenshots, and Basis asset copy.
- Record preparation, transfer/pull, test duration, job duration, and artifact/image size.
- Keep the image and artifact immutable for a single workflow run/commit.

## Constraints and security

- Do not edit `.github/workflows/ci.yml`.
- Match the actual E2E runner runtime: Node.js 24.22.1 and its bundled npm 11.19.1; keep Playwright at 1.66.1.
- Publish to GHCR only from the explicitly dispatched benchmark workflow, using `GITHUB_TOKEN` with the minimum package permissions.
- Build the GHCR images after baseline success even if the artifact comparison fails, so an artifact-specific failure cannot suppress GHCR measurement.
- Do not expose package write permission to consumer jobs.
- Do not change E2E shard coverage, test filters, screenshot count, camera views, or assertions.
- A candidate is not selected based on setup-step time alone. Include preparation and transfer/pull overhead in the end-to-end critical path.

## Acceptance

The benchmark is useful only if all three approaches run the same tests successfully, all timings and sizes are captured, and the results can be compared over three repetitions. The current production cache setup remains the default unless one candidate demonstrates a repeatable end-to-end improvement without reliability regressions.
