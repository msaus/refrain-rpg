# Camera Zoom Range Policy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans or superpowers:subagent-driven-development. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make pinch, button and keyboard zoom share one supported camera zoom range without changing interaction behavior.

**Architecture:** Add a pure `clampCameraZoom` helper to the existing Camera Zoom feature, reuse it in `CameraZoomSession`, export it through the public entry and later replace the composition root's duplicate clamp.

**Tech Stack:** TypeScript, Vitest, Three.js 0.160, GitHub Actions.

**Spec:** `docs/superpowers/specs/2027-01-02-camera-zoom-range-policy-design.md`

## Global Constraints

- Preserve minimum zoom 0.35 and maximum zoom 2.5.
- Preserve default zoom 1 and button/keyboard increments ±0.12.
- Keep camera/renderer mutations and Gallery camera framing in `main.ts`.
- Keep pointer tracking and pinch lifecycle in `CameraZoomSession`.
- Add no new dependencies or generic framework.
- RED checkpoint touches only design, plan and test; defer `main.ts` integration until concurrent composition-root PRs integrate.

## Review Focus

- Values below/above range clamp to exact bounds.
- Exact min/max values remain unchanged.
- In-range decimals remain unchanged.
- Pinch and button/keyboard paths use the same exported policy after GREEN integration.
- Non-finite values must retain the existing clamp semantics unless the project explicitly chooses to change that behavior later.

---

### Task 1: RED contract

**Files:**
- Create: `src/ui/camera-zoom/camera-zoom-range.test.ts`
- Existing public entry: `src/ui/camera-zoom/index.ts` (export intentionally absent in RED)

**Interfaces:**
- Produces: a verified failing contract for `clampCameraZoom(value: number): number`.

- [ ] **Step 1: Write failing tests**
  - Test values below the minimum and above the maximum.
  - Test exact minimum/maximum boundaries and representative in-range decimal values.
- [ ] **Step 2: Verify RED**
  - Run exact-head CI.
  - Expected: TS2305 for missing `clampCameraZoom`; all existing Camera Zoom tests pass.
- [ ] **Step 3: Commit design, plan and test-only RED**
  - Keep production files and the public entry unchanged.

### Task 2: GREEN feature implementation

**Files:**
- Create: `src/ui/camera-zoom/camera-zoom-range.ts`
- Modify: `src/ui/camera-zoom/camera-zoom-session.ts`
- Modify: `src/ui/camera-zoom/index.ts`
- Test: `src/ui/camera-zoom/camera-zoom-range.test.ts`

**Interfaces:**
- Produces: `clampCameraZoom(value: number): number`.
- Consumes: existing min/max policy in pinch-session behavior.

- [ ] **Step 1: Implement shared bounds and clamp**
  - Export the min/max constants and pure helper from the new range module.
- [ ] **Step 2: Reuse in pinch handling**
  - Replace the local constants and Math.min/Math.max pinch clamp with `clampCameraZoom`.
- [ ] **Step 3: Export through public entry**
  - Export helper and constants from `src/ui/camera-zoom/index.ts`.
- [ ] **Step 4: Verify GREEN**
  - Run focused and full Camera Zoom tests, typecheck, all unit tests and production build.
  - Run exact-head CI.

### Task 3: Composition root integration

**Precondition:** Concurrent `main.ts` DDD PRs integrate so this update does not conflict with other current branches.

**Files:**
- Modify: `src/main.ts`

- [x] **Step 1: Import `clampCameraZoom` from `./ui/camera-zoom`**
- [x] **Step 2: Remove local `MIN_CAMERA_ZOOM` / `MAX_CAMERA_ZOOM` and use `clampCameraZoom(value)` in `setCameraZoom`**
- [x] **Step 3: Verify pinch, buttons and keyboard continue to use the same min/max range** (shared helper has established bounds/edge-case tests; exact-head CI covers application integration)
- [ ] **Step 4: Run exact-head CI, same-HEAD Preview and update Issue #425**
