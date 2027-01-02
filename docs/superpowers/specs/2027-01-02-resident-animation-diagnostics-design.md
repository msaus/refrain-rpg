# Resident Animation Diagnostics Design

Date: 2027-01-02
Issue: #383

## Intent

Make the resident locomotion E2E contract deterministic by checking which animation clips are actually configured on the resident animators, rather than requiring a short-lived clip to be observed as the current active action during polling.

## Evidence

The Chromium desktop group 8 E2E in PR #374 failed because it observed Walk_Loop but did not sample Jog_Fwd_Loop during a 30-second poll. The same test passed in an earlier exact-head run. The test polls a snapshot of currently active clips; that snapshot is not a history of transitions, so a short run window can occur between polls and remain unobserved. The failure does not establish that the jog clip is absent or broken.

## Selected approach

Expose a read-only configured-clip diagnostic from the existing resident animator collection. For each animator, report the names of its actual configured idle, walk, and optional run AnimationActions. The E2E test asserts that Idle_Loop, Walk_Loop, and Jog_Fwd_Loop are configured and keeps a separate active-mode assertion for Walk_Loop.

## Alternatives

1. Configured-action diagnostic — selected. It tests the real compatibility result and does not depend on frame timing.
2. Increase the polling timeout — rejected. It cannot guarantee sampling a transient state and only lengthens CI.
3. Change patrol timing or force longer jog windows — rejected. It changes gameplay behavior to satisfy a test.
4. Add a history buffer of animation transitions — rejected. More production state and lifecycle complexity than this contract needs.

## API / ownership

Add a read-only field to the existing window debug snapshot, derived directly from resident animator actions. Suggested shape: an array of records with animator id (nullable for generic residents) and configured clip names. Do not introduce a new animation manager or change the animator lifecycle.

Keep resident animation selection, movement-speed thresholds, patrol timing, mixers, asset loading and disposal unchanged.

## Verification

- TDD RED: update the E2E test to assert the new configured-clip diagnostic before implementing it; exact-head CI should fail on the missing diagnostic only.
- GREEN: derive the diagnostic from each animator's idle/walk/run action and add it to the debug snapshot type.
- Keep the active Walk_Loop observation to ensure runtime locomotion still enters walk mode.
- Run focused Chromium and WebKit E2E, typecheck, unit tests, production build, all E2E shards, Visual Review, same-HEAD Workers Preview and review-thread checks.
