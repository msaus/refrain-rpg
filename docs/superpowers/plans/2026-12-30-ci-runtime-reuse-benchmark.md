# CI Runtime Reuse Benchmark Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an isolated, repeatable benchmark comparing the current cached Playwright setup, browser artifact reuse, and a prebuilt GHCR runtime image.

**Architecture:** A manual-only workflow runs the same three representative test selections three times for each approach. The artifact path transfers `node_modules`, Basis assets, and browser binaries but installs OS dependencies on each consumer; the GHCR path builds an immutable image containing the pinned Node/npm/Playwright runtime, browser binaries, and OS dependencies. Production CI is not changed.

**Tech Stack:** GitHub Actions, Node.js 24.22.1, npm 11.19.1, Playwright 1.66.1, Docker Buildx, GHCR, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-30-ci-runtime-reuse-benchmark-design.md`

## Global Constraints

- Keep `.github/workflows/ci.yml` unchanged.
- Use `ubuntu-24.04` for every hosted runner.
- Pin Node.js to 24.22.1, npm to 11.19.1, and Playwright to 1.66.1.
- Preserve the three representative test selections exactly: `@visual-02`, `@chromium-01`, and `@webkit-02`.
- Run each selection three times per approach.
- Do not reduce screenshots, assertions, test coverage, or worker parallelism.
- Include preparation and transfer/pull overhead in the comparison.

## Review Focus

- Artifact consumers must install OS dependencies because apt-installed libraries do not transfer with browser archives.
- Browser binaries must be installed and consumed with the same `PLAYWRIGHT_BROWSERS_PATH`.
- `actions/checkout` runs on the hosted runner; the checked-out workspace is bind-mounted into the GHCR container.
- Container jobs must authenticate to GHCR with read-only package permission.
- The workflow must not publish an image on ordinary pushes or pull requests.

---

### Task 1: Define the benchmark contract with a failing test

**Files:**
- Create: `src/architecture/ci-runtime-benchmark.test.ts`

**Interfaces:**
- Requires the manual-only workflow at `.github/workflows/ci-runtime-benchmark.yml`.
- Requires the runtime image definition at `.github/ci/playwright-runtime.Dockerfile`.

- [x] Write assertions for manual-only isolation, the three benchmark approaches, identical test selections, artifact consumer system dependencies, and pinned image versions.
- [x] Run the full unit suite on the test-only commit and verify the new test fails because the workflow and Dockerfile do not yet exist.
- [x] Verify RED on the test-only commit before implementation; final contract suite passes on CI #1125.

**Initial RED evidence:** CI #1095 on commit `17d09b130497c285c283ab415c8ead801de9924b`: 1 test file failed, 39 passed; 5 tests failed and 306 passed. The failure was the expected absence of the benchmark workflow and Dockerfile, not a test setup or TypeScript error.

### Task 2: Add the pinned reusable runtime image

**Files:**
- Create: `.github/ci/playwright-runtime.Dockerfile`

**Interfaces:**
- Produces an image based on `ubuntu:24.04` and installs the official Node.js 24.22.1 Linux x64 binary after validating its published SHA-256 checksum.
- Sets `PLAYWRIGHT_BROWSERS_PATH=/ms-playwright`.
- Installs npm 11.19.1, Playwright 1.66.1, Chromium, WebKit, their system dependencies, and GNU `time` for test-duration measurement. Git checkout remains on the host runner.

- [x] Add the Dockerfile with pinned versions and remove temporary npm package files after browser installation.
- [x] Verify the Dockerfile contents against the contract test.

### Task 3: Add the manual benchmark workflow

**Files:**
- Create: `.github/workflows/ci-runtime-benchmark.yml`

**Interfaces:**
- Produces jobs `baseline`, `prepare-artifact`, `artifact-consumers`, `build-ghcr-image`, and `ghcr-consumers`.
- Each consumer matrix includes the same three test selections and repetitions 1, 2, and 3.
- Artifact consumers download the prepared browser archive and run `npx playwright install-deps` for the selected browser.
- GHCR consumers run inside the image tagged with the workflow commit SHA.

- [x] Add manual-only workflow dispatch and workflow-level concurrency protection.
- [x] Add baseline jobs matching the current cached setup.
- [x] Add a prepared runtime artifact containing npm dependencies, Basis assets, and browser binaries and downstream consumer jobs.
- [x] Add a GHCR build/push job with package-write permission scoped to that job.
- [x] Add container consumer jobs with package-read permission and the same tests.
- [x] Record test timings, artifact preparation/download durations, GHCR pull duration, and artifact/image sizes in job summaries; capture overall job durations from GitHub Actions run metadata.
- [x] Keep the production CI workflow unchanged.

### Task 4: Verify, benchmark, and review

**Files:**
- Verify: the benchmark test, workflow, and Dockerfile.
- Update: this plan with measured results and review findings.

- [x] Verify the contract test passes on the full unit suite.
- [x] Verify typecheck and production build.
- [x] Validate the contract test's expected RED on PR #215: 3 targeted assertions failed, 325 other tests passed.
- [ ] Validate workflow YAML and Dockerfile syntax.
- [ ] Run the manual benchmark for three repetitions per approach.
- [ ] Compare medians and variance, including preparation and transfer/pull overhead.
- [x] Review the full diff and verify `.github/workflows/ci.yml` is unchanged.
- [x] Perform a Superpowers-guided self-review of the full diff; validate findings and resolve all Critical/Important findings.
- [ ] Keep the existing production CI unless the measured improvement is repeatable and reliable.

**Minimal-image follow-up (PR #215):** The next benchmark uses a two-stage Ubuntu image. The build stage downloads checksum-verified Node.js and the selected browser; the runtime stage copies Node and browser files, installs only runtime OS dependencies, and removes the temporary Playwright installer. Chromium and WebKit are built and tagged separately. The GHCR build runs after the baseline even if artifact consumers fail, so the previous visual timeout cannot suppress GHCR measurement.

**Self-review findings:** The first review found that GHCR consumers invoke `/usr/bin/time` but the image did not explicitly install the GNU `time` package. A focused regression test was corrected and demonstrated RED on commit `98c032d84c0fb6025dfd3caa7257e3633fba93c3`; the package was added in `37d4b5760ef405340a58bc29d812cd943e6803a6`. Final CI #52716916788 passed with 40 test files and 321 tests, plus typecheck and production build. No remaining Critical or Important findings. The image still includes `git`, although checkout is performed on the host; removing that package is a minor image-size optimization, not a correctness blocker.

**Acceptance:** All benchmark paths use equivalent versions and test selections, the benchmark results include end-to-end cost and size, and production CI remains unchanged until evidence supports a separate follow-up.


**Run #54 results (2026-12-30, main `e3d81755fe6c371d22da7f005dbc79af8b071f1e`):**
- Baseline: 9/9 tests passed. Median test durations: visual `145.48s`, Chromium E2E `154.21s`, WebKit E2E `112.44s`.
- Artifact reuse: 9/9 tests passed. Median test durations: visual `128.87s`, Chromium E2E `126.77s`, WebKit E2E `110.85s`. Median artifact download time `13.234s`; archive preparation `40.748s`; compressed artifact `509,576,206 bytes`.
- GHCR: both images built and published. Measured compressed platform layer sizes: Chromium `564,232,188 bytes`; WebKit `495,448,752 bytes`. Median pull duration `19.288s`. All 9 consumer jobs failed before tests started because `npm ci` could not write to the host-mounted `/home/runner/.npm/_cacache` (`EACCES`).
- Therefore GHCR test durations are unavailable. Artifact test times were lower in this run, but artifact preparation and download overhead must be included before choosing an approach. The benchmark is not accepted yet because GHCR reliability is unverified.
- Follow-up Issue #219 / PR #220 isolates npm cache inside the container; re-run the manual benchmark after that fix is merged.
