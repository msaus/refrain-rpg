# Camera Zoom UI Feature Boundary Implementation Plan

> Execute in small steps. Preserve existing behavior; verify the exact PR head in GitHub Actions.

**Goal:** Group camera zoom interaction modules and tests behind `src/ui/camera-zoom/index.ts` without changing camera behavior.

**Design:** `docs/superpowers/specs/2027-01-01-camera-zoom-ui-feature-design.md`

## Task 1: Verify current ownership and imports
- [x] Inspect the three camera-zoom modules and their three focused test files.
- [x] Confirm `main.ts` imports all three modules separately.
- [x] Confirm `create-game-ui.ts` imports `CameraZoomControlElements` directly from the controls module.
- [x] Compare the target with existing public UI feature folders.
- [x] Confirm latest integrated main base: PR #298 merged as `a683cfcaed9c26456da77c6565535da6e9de3b19`. PR #301 / Issue #277 remains active and touches `main.ts` plus game-controls composition; camera-zoom implementation stays deferred until that shared-file work is integrated.

## Task 2: Add the public feature entry point
- [ ] Move the three implementation modules and their focused tests into `src/ui/camera-zoom/`.
- [ ] Add `src/ui/camera-zoom/index.ts` with only the existing public exports.
- [ ] Update `main.ts` and `create-game-ui.ts` to import from `./ui/camera-zoom` and `../../ui/camera-zoom`.
- [ ] Add an architecture contract test for the public entry point and no consumer deep imports.
- [ ] Preserve all implementation/test contents except import paths.

## Task 3: Verify and review
- [ ] Search all source, tests, fixtures, and architecture checks for stale root-level camera-zoom paths.
- [ ] Confirm moved implementation/test files are content-equivalent aside from imports.
- [ ] Run focused camera-zoom tests, typecheck, full unit suite, production build, Chromium Desktop and WebKit Mobile E2E via exact-head CI.
- [ ] Self-review Critical / Important / Minor with file/line/evidence/impact/fix.
- [ ] Resolve valid review threads and merge only when exact-head required CI is green and PR is mergeable.

## Sequencing
PR #299 is a documentation-only design/plan checkpoint. Production implementation must be rebased onto the latest main after active Issue #270 / #277 composition work is integrated, so import changes do not collide with their shared `main.ts` and composition edits.
