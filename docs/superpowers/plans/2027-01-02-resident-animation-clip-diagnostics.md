# Resident Animation Clip Diagnostics Implementation Plan

**Goal:** Replace the flaky E2E assertion for a transient active jog clip with a deterministic assertion against the clips actually configured on resident animators.

**Architecture:** Keep animation selection and runtime behavior unchanged. Add a read-only list of each registered resident animator's actual idle, walk and optional run clip names to the existing debug snapshot. The E2E test asserts the compatible jog clip is configured and separately observes that walking becomes active.

**Spec / issue:** #380 (root-cause evidence and acceptance criteria are recorded in the issue).

## Constraints
- Do not change patrol formulas, speed thresholds, clip selection, animation timing, GLB assets or mixer behavior.
- Derive diagnostics from each animator's actual THREE.AnimationAction; do not hardcode clip names in production.
- Preserve the existing residentAnimationModes field semantics (currently active clips only).
- Keep test scope focused on configured clip presence and current walking behavior.

## Task 1 — RED: specify configured clips in E2E
**File:** e2e/smoke.spec.ts

- Add an assertion that window.__gameDebug().residentAnimationClipNames contains Idle_Loop, Walk_Loop and Jog_Fwd_Loop.
- Keep the current active-mode polling only for Walk_Loop.
- Remove the Jog_Fwd_Loop expectation from sampled active modes.
- Run the Chromium group-8 test and confirm it fails because the new diagnostic is not yet exposed.

## Task 2 — GREEN: expose actual configured clips
**File:** src/main.ts

- Extend the __gameDebug return type with residentAnimationClipNames: string[].
- Populate it from each resident animator's idle, optional walk and optional run action using action.getClip().name.
- Do not add a separate registry or change runtime animation selection.
- Run the focused E2E and full unit/typecheck/build suite.

## Verification
- Exact-head CI: typecheck, unit tests, production build, Playwright runtime image, all E2E shards and Visual Review.
- Same-HEAD Cloudflare Workers Preview.
- Zero unresolved review threads and mergeable PR before merge.
