# Camera Zoom Range Policy Design

Date: 2027-01-02
Issue: #361

## Intent

Centralize the supported camera zoom range in the existing Camera Zoom feature so pinch-derived values and runtime button/keyboard changes always share one policy.

## Current behavior

`src/ui/camera-zoom/camera-zoom-session.ts` defines the minimum and maximum zoom (0.35 and 2.5) and clamps pinch gesture values with `Math.min/Math.max`. `src/main.ts` separately defines the same two constants and clamps camera zoom changes via `THREE.MathUtils.clamp`.

## Selected design

Add a pure `clampCameraZoom(value: number): number` helper and export it from `src/ui/camera-zoom/index.ts`.

- `MIN_CAMERA_ZOOM = 0.35`
- `MAX_CAMERA_ZOOM = 2.5`
- Values below/above the range resolve to the corresponding bound.
- Values already in range remain unchanged.

The Camera Zoom session uses this helper for pinch values. Once the composition-root PRs integrate, `main.ts` imports the same helper and removes its duplicate constants/clamp.

## Ownership constraints

- Keep renderer, camera controls, Gallery camera framing and Three.js mutation in `main.ts`.
- Keep pinch pointer tracking/session state in `CameraZoomSession`.
- Preserve default zoom 1 and button increments of ±0.12.
- Preserve all input binding, pointer lifecycle, blur/visibility handling and disposal.
- Add no new dependencies or generic framework.

## Approaches considered

1. **Pure range helper in existing Camera Zoom feature — selected.** One authoritative policy reused by pinch and application actions.
2. Move all camera state into Camera Zoom — rejected because live camera/renderer ownership and Gallery framing belong to the application composition root.
3. Keep duplicated clamps — rejected because the two paths can diverge as the feature evolves.

## Verification

- RED imports `clampCameraZoom` from the existing public entry; exact-head CI should report TS2305 for the missing named export, while existing Camera Zoom tests stay green.
- GREEN tests lower/upper clamping and in-range preservation, then makes pinch use the same helper.
- Application integration replaces only the duplicate clamp and local constants.
- Run typecheck, unit tests, production build and exact-head CI.
