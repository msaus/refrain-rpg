# Official Playwright container benchmark

Date: 2026-12-30
Issue: #211

## Intent

Measure whether Microsoft's prebuilt Playwright container improves browser CI setup and wall-clock time compared with the current GitHub-hosted Ubuntu runner.

## Current evidence

The lockfile pins Playwright 1.66.1. On the existing host-runner workflow (PR #210, CI run #1092), representative completed jobs took approximately:

- Chromium desktop group 8: 130 seconds total; the three browser tests consumed about 92 seconds.
- WebKit mobile group 2: 141 seconds total.
- Character visual-review group 1: 231 seconds total.

The current jobs restore browser binaries from Actions cache, but still invoke `playwright install --with-deps`. The benchmark must include container initialization/pull overhead rather than comparing only test execution.

## Approaches considered

1. **Use the official container for every matrix job immediately.** This removes browser and OS dependency installation, but each fresh hosted runner may need to pull a large image. Rejected as the first step because it changes the entire workflow before measuring image startup cost.
2. **Add isolated, parallel benchmark jobs using the official container (chosen).** Keep existing host-runner jobs unchanged as a control group. Run representative Chromium, WebKit, and visual-review groups in parallel in the official image. This measures actual cold-start behavior without risking normal CI.
3. **Continue installing browsers on the host runner.** This remains the fallback if container pull/startup cost offsets the setup savings.

## Goals

- Pin `mcr.microsoft.com/playwright:v1.66.1-noble`, matching the exact lockfile version.
- Run one representative Chromium E2E group, one WebKit E2E group, and one visual-review group inside the image.
- Include image initialization in each job's total duration.
- Verify preinstalled browser binaries and run the existing test commands unchanged.
- Keep existing host-runner CI jobs unchanged during the experiment.

## Non-goals

- Do not migrate all E2E/visual matrix jobs yet.
- Do not change sharding, test selection in existing jobs, browser version, worker count, app code, or test behavior.
- Do not weaken browser sandboxing or trust boundaries beyond the official image's documented trusted-E2E root execution behavior.
- Do not merge the benchmark-only workflow without a measured decision.

## Runtime details

- GitHub Actions job container: `mcr.microsoft.com/playwright:v1.66.1-noble`.
- Container options: `--ipc=host` for Chromium shared memory.
- Install project dependencies with the repository's existing Node 24.22.1 and npm 10.9.2 setup.
- Do not run `playwright install` or restore the browser cache in benchmark jobs; browsers and OS libraries are baked into the official image.
- The project still installs its own Playwright package through `npm ci`.

## Verification and decision rule

- All three container jobs must pass without missing browser, OS library, sandbox, WebGL, or browser-launch errors.
- Record each job's total duration (including container initialization) and test execution duration.
- Compare with equivalent host-runner groups from CI #1092.
- Adopt the container only if wall-clock performance improves materially without reducing reliability. Otherwise remove the benchmark and retain the host-runner workflow.
