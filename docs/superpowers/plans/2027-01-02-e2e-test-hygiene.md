# E2E Test Hygiene Implementation Plan

> **For implementers:** follow Superpowers TDD. Write each architecture regression test first, verify RED, then implement the smallest change that makes it GREEN.

**Goal:** Separate manual-only terrain-shadow measurements from regular browser E2E and remove duplicated expensive assertions without reducing distinct coverage.

**Spec:** `docs/superpowers/specs/2027-01-02-e2e-test-hygiene-design.md`

## Global constraints

- Keep the 10 Chromium and 3 WebKit normal E2E groups unchanged.
- Keep all distinct tests and behavior assertions; only remove the duplicated work identified in Issue #392.
- Preserve the dedicated benchmark workflow's WebKit project, six paired runs in the same order, env vars, 30-frame sampling, JSON/PNG output and artifact upload.
- Preserve primary movement coverage on both browsers.
- Keep `gallery camera controls are enabled only while the gallery is open` as the single owner of the `galleryCameraControlsEnabled` runtime invariant.

## Review focus

- The manual benchmark is absent from the normal smoke spec and browser shard manifest, but present in the dedicated spec and selected by the manual workflow.
- The DPR=1 test still checks canvas width and height against viewport dimensions and uploads frame diagnostics, but no longer performs pointer movement.
- Zoom, view-preset and animation/gameplay tests preserve their own checks and assert the panel closes; they do not read `galleryCameraControlsEnabled`.
- The dedicated camera-controls test remains the only consumer of that debug field.
- The regular movement test retains Chromium shard 09 and WebKit shard 02 assignments.
- No unrelated test titles, tags, groups or artifacts change.

---

### Task 1: RED — add architecture contracts

**Files:**
- Modify: `src/architecture/e2e-shard-coverage.integration.test.ts`

Steps:
- Add a contract requiring the benchmark title not to appear in `smoke.spec.ts`, `testTitles`, or `browserAssignments`.
- Require the dedicated benchmark spec file, its manual-only tag/guard, and the dedicated WebKit workflow to select that file and preserve all six paired runs.
- Assert DPR=1 checks actual canvas dimensions and diagnostics without pointer or movement state.
- Assert only the dedicated camera-controls test reads `galleryCameraControlsEnabled`; the three other tests retain a hidden-panel assertion.
- Verify the test fails against the current source because these boundaries have not yet been applied.

### Task 2: GREEN — isolate manual benchmark

**Files:**
- Create: `e2e/terrain-shadow-benchmark.spec.ts`
- Modify: `e2e/smoke.spec.ts`
- Modify: `e2e/ci-shard-groups.json`
- Modify: `.github/workflows/terrain-shadow-ab-benchmark.yml`

Steps:
- Move the manual benchmark test body unchanged, dropping only the two normal browser shard tags.
- Remove the moved test title and browser assignment from the smoke manifest; leave every other entry and workflow group unchanged.
- Point the dedicated workflow to `e2e/terrain-shadow-benchmark.spec.ts`.
- Verify the manual benchmark architecture contracts pass.

### Task 3: GREEN — remove duplicate movement and gallery state checks

**Files:**
- Modify: `e2e/smoke.spec.ts`

Steps:
- Remove pointer-down, held-direction, player-Z movement and pointer-up code from the DPR=1 diagnostic; retain viewport/canvas data, frame diagnostics, timing marks and attachment.
- Remove only the redundant enabled-state poll from the zoom test; retain visible panel, zoom label, camera-distance change, and final hidden-panel assertion.
- Replace the final enabled-state polls in view-preset and animation/gameplay-state tests with direct hidden-panel assertions.
- Do not edit the dedicated camera-controls test or the standard movement test.

### Task 4: Verify, review and update issue

- Run focused architecture integration tests and full unit/typecheck/build through exact-head CI.
- Confirm the smoke manifest exactly matches smoke test titles and all 10+3 group assignments remain unchanged.
- Confirm the manual workflow contract tests pass and manual workflow still points to the moved test.
- Confirm exact-head Chromium/WebKit E2E and same-head Cloudflare Preview pass.
- Review the final diff, resolve valid Critical/Important findings, and leave zero unresolved review threads.
- Update Issue #392 with the resulting PR and exact verification evidence.
