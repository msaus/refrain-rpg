# Camera Zoom Input Binding Design

Date: 2027-01-01
Tracking: #253, parent architecture tracker #125

## Intent
Keep canvas pointer and wheel event wiring out of `src/main.ts` while preserving the current camera zoom interactions. This is a UI input-binding extraction, not a change to camera behavior.

## Approaches
1. Move only the listener callbacks to a helper while leaving listener cleanup implicit. Rejected because the adapter should have an explicit lifecycle.
2. Add a focused UI adapter that accepts an event target, the existing `CameraZoomSession`, and zoom callbacks, and returns listener cleanup. Recommended: isolates DOM input wiring while leaving camera and scene ownership with the application.
3. Move camera zoom state and camera update logic into the UI module. Rejected because `setCameraZoom` owns gallery camera behavior and reads/writes application DOM state.

## Design
Create `src/ui/camera-zoom-input.ts` exporting `bindCameraZoomInput(target, session, getZoom, setZoom, changeZoom)`. It binds the existing touch-only pointer pinch flow and wheel flow, and returns an idempotent cleanup function that removes all five listener registrations and clears the session. `main.ts` retains camera zoom state, clamping, readout updates, gallery camera updates, and button handlers; it registers the returned cleanup with `worldLifecycle`.

## Constraints
- Preserve pointer event filtering, pointer IDs/coordinates, pinch calculations, wheel preventDefault behavior and +/-0.08 steps.
- Do not alter `CameraZoomSession` behavior, camera limits, camera controls, UI selectors, scene lifecycle ownership, or gameplay.
- No dependencies or asset changes.
- Tests use a real EventTarget and dispatched events; production behavior is verified through CI.
- Physical iPhone Safari is not claimed as verified by Playwright.
