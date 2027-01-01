# Camera Zoom UI Feature Boundary Implementation Plan

> Execute in small steps. Preserve existing behavior; verify the exact PR head in GitHub Actions.

**Goal:** Group camera zoom interaction modules and tests behind `src/ui/camera-zoom/index.ts` without changing camera behavior.

**Design:** `docs/superpowers/specs/2027-01-01-camera-zoom-ui-feature-design.md`

## Task 1: Verify current ownership and imports
- [x] Inspect the three camera-zoom modules and their three focused test files.
- [x] Confirm `main.ts` imports all three modules separately.
- [x] Confirm `create-game-ui.ts` imports `CameraZoomControlElements` directly from the controls module.
- [x] Compare the target with existing public UI feature folders.
- [x] Confirm latest integrated main base: PR #303 (Issue #277) merged as `b10e6680f7a17f8d833ddfd7d512af4f1317cccc`; shared `main.ts` and app-composition work is integrated.

## Task 2: Add the public feature entry point
- [x] Move the three implementation modules and their focused tests into `src/ui/camera-zoom/`.
- [x] Add `src/ui/camera-zoom/index.ts` with only the existing public exports.
- [x] Update `main.ts` and `create-game-ui.ts` to import from `./ui/camera-zoom` and `../../ui/camera-zoom`.
- [x] Add an architecture contract test for the public entry point and no consumer deep imports.
- [x] Preserve all implementation/test contents except import paths.

## Task 3: Verify and review
- [ ] Search all source, tests, fixtures, and architecture checks for stale root-level camera-zoom paths.
- [ ] Confirm moved implementation/test files are content-equivalent aside from imports.
- [ ] Run focused camera-zoom tests, typecheck, full unit suite, production build, Chromium Desktop and WebKit Mobile E2E via exact-head CI.
- [ ] Self-review Critical / Important / Minor with file/line/evidence/impact/fix.
- [ ] Resolve valid review threads and merge only when exact-head required CI is green and PR is mergeable.

## Sequencing
PR #299 is a documentation-only design/plan checkpoint. Production implementation must be rebased onto the latest main after active Issue #270 / #277 composition work is integrated, so import changes do not collide with their shared `main.ts` and composition edits.


## Progress update (2027-01-01)

- PR #304 test-only checkpoint on current main: `ea1d7dde17abec42206cf18cbe953de4ae02683c`.
- Exact-head CI run `53141244302` confirmed the intended RED: TypeScript passed; 55/56 test files and 437/438 tests passed. The only failure was the new architecture contract because `main.ts` does not yet import the missing `./ui/camera-zoom` entry point.
- Implementation now moves the three modules and three tests together without changing their blob contents, adds a narrow `index.ts` export surface, and updates only the two existing consumer imports.
- Exact-head GREEN and Cloudflare preview verification are pending.
