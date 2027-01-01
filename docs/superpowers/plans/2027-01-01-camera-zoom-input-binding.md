# Camera Zoom Input Binding Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Extract canvas camera-zoom pointer and wheel listener binding from `main.ts` into a lifecycle-safe UI adapter without changing behavior.

**Architecture:** A UI adapter receives an EventTarget, the existing CameraZoomSession, and application-owned zoom callbacks. It installs the existing handlers and returns cleanup; main.ts retains camera state and scene ownership.

**Tech Stack:** TypeScript, Three.js, Vitest, existing SceneLifecycle.

**Spec:** `docs/superpowers/specs/2027-01-01-camera-zoom-input-binding-design.md`

## Global Constraints
- Preserve existing pinch behavior, wheel behavior, camera limits, selectors, and game state.
- Keep camera and scene ownership in main.ts.
- Do not add dependencies or alter character/assets/gameplay.
- No local test claims without local execution; verify exact-head CI.

## Review Focus
- Non-touch pointerdown must not enter pinch state.
- Unknown pointer movement must not alter zoom.
- Pointer cancellation and lost capture must release active pointer state.
- Wheel events remain cancelable and are prevented before zoom callback.
- Cleanup must remove every listener and clear active pointers.

---

### Task 1: Add failing UI input-binding tests

**Files:**
- Create: `src/ui/camera-zoom-input.test.ts`
- Expected API: `bindCameraZoomInput(target, session, getZoom, setZoom, changeZoom): () => void`

- [x] Write tests for touch-only pointer registration, pinch callback delegation, wheel prevention and direction, and cleanup.
- [x] Confirm RED in exact-head CI: TS2307 for the intentionally missing adapter module because the adapter module is missing.

### Task 2: Implement and integrate the adapter

**Files:**
- Create: `src/ui/camera-zoom-input.ts`
- Modify: `src/main.ts`

- [x] Implement the adapter with listener cleanup and session clearing.
- [x] Replace the inline canvas pointer/wheel listeners with the adapter.
- [x] Register adapter cleanup with `worldLifecycle`; retain application-owned zoom state and button handlers.

### Task 3: Verify and deliver

- [ ] Search `main.ts` for stale inline pointer/wheel bindings.
- [ ] Review the full diff for preserved event behavior and lifecycle cleanup.
- [ ] Run exact-head CI: typecheck, unit tests, production build, Chromium Desktop, WebKit Mobile.
- [ ] Resolve review threads and merge only with green required CI and unchanged head SHA.
