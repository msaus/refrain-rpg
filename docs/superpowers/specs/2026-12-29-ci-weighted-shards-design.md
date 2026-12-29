# CI Weighted Shards Design

Date: 2026-12-29
Status: Proposed implementation design for Issue #130

## Intent

Reduce the wall-clock time of required pull-request validation without deleting tests, weakening assertions, reducing the seven-character visual evidence, or increasing Playwright workers inside one browser runner. The current E2E suite is dominated by serial WebGL scene boot and asset work, so distribute independent test cases across more isolated runners with workload-aware grouping.

## Current evidence

Measured from exact-head PR #147 run #867:
- Chromium Desktop shard 1/2: 545s browser test step; 595s total job.
- Chromium Desktop shard 2/2: 733s browser test step; 778s total job.
- WebKit Mobile: 237s browser test step; 320s total job.
- Seven-character visual capture: 177s capture step; 238s total job.
- Typecheck/unit/build: 35s.
- All 25 smoke tests passed on this run; the current main smoke file now contains 26 tests, so the added test must be measured before final group assignment.

The current exact-head run #873 measured approximately 934s across the 25 browser E2E tests (the 26th declaration is the separate visual-capture test). A greedy longest-processing-time packing of the measured Chromium durations into ten isolated groups yields estimated group loads of 82–98s. The 25 WebKit tests total approximately 226s; a separate three-group packing yields 74.9s, 75.0s, and 75.8s. These are estimates from one run, not guarantees; runner contention and WebGL frame pacing vary materially. The exact assignments are recorded in `e2e/ci-shard-groups.json`.

The visual review currently loads all seven GLBs sequentially and captures 14 character frames (front/back per character) plus the gallery controls screenshot. Preserve all of that evidence, but divide the characters into three independent capture groups so separate runners can collect disjoint frames.

## Approaches considered

1. **Increase Playwright workers per runner.** Rejected. Each test boots a full WebGL scene; the repository explicitly keeps CI workers at one to avoid software-renderer initialization contention and memory spikes.
2. **Cache/setup-only tuning.** Rejected as the primary strategy. The measured browser test steps account for most of the elapsed time; npm install and browser setup are comparatively small.
3. **Workload-tagged isolated runner groups (recommended).** Give every smoke test exactly one Chromium group tag and one WebKit group tag. Start with ten Chromium groups and three WebKit groups, each runner still using one worker. Split the visual capture into three character subsets with disjoint output filenames, retaining all seven models and all 14 front/back frames. Validate tag coverage and report actual wall time, including runner queue/startup.

## Design

- Keep `fullyParallel: true` and `workers: 1` in CI.
- Add stable tags to all 26 current smoke tests: one `@chromium-NN` and one `@webkit-NN` per test.
- The CI matrix runs ten Chromium jobs and three WebKit jobs using their exact tags. The union of each browser's groups must equal the complete 26-test suite; no test may be omitted or run twice for the same browser.
- Replace the single seven-character evidence test with three tagged visual capture cases. Partition the characters as Leon/Seria/Rize, Gran/Gear, and Asha/Zelevan. Each character is selected and loaded individually, then front/back screenshots are captured. One group also captures the gallery controls screenshot. All 14 character images and the controls screenshot must exist across the three uploaded artifacts.
- Add a coverage validator that checks the test-to-shard mapping is complete and non-overlapping, and that the three visual groups cover exactly the seven character IDs.
- Keep the 3-minute target as a measured goal, not a promised guarantee. If runner queueing or service concurrency causes the 10+3+3 matrix to regress, reduce concurrency or re-balance groups based on measured data without dropping coverage.

## Non-goals

- No removal or skipping of tests, assertions, visual frames, asset validation, or glTF validation.
- No Playwright multi-worker increase inside a runner.
- No production-game behavior, character assets, Cloudflare deployment, static asset hosting, or R2 changes.
- No changes to the minimum Safari/iOS support policy.
