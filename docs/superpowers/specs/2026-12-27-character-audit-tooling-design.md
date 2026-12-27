# Character Audit Tooling Design

Date: 2026-12-27  
Tracking: [Issue #116](https://github.com/msaus/refrain-rpg/issues/116)

## Goal

Establish reusable tooling for inspecting and reviewing the existing seven party models before building the richer character gallery. This is a tooling foundation, not the gallery redesign itself.

## Decisions

- Keep the current Three.js 0.160.0 renderer and gameplay architecture.
- Add `camera-controls` 3.1.2 for gallery-only orbit, dolly, and touch gestures. It declares a Three.js peer range beginning at 0.126.1, so it supports the existing 0.160.0 runtime. It must be disabled outside the gallery and must not take over gameplay camera input.
- Add `@axe-core/playwright` 4.14.1 as a development dependency for automated accessibility scans. The project CI uses Node.js 24.22.1, satisfying the package's Node.js >=22.12 requirement.
- Reuse the existing `@gltf-transform/core` and `@gltf-transform/functions` dependencies to inspect GLB structure. Do not add a separate CLI dependency or modify source/runtime GLBs.
- Expose Three.js `renderer.info` counters through the existing read-only `window.__gameDebug()` diagnostic object.

## Features

### Camera control
- Create camera-controls once for the renderer canvas.
- Configure one-finger drag for orbit, two-finger pinch for dolly, mouse drag for orbit, and wheel for zoom.
- Disable panning and keep camera distance/polar limits bounded.
- Enable the controls only while the character gallery is open; update them in the existing render loop only in that state.
- Dispose controls on page teardown if the runtime has a disposal path.

### Accessibility
- Add a Playwright accessibility test using `AxeBuilder`.
- Scan the existing character gallery dialog in Chromium and WebKit projects.
- Assert there are no critical or serious violations; print moderate/minor findings as diagnostics rather than silently ignoring them. Do not suppress rules globally to make the test pass.

### GLB inspection
- Add a read-only Node script that uses `NodeIO` and glTF Transform's `inspect()` API.
- Report scenes, meshes, materials, textures, mesh/texture sizes, and animation names for Leon, Seria, Rize, Gran, Gear, Asha, and Zelevan.
- Verify six humanoids expose the expected six named clips and Gear is static; report mismatches as failures.
- Never write back to or transform the inspected files.

### Renderer diagnostics
- Expose render calls, triangles, points, lines, geometry count, and texture count via `window.__gameDebug()`.
- Keep the diagnostic values read-only and do not change renderer behavior or quality settings.

## Acceptance

- `npm ci` succeeds with package.json and package-lock.json in sync.
- TypeScript, unit tests, Chromium/WebKit E2E, and production build pass.
- Camera-controls only responds while the gallery is open and can be used with mouse/touch gestures.
- Axe scans the dialog and reports serious/critical issues.
- GLB report covers all seven assets without changing their bytes.
- Renderer diagnostics return finite non-negative counters.
