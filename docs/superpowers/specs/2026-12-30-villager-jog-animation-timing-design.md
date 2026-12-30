# Villager Jog Animation Timing Design

## Problem
The villager jog E2E intermittently fails on CI because the resident animation update measures a position delta from the previous frame but divides it by the current frame's elapsed duration. Under irregular frame pacing, those two values describe different intervals and can misclassify the guard's patrol speed.

## Goal
Pair each sampled position delta with the frame duration during which that movement occurred, preserving the existing jog threshold and animation selection.

## Design
Introduce a small stateful `ResidentMovementSpeedTracker` in the character feature. It stores the previous sampled X/Z position and the frame duration associated with the interval that produced the next position sample. On each update it returns the previous displacement divided by the previously stored duration, then stores the current position and current frame duration for the next sample.

Use this tracker for each resident animator instead of maintaining `lastPosition` directly in `main.ts`. Keep patrol paths, speed thresholds, animation assets, and animation names unchanged.

## Non-goals
- Do not change resident patrol pace, radius, or animation thresholds.
- Do not alter character assets or clip names.
- Do not change party-character animation behavior.
- Do not change the HUD refactor in PR #208.

## Verification
- A unit test proves the tracker uses the frame duration paired with the position interval, not the duration of the later sample.
- The focused E2E observes `Jog_Fwd_Loop` under CI.
- Full typecheck, unit tests, build, visual review, and E2E checks pass.
