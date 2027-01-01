# Camera Zoom UI Feature Boundary

Date: 2027-01-01
Status: Proposed
Tracking issue: #299
Parent: #125

## Context

Camera zoom interaction currently has three focused modules at the root of `src/ui/`:

- `camera-zoom-session.ts` owns the touch-pointer session and pinch-distance calculation.
- `camera-zoom-input.ts` binds pointer and wheel events to an injected target and delegates zoom changes through callbacks.
- `camera-zoom-controls.ts` binds optional zoom buttons to injected actions and owns listener disposal.

Each module has a colocated focused test. The application entry point imports the three modules separately, and app composition imports the zoom-control element type directly from the controls file. Existing UI feature folders (Character Gallery, Battle, Narrative, HUD) already provide public `index.ts` entry points.

## Decision

Group the three existing modules and their tests under `src/ui/camera-zoom/` and add a small `index.ts` public entry point.

The public entry point exports only the existing consumer-facing symbols:
- `CameraZoomSession`
- `bindCameraZoomInput`
- `bindCameraZoomControls`
- `CameraZoomControlButton`, `CameraZoomControlElements`, and `CameraZoomControlActions`

`main.ts` and `app/composition/create-game-ui.ts` consume the public feature entry point. Tests within the feature may import sibling implementation modules directly.

## Ownership

- UI feature owns pointer session bookkeeping, pinch math, pointer/wheel listeners, zoom button listeners, and listener cleanup.
- `main.ts` continues to own camera zoom state, numeric zoom range application, camera positioning, readout updates, gallery camera updates, and SceneLifecycle registration.
- Shared Three.js camera state, renderer lifecycle, and Character Gallery orbit controls remain outside this feature.

## Constraints

- Preserve current touch-only pinch start, pointer lifecycle, wheel `preventDefault`, wheel step direction/magnitude, pinch range (0.35–2.5), callback ordering, and idempotent cleanup.
- Preserve the existing optional zoom-button behavior.
- Move implementation and tests together without changing test assertions or production logic except import paths and public exports.
- Do not add a generic input framework, controller, dependency, or new state abstraction.
- Do not change visual presentation or game behavior.

## Alternatives considered

- Keep the three files at the UI root: rejected because one coherent feature remains split and consumers depend on internal module paths.
- Combine all behavior into one large module: rejected because session math, event binding, and button binding already have clear focused responsibilities and tests.
- Move camera state or Three.js camera controls into the UI feature: rejected because those remain application/scene ownership, not UI interaction binding.
