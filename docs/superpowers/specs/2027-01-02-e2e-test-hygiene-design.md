# E2E Test Hygiene Design

Date: 2027-01-02
Issue: #392

## Intent

Keep normal browser E2E focused on non-redundant, continuously-run regression checks while preserving manual benchmark evidence and every distinct browser/gameplay assertion.

## Goals

- Keep the terrain-shadow 30-frame benchmark exclusively in its manual WebKit workflow.
- Remove redundant expensive movement interaction from the DPR=1 renderer diagnostic while preserving actual canvas-size assertions and diagnostics.
- Keep the gallery camera enabled/disabled invariant owned by one dedicated test.
- Preserve unique zoom-distance, camera-preset, animation-preview, character-switching, gameplay-state, primary movement, and visual checks.
- Make the smoke test manifest and integration architecture tests prove these boundaries.

## Non-goals

- Do not reduce the 10 Chromium or 3 WebKit normal E2E matrix groups.
- Do not remove the standard northward movement test or its Chromium/WebKit coverage.
- Do not weaken the dedicated gallery camera-controls assertion, change its 15-second timeout, or change panel visibility checks.
- Do not change benchmark parameters, sampling logic, WebKit project, pair ordering, environment variables, artifact paths, 30-frame assertion, or reporting.
- Do not modify application/gameplay code or browser timeouts.

## Approaches

1. **Move the manual benchmark to a dedicated spec — selected.** The benchmark already has a dedicated workflow_dispatch workflow and unique tag; moving the spec file and pointing that workflow to it removes the test from the normal smoke manifest without relying on a skip in every normal browser job.
2. **Keep it in smoke.spec.ts but only remove browser tags — rejected.** It would still be part of smoke discovery and the shard-title contract, and accidental manual-tag selection would continue to couple the benchmark to the normal test file.
3. **Delete the manual benchmark test — rejected.** That would discard six paired measurements, screenshots and the 30-frame evidence collected by the existing workflow.

## Design

- Move the existing benchmark test body unchanged to `e2e/terrain-shadow-benchmark.spec.ts`; retain only the `@terrain-shadow-benchmark` tag and the `TERRAIN_SHADOW_BENCHMARK=1` guard.
- Update `.github/workflows/terrain-shadow-ab-benchmark.yml` to select the new spec path while preserving its WebKit project, six alternating paired runs, expected caster state, output paths, resource diagnostics, summary step and artifact upload.
- Remove the benchmark title from `e2e/ci-shard-groups.json` `testTitles` and `browserAssignments`. Keep the normal workflow groups and other browser assignments unchanged.
- Reduce the DPR=1 diagnostic to its unique canvas pixel dimensions versus viewport dimensions and JSON diagnostics attachment. Remove pointer-down/movement logic already covered by the standard cross-browser movement test.
- Remove the repeated `galleryCameraControlsEnabled` polls from gallery zoom, view-preset, and animation/gameplay-state tests. Keep their unique behavior checks and assert the gallery panel is hidden after closing.
- Leave the dedicated gallery camera-controls test as the only smoke test that reads `galleryCameraControlsEnabled`, including its before/open/after state assertions and 15-second waits.
- Extend `src/architecture/e2e-shard-coverage.integration.test.ts` to assert manual benchmark isolation, dedicated workflow selection, unchanged movement coverage, canvas-only DPR diagnostics, and single ownership of camera enabled-state assertions.

## Verification

- Add the architecture contracts first and verify they fail against the current layout.
- Run architecture/unit tests, all normal Chromium/WebKit shards, and the manual benchmark workflow contract tests.
- Confirm the regular smoke suite no longer reports the manual benchmark as skipped.
- Confirm the manual workflow still selects the new dedicated spec and retains all six repetitions, 30 samples each, and the same artifacts.
- Confirm no Critical/Important review findings and zero unresolved threads before merge.
