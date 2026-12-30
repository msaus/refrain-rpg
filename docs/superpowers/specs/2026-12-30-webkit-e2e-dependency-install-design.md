# WebKit E2E system dependency installation experiment

Date: 2026-12-30
Issue: #211

## Intent

Reduce setup time for the three parallel WebKit E2E jobs while preserving their independent runners, test selection, and browser cache.

## Current evidence

The WebKit browser cache hit in all three jobs of CI run #1090. The completed group 1 and group 3 logs still ran APT dependency processing for approximately 32 seconds after the cache restore. Their E2E suites then passed (8 and 9 tests respectively). Playwright resolves to version 1.66.1 from package-lock.json.

## Approaches considered

1. **Remove `--with-deps` only for WebKit (chosen for the experiment).** Keep browser installation and cache, but rely on the standard `ubuntu-24.04` runner's system libraries. This is the smallest reversible change and directly tests whether APT work is redundant.
2. **Use the Playwright official container.** It preinstalls browser and system dependencies, but image pull and runtime compatibility could offset the savings. Defer until approach 1 is measured.
3. **Combine WebKit groups into one job.** Rejected because it sacrifices independent parallelism and does not share a live browser across existing runners.

## Goals

- Keep all three WebKit matrix jobs.
- Keep browser cache keys, Playwright version, test selection, and workers unchanged.
- Run `npx playwright install webkit` for WebKit only.
- Keep `npx playwright install --with-deps chromium` behavior for Chromium E2E and visual review.

## Non-goals

- No test, application, browser-version, or worker changes.
- No Docker migration in this experiment.
- No merge unless all required CI checks pass.

## Verification and rollback

Run the full PR CI. Inspect all three WebKit job logs for successful browser launch and test completion, and compare setup duration with run #1090. If any WebKit job fails because system libraries are missing, revert this workflow change and retain the existing `--with-deps` command.
