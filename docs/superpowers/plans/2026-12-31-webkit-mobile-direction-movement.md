# WebKit Mobile Direction Movement Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Identify and fix the WebKit mobile case where a registered virtual `up` input does not move the player north.

**Architecture:** First enrich the failing E2E assertion with a single browser-side snapshot of movement gates and frame state. Use that evidence to isolate collision, stale dialogue, battle/modal blocking, or a stalled render loop. Then add a focused regression test and make the smallest fix in the owning layer.

**Tech Stack:** TypeScript, Playwright, Vitest, Three.js, GitHub Actions.

**Spec:** GitHub Issue #222.

## Global Constraints
- Preserve existing game-control behavior and direction priority.
- Do not attribute the failure to Pointer Capture without evidence.
- Keep the fix minimal and avoid unrelated refactoring.
- Follow TDD: failing regression test first, then implementation.
- Merge only with green CI and zero valid unresolved review comments.

## Review Focus
- Synthetic untrusted pointer events must not be mistaken for trusted touch input.
- A nonzero held direction must result in a movement tick when gameplay is active.
- Collision blocking must be distinguishable from a paused/stalled animation loop.
- Dialogue, battle, gallery, and opening states must not leak between test runs.
- The failure diagnostic must report enough state without adding expensive per-frame logging.

---

### Task 1: Capture the failing movement state

**Files:**
- Modify: `e2e/smoke.spec.ts`
- Modify: `src/main.ts` only if an existing debug field is insufficient.

- [ ] Replace the bare Z polling timeout with a failure path that captures x/y/z, held directions, movement status, frame count, delta, battle/dialogue/gallery state in one `page.evaluate`.
- [ ] Verify the original WebKit failure still occurs and the diagnostic distinguishes collision, movement gating, and stalled frames.

### Task 2: Confirm root cause and add regression coverage

**Files:**
- Modify: `e2e/smoke.spec.ts`
- Modify: `src/ui/game-controls.test.ts` or `src/game/state/index.test.ts` only if the confirmed defect belongs to those units.

- [ ] State one evidence-backed root-cause hypothesis.
- [ ] Add the smallest test that fails for that cause.
- [ ] Run the targeted test and verify the expected failure before implementation.

### Task 3: Apply the minimal fix

**Files:** determined by Task 2 evidence.

- [ ] Fix only the confirmed source of the failure.
- [ ] Run the targeted WebKit mobile test and relevant unit tests.
- [ ] Run project typecheck, build, and full required CI.

### Task 4: Review and integrate

- [ ] Run Superpowers code review and independently validate every finding.
- [ ] Resolve all valid findings and rerun verification.
- [ ] Merge only after CI is green and no valid review comments remain.
