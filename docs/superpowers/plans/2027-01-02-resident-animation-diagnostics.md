# Resident Animation Diagnostics Implementation Plan

> **For agentic workers:** execute in order and keep the test-first RED/GREEN cycle.

**Goal:** Replace the transient jog-active E2E poll with a deterministic assertion that the compatible jog action is configured.

**Architecture:** Extend the existing read-only game debug snapshot with configured resident animation clip names derived from actual AnimationActions. Keep gameplay behavior untouched.

**Spec:** docs/superpowers/specs/2027-01-02-resident-animation-diagnostics-design.md

## Task 1 — TDD RED

**Files:**
- Modify: e2e/smoke.spec.ts

- [ ] Add an assertion against the configured-clip diagnostic for Idle_Loop, Walk_Loop and Jog_Fwd_Loop.
- [ ] Retain the active Walk_Loop observation.
- [ ] Remove only the transient Jog_Fwd_Loop active-mode polling requirement.
- [ ] Push the test-only checkpoint and verify exact-head CI fails because the new diagnostic is missing, not because of unrelated failures.

## Task 2 — GREEN

**Files:**
- Modify: src/main.ts

- [ ] Extend the Window.__gameDebug return type with a read-only configured resident clips array.
- [ ] Derive each record from animator.idle, animator.walk and animator.run actual action clip names; omit absent optional actions.
- [ ] Keep residentAnimationModes unchanged for active-mode diagnostics.
- [ ] Do not alter animation selection, patrol, thresholds, loading, mixer lifecycle or assets.
- [ ] Verify the E2E assertion passes.

## Task 3 — Verification and review

- [ ] Run focused Chromium/WebKit E2E.
- [ ] Run full typecheck, unit tests and production build.
- [ ] Run all E2E shards and Visual Review.
- [ ] Confirm same-HEAD Workers Preview success.
- [ ] Run Superpowers review; resolve every valid thread.
- [ ] Merge only with exact-head CI success, zero unresolved review threads and mergeable state.
