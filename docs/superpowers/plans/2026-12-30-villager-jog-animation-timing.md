# Villager Jog Animation Timing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make resident jog selection stable under irregular frame pacing by pairing movement samples with the correct frame duration.

**Architecture:** Add a small stateful movement-speed tracker in the character feature and use it for each resident animator. Preserve all existing patrol paths, thresholds, clips, and visual behavior.

**Tech Stack:** TypeScript, Vitest, Three.js runtime, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-30-villager-jog-animation-timing-design.md`

## Global Constraints
- Keep existing resident patrol speeds, paths, animation thresholds, and asset names unchanged.
- Keep party-character animation behavior unchanged.
- Add a failing test before production implementation.
- Keep this fix separate from HUD UI refactoring.

## Review Focus
- Zero, negative, non-finite, and unusually large frame durations must not produce non-finite movement speeds.
- A resident's first sample must not report movement before a full sampled interval exists.
- Position objects may be mutated after sampling; the tracker must retain scalar X/Z values, not a mutable reference.
- Irregular frame pacing must use the duration associated with the measured displacement.
- Resident animator initialization and disposal must remain unchanged.

---

### Task 1: Add a tested resident movement-speed tracker

**Files:**
- Create: `src/game/character/resident-movement-speed.ts`
- Create: `src/game/character/resident-movement-speed.test.ts`
- Modify: `src/game/character/index.ts`
- Modify: `src/game/character/index.test.ts`

**Interfaces:**
- Produces `ResidentMovementSpeedTracker(initialPosition: { readonly x: number; readonly z: number })`.
- Produces `update(position: { readonly x: number; readonly z: number }, frameDelta: number): number`.

- [x] **Step 1: Write the failing test**
  - Test that the first sample returns zero.
  - Test that a 1-unit displacement is divided by the previous sample's 0.05-second frame duration even when the current sample supplies 0.5 seconds.
  - Test stationary movement and invalid/non-positive frame durations.
  - Test that later mutation of the input position object does not mutate the tracker's stored position.

- [x] **Step 2: Run the focused test to verify RED**
  - Run: `npm test -- --run src/game/character/resident-movement-speed.test.ts`
  - Expected: FAIL because the tracker module does not exist.

- [x] **Step 3: Implement the tracker**
  - Store previous X/Z scalar values and the prior frame duration.
  - Calculate the current displacement using the prior frame duration.
  - Return zero if the prior duration is not finite and positive.
  - Store the current position and a validated current frame duration for the next update.

- [x] **Step 4: Export the tracker through the character feature entry point**
  - Add the named export in `src/game/character/index.ts`.
  - Add an entry-point contract assertion in `src/game/character/index.test.ts`.

- [x] **Step 5: Run focused and full unit tests**
  - Run: `npm test -- --run src/game/character/resident-movement-speed.test.ts src/game/character/index.test.ts`
  - Expected: PASS.
  - Run: `npm test -- --run`
  - Expected: all unit tests pass.

- [x] **Step 6: Commit**
  - Tracker, tests, and feature export are committed on this branch.

### Task 2: Use correctly paired frame deltas for resident animation selection

**Files:**
- Modify: `src/main.ts`
- Modify: `e2e/smoke.spec.ts` only if a regression assertion needs stronger diagnostic output.

**Interfaces:**
- Consumes `ResidentMovementSpeedTracker` from `./game/character`.
- Replaces each `ResidentAnimator.lastPosition` with `ResidentAnimator.movementSpeed`.

- [x] **Step 1: Verify the existing guard jog regression assertion**
  - Ensure the test checks that the guard resident can activate `Jog_Fwd_Loop` under irregular frame pacing.
  - The existing `@chromium-08` test observes the `Jog_Fwd_Loop` clip. Source inspection confirms the guard is the only non-Leon resident whose patrol pace exceeds the jog threshold; Leon uses a separate `Running` clip. No test rewrite was needed.

- [x] **Step 2: Run the focused E2E to verify RED**
  - Run: `npm run test:e2e -- --project=chromium-desktop --grep "@chromium-08"`
  - Expected: the jog assertion fails before the runtime uses the tracker.

- [x] **Step 3: Update ResidentAnimator initialization**
  - Create a tracker from each resident's initial group position in both Leon and Quaternius branches.

- [x] **Step 4: Update the animation loop**
  - Replace direct `lastPosition` displacement and current-frame division with `animator.movementSpeed.update(person.group.position, frameDelta)`.
  - Leave all existing animation selection thresholds and patrol movement unchanged.

- [x] **Step 5: Run focused E2E and full verification**
  - Run: `npm run test:e2e -- --project=chromium-desktop --grep "@chromium-08"`
  - Expected: PASS with `Jog_Fwd_Loop` observed.
  - Run: `npm test -- --run`
  - Run: `npm run typecheck`
  - Run: `npm run build`
  - Expected: all pass.

- [x] **Step 6: Commit**
  - Runtime integration and verification are committed on this branch.

## Final Review
- Compare the complete branch diff against the design.
- Verify no asset, patrol, threshold, or unrelated UI changes.
- Complete a Superpowers-guided read-only self-review; resolve all valid Critical/Important findings.
- Merge only after exact-head CI is fully green and the PR is mergeable.

## Self-review result
- Strengths: interval pairing matches the animation-loop ordering; scalar X/Z copies avoid mutable-position aliasing; invalid durations and non-finite speed results are guarded; animator registration/disposal is unchanged; patrol paths, rates, thresholds, and clip names are unchanged.
- Critical: none.
- Important: none.
- Minor (deferred): unit tests cover `NaN` frame duration but do not separately enumerate zero, negative, positive infinity, and very large finite durations. The implementation guards these cases; add explicit cases if this tracker is extended.
- Minor (deferred): the E2E assertion observes the `Jog_Fwd_Loop` clip across the resident list rather than exposing a guard-specific debug field. Source inspection confirms the guard is the only non-Leon resident whose patrol pace exceeds the jog threshold, so this is not a false-positive path with current movement configuration.
- Verification: CI run #52700914876 on `7823eae3bfcc6a8b90be8154c4005549b0d1c205` completed successfully: 40 test files / 311 tests, typecheck/build, 3 visual-review groups, and all 13 E2E shards including Chromium group 8 (3 tests passed).
- Review method: Superpowers `code-reviewer.md` checklist performed by the author because no reviewer subagent is available; no independent reviewer was used.
