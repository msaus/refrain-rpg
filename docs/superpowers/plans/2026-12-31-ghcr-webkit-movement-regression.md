# GHCR WebKit movement regression diagnostic plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Capture decisive runtime evidence for the repeatable GHCR-only WebKit movement failure before changing production behavior.

**Architecture:** Keep the first change test-only. Extend the existing E2E movement assertion to report the browser environment and game-loop state when movement does not occur. Run the same test in the GHCR image and runner-native WebKit; use the resulting evidence to determine whether the failure is caused by a stopped frame loop, a collision, or a movement-state discrepancy. A separate implementation plan will be written only after the root cause is established.

**Tech Stack:** TypeScript, Playwright 1.66.1, GitHub Actions, WebKit, GHCR Docker image.

**Spec:** Issue #221 — https://github.com/msaus/refrain-rpg/issues/221

## Global Constraints

- Do not modify production movement logic during the diagnostic phase.
- Do not weaken or skip the movement assertion.
- Keep the same Playwright version (1.66.1) and Node.js version (24.22.1) while comparing environments.
- Preserve the existing benchmark's baseline, artifact-reuse and GHCR comparison groups.
- Use GitHub MCP for repository changes and workflow operations; do not assume a local checkout.
- No GHCR runtime adoption while any required E2E test fails.

## Review Focus

- Frame loop is stalled or starved: record animation frame count and last frame delta before and after pointer input.
- Direction is registered but not resolved: record held directions, keys and movement status.
- Collision prevents movement: record the runtime's collision status and position.
- Browser environment differs: record user agent, platform, viewport, device pixel ratio and browser version.
- Test fails for a different reason: retain the existing trace and screenshot artifacts.

---

### Task 1: Add failure diagnostics to the movement E2E test

**Files:**
- Modify: `e2e/smoke.spec.ts`
- Test: existing `holding the up direction moves the player north` E2E test

**Interfaces:**
- Consumes: `window.__gameDebug()` fields `z`, `x`, `heldDirections`, `inputKeys`, `animationFrames`, `lastDelta` and `movementStatus`.
- Produces: a failure message containing the complete diagnostic snapshot and browser environment.

- [ ] **Step 1: Extend the existing failing assertion with a diagnostic snapshot**

Capture the debug state immediately before pointerdown and after the movement wait. Include:
- initial and final x/z;
- held directions and keyboard state;
- animation frame count and last delta;
- movement status;
- user agent, platform, viewport and device pixel ratio.

Keep the assertion that final Z must be less than initial Z. The diagnostic snapshot must be attached to the assertion message, not used to relax the expected behavior.

- [ ] **Step 2: Run the focused WebKit test in the GHCR runtime**

Run the existing benchmark workflow on this branch and select the WebKit movement group. Expected: the test remains red if the regression persists, but the failure output identifies the runtime state.

- [ ] **Step 3: Compare with runner-native WebKit**

Run the identical test against the native runner environment using the same commit and Playwright version. Expected: movement passes and the diagnostic state shows frame advancement and movement.

- [ ] **Step 4: Record the evidence and root-cause hypothesis**

Classify the failure based on observed state:
- frame count does not advance or delta is zero;
- movement status is collision;
- direction is not resolved;
- or another evidenced condition.

Do not implement a production fix until one cause is supported by the data.

### Task 2: Create a root-cause-specific implementation plan

**Files:**
- Create: a new plan under `docs/superpowers/plans/` after Task 1 evidence is available.
- Modify: only the production or runtime configuration file(s) demonstrated to cause the regression.
- Test: a focused regression test that fails for the identified reason.

- [ ] **Step 1: Write a regression test for the confirmed root cause**
- [ ] **Step 2: Run it and verify the expected failure**
- [ ] **Step 3: Implement the smallest root-cause fix**
- [ ] **Step 4: Verify focused WebKit, full WebKit/Chromium E2E, unit tests, typecheck and production build**
- [ ] **Step 5: Run Superpowers code review and independently validate all findings**
- [ ] **Step 6: Rerun the benchmark and compare E2E and full-job durations**
- [ ] **Step 7: Merge only after review has zero valid unresolved findings and exact-head CI is green**

