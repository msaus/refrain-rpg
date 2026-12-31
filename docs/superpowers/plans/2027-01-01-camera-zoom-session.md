# Camera Pinch-Zoom Session Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extract touch-pointer pinch-zoom session state from `main.ts` into a small, independently tested UI module without changing camera behavior.

**Architecture:** A focused `CameraZoomSession` owns active touch-pointer coordinates and pinch baseline values. `main.ts` continues to register DOM pointer listeners and applies returned zoom values to the Three.js camera.

**Tech Stack:** TypeScript, Vitest, Three.js (only in `main.ts`).

**Spec:** GitHub Issue #246 — Extract camera pinch-zoom interaction state from main.ts.

## Global Constraints

- Preserve zoom bounds of 0.35 and 2.5.
- Preserve the existing pinch relationship: increasing pointer distance decreases camera zoom.
- Keep DOM event registration and Three.js camera updates in `main.ts`.
- Do not add dependencies or unrelated camera behavior.

## Review Focus

- Unknown pointer IDs must not change zoom.
- A single active pointer must not change zoom.
- Ending a gesture must not leak the previous pinch baseline into the next gesture.
- Zoom must remain within the existing lower and upper bounds.
- Pointer cancellation and lost capture must use the same cleanup path as pointer-up.

---

### Task 1: Define the camera zoom session contract

**Files:**
- Create: `src/ui/camera-zoom-session.test.ts`
- Create: `docs/superpowers/plans/2027-01-01-camera-zoom-session.md`

**Interfaces:**
- Produces: `CameraZoomSession.beginPointer(pointerId: number, x: number, y: number, currentZoom: number): void`
- Produces: `CameraZoomSession.movePointer(pointerId: number, x: number, y: number): number | null`
- Produces: `CameraZoomSession.endPointer(pointerId: number): void`
- Produces: `CameraZoomSession.clear(): void`

- [ ] **Step 1: Write failing behavior tests**
  - Verify a single pointer does not produce a zoom update.
  - Verify moving one of two pointers returns the inverse-distance zoom value.
  - Verify the zoom result is clamped to 0.35–2.5.
  - Verify unknown pointer IDs are ignored.
  - Verify ending/cancelling a gesture allows the next two-pointer gesture to establish a fresh baseline.

- [ ] **Step 2: Run the focused test to verify RED**
  - Run: `npm test -- src/ui/camera-zoom-session.test.ts`
  - Expected: module resolution failure because `camera-zoom-session.ts` does not exist yet.

- [ ] **Step 3: Implement the minimal session class**
  - Store active pointer positions in a Map.
  - Establish baseline distance and zoom when the second pointer is added.
  - Return a clamped zoom only for a known pointer during an active two-pointer gesture.
  - Reset the baseline when fewer than two pointers remain.

- [ ] **Step 4: Run focused and full unit tests**
  - Run: `npm test -- src/ui/camera-zoom-session.test.ts` and `npm test`.
  - Expected: both pass.

- [ ] **Step 5: Integrate with main.ts**
  - Replace the local pointer map and pinch baseline variables with `CameraZoomSession`.
  - Keep the touch filtering, DOM listeners, and `setCameraZoom` call in `main.ts`.
  - Route pointer-up, pointer-cancel, and lost-pointer-capture through `endPointer`.

- [ ] **Step 6: Verify typecheck, build, and E2E**
  - Run exact-head GitHub Actions CI.
  - Expected: typecheck, unit tests, build, visual checks, Chromium Desktop and WebKit Mobile E2E all pass.

- [ ] **Step 7: Review and merge**
  - Inspect the complete diff and review threads.
  - Resolve all valid findings.
  - Merge only when exact-head CI is green and no unresolved review threads remain.
