# Character Gallery Framing Design

Date: 2026-12-29
Issue: #149
Branch: `fix/character-gallery-framing`

## Intent

Make each of the seven existing character models large enough to inspect in the character gallery while keeping the complete silhouette and signature equipment visible. The gallery is an inspection surface, not a gameplay camera; it must make faces, costume construction, proportions, and equipment readable without changing the authored models or their normalized gameplay scale.

## Current behavior and evidence

- `src/main.ts` creates a `PerspectiveCamera` with a 48-degree vertical field of view and uses `camera-controls` for the gallery.
- `updateGalleryCamera()` gets the selected actor's world bounds and center, but chooses distance with `Math.max(8, height * 2.75) * cameraZoom`. The fixed 8-unit floor dominates shorter characters and is the likely reason the seven models appear small.
- The gallery supports front, right, back, and left azimuths. The current distance formula uses height only, so a wide model can be clipped in a side view or when the viewport is narrow.
- The gallery panel is an overlay with a 44vh maximum height (46vh on narrow screens and 38vh on short screens). The camera currently does not account for the usable vertical stage between the toolbar and panel.
- The visual-review E2E test loads all seven GLBs and captures 14 front/back canvas frames at 1280x900. Separate E2E tests cover short mobile panel scrolling, camera-control enablement, and zoom behavior.
- The existing capture test takes canvas screenshots separately from the HTML gallery panel. Thus a readable canvas capture alone does not prove that the visible mobile UI avoids covering the character.

## Goals

1. Frame all seven selected models at a consistent, useful inspection scale at default zoom.
2. Fit the complete model bounds in front, right, back, and left views, including weapons, wings, backpacks, and other protruding equipment represented in the GLB bounds.
3. Account for camera FOV, viewport aspect ratio, view azimuth, and the actual usable stage area.
4. Keep the character visually centered in the unobstructed stage region when the toolbar and control panel are present.
5. Preserve existing zoom controls and range, camera transition behavior, actor gameplay transforms, GLB assets, normalized heights, and all 14 front/back evidence captures.
6. Keep the short mobile viewport controls usable and prevent them from covering the face or important upper-body equipment.

## Non-goals and anti-goals

- Do not regenerate, replace, retarget, or otherwise modify any character GLB.
- Do not change character design, model normalization, or gameplay scale.
- Do not add a new camera dependency or increase Playwright worker count.
- Do not remove existing tests, assertions, visual evidence, asset validation, or CI checks.
- Do not claim physical iPhone Safari verification from Playwright emulation.
- Do not introduce per-character hand-tuned camera presets unless measured GLB bounds prove the generic fit algorithm cannot satisfy the acceptance criteria.

## Approaches considered

1. **Reduce the fixed minimum distance / keep a height multiplier.** This is the smallest patch, but it still ignores width, aspect ratio, camera FOV, and the mobile panel's obstruction. It can fix the obvious small-model symptom while leaving side-view clipping.
2. **Fit the actual projected bounds to the usable viewport. (Chosen.)** Derive camera distance from the model's bounding box projected for the selected azimuth, vertical FOV, horizontal FOV/aspect, and available stage rectangle. Use a consistent target occupancy with a small safety margin, and aim at the center of the unobstructed stage. This handles differently shaped characters without per-character exceptions and keeps the authored models unchanged.
3. **Per-character camera distances / authored presets.** This can make individual screenshots look good, but it duplicates model-specific knowledge in code, is brittle when assets change, and risks hiding rather than solving the general framing bug.

The chosen approach is the only one that directly satisfies the seven-character and four-view requirements while accounting for responsive viewports. The existing 48-degree camera and camera-controls remain in place.

## Design

- Extract a pure framing calculation into a focused module under `src/game/` as `gallery-camera-framing.ts`. Its input will include the model bounds dimensions and center, vertical FOV, viewport aspect, view azimuth, the usable stage rectangle expressed as pixel insets from the canvas edges (normalized to device coordinates inside the pure helper), camera zoom, and a documented occupancy target.
- Compute the model's projected horizontal/vertical extents for the requested azimuth. Fit against both vertical and horizontal FOV; use the tighter distance and a safety margin so the full bounds remain visible. Because skinned-mesh bounds can shift as idle animation updates bone positions between the fit and render, expand the measured AABB symmetrically by 4% of its height before fitting; this is camera-only clearance and does not alter the model or gameplay transform.
- Derive the unobstructed stage rectangle from the canvas viewport, toolbar bounds, and gallery panel bounds. Use its center as the visual target and its dimensions for fit calculations. If DOM measurements are unavailable or degenerate, fall back to the full canvas rectangle with safe defaults.
- Keep `cameraZoom` as the user's existing multiplicative zoom control, with its existing clamp and readout unchanged.
- Keep camera transitions asynchronous through the existing `galleryCameraTransition` promise so the current E2E wait helper remains valid.
- Preserve selected actor position/rotation and gameplay transforms. Camera framing reads bounds only; it must not normalize, scale, or reposition the actor.
- Add unit tests for wide/tall bounds, all four azimuths, portrait and landscape aspects, degenerate bounds/viewport fallback, and zoom monotonicity.
- Add browser-level assertions for seven actual GLBs, four views, projected full-bounds visibility, consistent occupancy at default zoom, and mobile safe-stage/panel non-overlap. Retain all 14 front/back capture files and existing accessibility/zoom/scroll tests.

## Acceptance criteria

- Each of the seven characters occupies a consistent useful fraction of the usable stage at 100% zoom; target approximately 68% of usable stage height, subject to width fitting and a documented safety margin.
- No part of the model bounds is clipped in front/right/back/left views at default zoom for desktop and representative portrait mobile dimensions.
- Zoom in/out still changes actual camera distance and retains the existing 35%-250% limits and readout behavior.
- The camera transition wait contract remains reliable.
- On a 390x560 viewport, the gallery controls remain scrollable/reachable and the model's face/upper body remains in the unobstructed area rather than behind the panel.
- The 14 front/back character evidence images remain present; all existing unit, E2E, asset, typecheck, build, and accessibility checks remain enabled.
- Issue #113 visual pass/fail judgments are made only after reviewing the new close-up evidence. Physical iPhone Safari remains a separate manual gate.

## Implementation decisions left to the builder

- Choose the smallest stable pure helper API after inspecting current bounds and debug instrumentation.
- Prefer projection of all eight bounding-box corners over a height-only or width/height shortcut if needed to correctly handle rotated side views.
- Keep debug output minimal and test-oriented; do not expose mutable Three.js objects.
- If the stage safe-area calculation cannot be reliably represented in the current DOM layout, document the limitation and adjust the gallery layout rather than silently ignoring the overlay.
